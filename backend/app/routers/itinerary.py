from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Activity, ItineraryDay, Trip, User
from app.schemas.schemas import (
    ActivityCreate,
    ActivityUpdate,
    ItineraryDayCreate,
    ItineraryDayUpdate,
)
from app.utils.auth import require_coordinator

router = APIRouter(tags=["Itinerary"])


def _serialize_activity(a: Activity) -> dict:
    return {
        "id": a.id,
        "itinerary_day_id": a.itinerary_day_id,
        "title": a.title,
        "description": a.description,
        "start_time": a.start_time,
        "end_time": a.end_time,
        "location": a.location,
        "destination_id": a.destination_id,
        "destination_name": a.destination.name if a.destination else None,
        "activity_type": a.activity_type,
        "image_url": a.image_url,
        "sort_order": a.sort_order,
        "is_completed": bool(a.is_completed),
    }


def _serialize_day(d: ItineraryDay) -> dict:
    return {
        "id": d.id,
        "trip_id": d.trip_id,
        "day_number": d.day_number,
        "date": d.date.isoformat() if d.date else None,
        "title": d.title,
        "starting_location": d.starting_location,
        "accommodation": d.accommodation,
        "travel_details": d.travel_details,
        "notes": d.notes,
        "activities": [_serialize_activity(a) for a in d.activities],
    }


@router.get("/trips/{trip_id}/itinerary")
def get_trip_itinerary(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    days = (
        db.query(ItineraryDay)
        .filter(ItineraryDay.trip_id == trip_id)
        .order_by(ItineraryDay.day_number.asc())
        .all()
    )
    return [_serialize_day(d) for d in days]


@router.post("/itinerary/days", status_code=status.HTTP_201_CREATED)
def create_itinerary_day(
    payload: ItineraryDayCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    exists = (
        db.query(ItineraryDay)
        .filter(
            ItineraryDay.trip_id == payload.trip_id,
            ItineraryDay.day_number == payload.day_number,
        )
        .first()
    )
    if exists:
        raise HTTPException(
            status_code=409,
            detail=f"Day {payload.day_number} already exists for this trip.",
        )
    day = ItineraryDay(**payload.model_dump())
    db.add(day)
    db.commit()
    db.refresh(day)
    return _serialize_day(day)


@router.put("/itinerary/days/{day_id}")
def update_itinerary_day(
    day_id: int,
    payload: ItineraryDayUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    day = db.query(ItineraryDay).filter(ItineraryDay.id == day_id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Itinerary day not found.")
    for field in ("date", "title", "starting_location", "accommodation", "travel_details", "notes"):
        val = getattr(payload, field)
        if val is not None:
            setattr(day, field, val)
    db.commit()
    db.refresh(day)
    return _serialize_day(day)


@router.delete("/itinerary/days/{day_id}")
def delete_itinerary_day(
    day_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    day = db.query(ItineraryDay).filter(ItineraryDay.id == day_id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Itinerary day not found.")
    db.delete(day)
    db.commit()
    return {"message": "Itinerary day deleted."}


@router.post("/itinerary/activities", status_code=status.HTTP_201_CREATED)
def create_activity(
    payload: ActivityCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    day = db.query(ItineraryDay).filter(ItineraryDay.id == payload.itinerary_day_id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Itinerary day not found.")
    act = Activity(**payload.model_dump())
    db.add(act)
    db.commit()
    db.refresh(act)
    return _serialize_activity(act)


@router.put("/itinerary/activities/{activity_id}")
def update_activity(
    activity_id: int,
    payload: ActivityUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    act = db.query(Activity).filter(Activity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found.")
    for field in (
        "title",
        "description",
        "start_time",
        "end_time",
        "location",
        "destination_id",
        "activity_type",
        "image_url",
        "sort_order",
        "is_completed",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(act, field, val)
    db.commit()
    db.refresh(act)
    return _serialize_activity(act)


@router.delete("/itinerary/activities/{activity_id}")
def delete_activity(
    activity_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    act = db.query(Activity).filter(Activity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Activity not found.")
    db.delete(act)
    db.commit()
    return {"message": "Activity deleted."}
