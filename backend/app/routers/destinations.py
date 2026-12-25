import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Destination,
    DestinationAttraction,
    Favourite,
    FoodSpot,
    TripDestination,
    User,
)
from app.schemas.schemas import (
    AttractionCreate,
    DestinationCreate,
    DestinationUpdate,
    FavouriteRequest,
    FoodSpotCreate,
    LinkDestinationRequest,
)
from app.utils.auth import get_current_user, get_optional_user, require_coordinator

router = APIRouter(tags=["Destinations"])


def _parse_gallery(raw: Optional[str]) -> list[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def _serialize_destination(
    d: Destination,
    visit_order: Optional[int] = None,
    day_number: Optional[int] = None,
    include_details: bool = False,
    fav_ids: Optional[set[int]] = None,
    note: Optional[str] = None,
) -> dict:
    data = {
        "id": d.id,
        "name": d.name,
        "city": d.city,
        "state": d.state,
        "country": d.country,
        "category": d.category,
        "latitude": d.latitude,
        "longitude": d.longitude,
        "short_description": d.short_description,
        "main_image": d.main_image,
        "visit_order": visit_order,
        "day_number": day_number,
        "is_favourite": d.id in fav_ids if fav_ids is not None else False,
        "attraction_count": len(d.attractions),
        "food_spot_count": len(d.food_spots),
    }
    if include_details:
        data.update(
            {
                "history": d.history,
                "established_year": d.established_year,
                "historical_importance": d.historical_importance,
                "cultural_significance": d.cultural_significance,
                "interesting_facts": d.interesting_facts,
                "opening_hours": d.opening_hours,
                "entry_fee": d.entry_fee,
                "best_time_to_visit": d.best_time_to_visit,
                "visitor_rules": d.visitor_rules,
                "shopping_areas": d.shopping_areas,
                "local_transport": d.local_transport,
                "tips": d.tips,
                "gallery_images": _parse_gallery(d.gallery_images),
                "personal_note": note,
                "attractions": [
                    {
                        "id": a.id,
                        "name": a.name,
                        "description": a.description,
                        "location": a.location,
                        "image_url": a.image_url,
                        "category": a.category,
                    }
                    for a in d.attractions
                ],
                "food_spots": [
                    {
                        "id": f.id,
                        "name": f.name,
                        "description": f.description,
                        "address": f.address,
                        "specialty": f.specialty,
                        "price_range": f.price_range,
                        "spot_type": f.spot_type,
                        "image_url": f.image_url,
                    }
                    for f in d.food_spots
                ],
            }
        )
    return data


@router.get("/destinations")
def list_destinations(
    trip_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    fav_ids = set()
    if user:
        fav_ids = {
            f.destination_id
            for f in db.query(Favourite).filter(Favourite.user_id == user.id).all()
        }

    q = search.strip().lower() if search else None
    results = []

    if trip_id:
        links = (
            db.query(TripDestination)
            .filter(TripDestination.trip_id == trip_id)
            .order_by(TripDestination.visit_order.asc())
            .all()
        )
        for td in links:
            d = td.destination
            if not d:
                continue
            if category and category != "All" and d.category.lower() != category.lower():
                continue
            if q and q not in d.name.lower() and q not in d.city.lower() and q not in (d.short_description or "").lower():
                continue
            results.append(
                _serialize_destination(
                    d,
                    visit_order=td.visit_order,
                    day_number=td.day_number,
                    fav_ids=fav_ids,
                )
            )
    else:
        dests = db.query(Destination).order_by(Destination.name.asc()).all()
        for d in dests:
            if category and category != "All" and d.category.lower() != category.lower():
                continue
            if q and q not in d.name.lower() and q not in d.city.lower() and q not in (d.short_description or "").lower():
                continue
            results.append(_serialize_destination(d, fav_ids=fav_ids))

    return results


@router.get("/destinations/{destination_id}")
def get_destination(
    destination_id: int,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    d = db.query(Destination).filter(Destination.id == destination_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Destination not found.")
    fav_ids = set()
    note = None
    if user:
        fav = (
            db.query(Favourite)
            .filter(
                Favourite.user_id == user.id,
                Favourite.destination_id == destination_id,
            )
            .first()
        )
        if fav:
            fav_ids.add(destination_id)
            note = fav.personal_note
    return _serialize_destination(d, include_details=True, fav_ids=fav_ids, note=note)


@router.post("/destinations", status_code=status.HTTP_201_CREATED)
def create_destination(
    payload: DestinationCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude={"trip_id", "visit_order", "day_number", "gallery_images"})
    dest = Destination(
        **data,
        gallery_images=json.dumps(payload.gallery_images) if payload.gallery_images else "[]",
    )
    db.add(dest)
    db.flush()

    if payload.trip_id:
        db.add(
            TripDestination(
                trip_id=payload.trip_id,
                destination_id=dest.id,
                visit_order=payload.visit_order or 1,
                day_number=payload.day_number or 1,
            )
        )
    db.commit()
    db.refresh(dest)
    return _serialize_destination(dest, include_details=True)


@router.put("/destinations/{destination_id}")
def update_destination(
    destination_id: int,
    payload: DestinationUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    d = db.query(Destination).filter(Destination.id == destination_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Destination not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "gallery_images" in updates:
        d.gallery_images = json.dumps(updates.pop("gallery_images") or [])
    for k, v in updates.items():
        setattr(d, k, v)
    db.commit()
    db.refresh(d)
    return _serialize_destination(d, include_details=True)


@router.delete("/destinations/{destination_id}")
def delete_destination(
    destination_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    d = db.query(Destination).filter(Destination.id == destination_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Destination not found.")
    db.delete(d)
    db.commit()
    return {"message": "Destination deleted."}


@router.post("/destinations/link")
def link_destination_to_trip(
    payload: LinkDestinationRequest,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    exists = (
        db.query(TripDestination)
        .filter(
            TripDestination.trip_id == payload.trip_id,
            TripDestination.destination_id == payload.destination_id,
        )
        .first()
    )
    if exists:
        exists.visit_order = payload.visit_order or exists.visit_order
        exists.day_number = payload.day_number or exists.day_number
    else:
        db.add(TripDestination(**payload.model_dump()))
    db.commit()
    return {"message": "Destination linked to trip."}


@router.post("/destinations/{destination_id}/attractions", status_code=status.HTTP_201_CREATED)
def add_attraction(
    destination_id: int,
    payload: AttractionCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    a = DestinationAttraction(destination_id=destination_id, **payload.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return {
        "id": a.id,
        "name": a.name,
        "description": a.description,
        "location": a.location,
        "image_url": a.image_url,
        "category": a.category,
    }


@router.delete("/attractions/{attraction_id}")
def delete_attraction(
    attraction_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    a = db.query(DestinationAttraction).filter(DestinationAttraction.id == attraction_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Attraction not found.")
    db.delete(a)
    db.commit()
    return {"message": "Attraction deleted."}


@router.post("/destinations/{destination_id}/food-spots", status_code=status.HTTP_201_CREATED)
def add_food_spot(
    destination_id: int,
    payload: FoodSpotCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    f = FoodSpot(destination_id=destination_id, **payload.model_dump())
    db.add(f)
    db.commit()
    db.refresh(f)
    return {
        "id": f.id,
        "name": f.name,
        "description": f.description,
        "address": f.address,
        "specialty": f.specialty,
        "price_range": f.price_range,
        "spot_type": f.spot_type,
        "image_url": f.image_url,
    }


@router.delete("/food-spots/{food_id}")
def delete_food_spot(
    food_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    f = db.query(FoodSpot).filter(FoodSpot.id == food_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Food spot not found.")
    db.delete(f)
    db.commit()
    return {"message": "Food spot deleted."}


# --- Favourites & Personal Notes ---
@router.get("/favourites")
def list_favourites(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favs = db.query(Favourite).filter(Favourite.user_id == user.id).all()
    results = []
    for f in favs:
        if f.destination:
            item = _serialize_destination(f.destination, fav_ids={f.destination_id})
            item["personal_note"] = f.personal_note
            results.append(item)
    return results


@router.post("/favourites")
def save_favourite(
    payload: FavouriteRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = (
        db.query(Favourite)
        .filter(
            Favourite.user_id == user.id,
            Favourite.destination_id == payload.destination_id,
        )
        .first()
    )
    if fav:
        if payload.personal_note is not None:
            fav.personal_note = payload.personal_note
    else:
        fav = Favourite(
            user_id=user.id,
            destination_id=payload.destination_id,
            personal_note=payload.personal_note,
        )
        db.add(fav)
    db.commit()
    return {"message": "Saved to favourites.", "is_favourite": True}


@router.delete("/favourites/{destination_id}")
def remove_favourite(
    destination_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = (
        db.query(Favourite)
        .filter(
            Favourite.user_id == user.id,
            Favourite.destination_id == destination_id,
        )
        .first()
    )
    if fav:
        db.delete(fav)
        db.commit()
    return {"message": "Removed from favourites.", "is_favourite": False}
