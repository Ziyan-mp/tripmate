import csv
import io
from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Activity,
    Announcement,
    Attendance,
    Bus,
    Destination,
    EmergencyContact,
    Expense,
    ItineraryDay,
    Memory,
    Trip,
    TripDestination,
    TripParticipant,
    User,
)
from app.schemas.schemas import (
    BusCreate,
    EmergencyContactCreate,
    ExpenseCreate,
    JoinTripRequest,
    ParticipantCreate,
    ParticipantUpdate,
    TripCreate,
    TripUpdate,
)
from app.utils.auth import get_current_user, require_coordinator

router = APIRouter(tags=["Trips & Participants"])


def _serialize_trip(trip: Trip, db: Session) -> dict:
    participant_count = (
        db.query(TripParticipant).filter(TripParticipant.trip_id == trip.id).count()
    )
    destination_count = (
        db.query(TripDestination).filter(TripDestination.trip_id == trip.id).count()
    )
    day_count = db.query(ItineraryDay).filter(ItineraryDay.trip_id == trip.id).count()
    return {
        "id": trip.id,
        "trip_name": trip.trip_name,
        "college_name": trip.college_name,
        "department": trip.department,
        "description": trip.description,
        "start_date": trip.start_date.isoformat() if trip.start_date else None,
        "end_date": trip.end_date.isoformat() if trip.end_date else None,
        "cover_image": trip.cover_image,
        "joining_code": trip.joining_code,
        "status": trip.status,
        "hotel_name": trip.hotel_name,
        "hotel_address": trip.hotel_address,
        "created_at": trip.created_at.isoformat() if trip.created_at else None,
        "participant_count": participant_count,
        "destination_count": destination_count,
        "day_count": day_count,
    }


@router.get("/trips")
def list_trips(db: Session = Depends(get_db)):
    trips = db.query(Trip).order_by(Trip.start_date.desc()).all()
    return [_serialize_trip(t, db) for t in trips]


@router.post("/trips", status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: TripCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    code = payload.joining_code.strip().upper()
    if db.query(Trip).filter(Trip.joining_code == code).first():
        raise HTTPException(
            status_code=409, detail=f"Joining code '{code}' is already in use."
        )
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=400, detail="End date cannot be earlier than start date."
        )
    trip = Trip(
        trip_name=payload.trip_name.strip(),
        college_name=payload.college_name.strip(),
        department=payload.department.strip(),
        description=payload.description,
        start_date=payload.start_date,
        end_date=payload.end_date,
        cover_image=payload.cover_image,
        joining_code=code,
        status=payload.status or "upcoming",
        hotel_name=payload.hotel_name,
        hotel_address=payload.hotel_address,
        created_by=coordinator.id,
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return _serialize_trip(trip, db)


@router.post("/trips/join")
def join_trip(
    payload: JoinTripRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    code = payload.joining_code.strip().upper()
    trip = db.query(Trip).filter(Trip.joining_code == code).first()
    if not trip:
        raise HTTPException(status_code=404, detail=f"No trip found for code '{code}'.")
    exists = (
        db.query(TripParticipant)
        .filter(TripParticipant.trip_id == trip.id, TripParticipant.user_id == user.id)
        .first()
    )
    if not exists:
        db.add(TripParticipant(trip_id=trip.id, user_id=user.id))
        db.commit()
    return {"message": f"Joined {trip.trip_name}!", "trip": _serialize_trip(trip, db)}


@router.get("/trips/{trip_id}")
def get_trip(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    return _serialize_trip(trip, db)


@router.put("/trips/{trip_id}")
def update_trip(
    trip_id: int,
    payload: TripUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    if payload.joining_code:
        code = payload.joining_code.strip().upper()
        conflict = (
            db.query(Trip)
            .filter(Trip.joining_code == code, Trip.id != trip_id)
            .first()
        )
        if conflict:
            raise HTTPException(status_code=409, detail="Joining code already in use.")
        trip.joining_code = code

    for field in (
        "trip_name",
        "college_name",
        "department",
        "description",
        "start_date",
        "end_date",
        "cover_image",
        "status",
        "hotel_name",
        "hotel_address",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(trip, field, val)
    db.commit()
    db.refresh(trip)
    return _serialize_trip(trip, db)


@router.delete("/trips/{trip_id}")
def delete_trip(
    trip_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    db.delete(trip)
    db.commit()
    return {"message": "Trip deleted."}


@router.get("/trips/{trip_id}/dashboard")
def trip_dashboard(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")

    participant_count = (
        db.query(TripParticipant).filter(TripParticipant.trip_id == trip_id).count()
    )
    trip_dests = (
        db.query(TripDestination)
        .filter(TripDestination.trip_id == trip_id)
        .order_by(TripDestination.visit_order)
        .all()
    )
    destination_count = len(trip_dests)
    memories_count = db.query(Memory).filter(Memory.trip_id == trip_id).count()
    announcements_count = (
        db.query(Announcement).filter(Announcement.trip_id == trip_id).count()
    )

    latest_ann = (
        db.query(Announcement)
        .filter(Announcement.trip_id == trip_id)
        .order_by(Announcement.created_at.desc())
        .first()
    )

    # Compute activities progress & next activity
    days = (
        db.query(ItineraryDay)
        .filter(ItineraryDay.trip_id == trip_id)
        .order_by(ItineraryDay.day_number)
        .all()
    )
    total_activities = 0
    completed_activities = 0
    next_activity = None
    today_str = date.today().isoformat()
    current_day = None

    for d in days:
        if d.date and d.date.isoformat() == today_str:
            current_day = {
                "id": d.id,
                "day_number": d.day_number,
                "title": d.title,
                "date": d.date.isoformat(),
            }
        for act in d.activities:
            total_activities += 1
            if act.is_completed:
                completed_activities += 1
            elif next_activity is None:
                next_activity = {
                    "id": act.id,
                    "title": act.title,
                    "start_time": act.start_time,
                    "end_time": act.end_time,
                    "location": act.location,
                    "activity_type": act.activity_type,
                    "day_number": d.day_number,
                    "date": d.date.isoformat() if d.date else None,
                }

    progress_pct = (
        round((completed_activities / total_activities) * 100)
        if total_activities > 0
        else (100 if trip.status == "completed" else 0)
    )

    next_destination = None
    if trip_dests:
        # Find first destination without full attendance or just first
        chosen = None
        for td in trip_dests:
            att_count = (
                db.query(Attendance)
                .filter(
                    Attendance.trip_id == trip_id,
                    Attendance.destination_id == td.destination_id,
                )
                .count()
            )
            if att_count == 0:
                chosen = td
                break
        if not chosen:
            chosen = trip_dests[0]
        dest = chosen.destination
        if dest:
            next_destination = {
                "id": dest.id,
                "name": dest.name,
                "city": dest.city,
                "state": dest.state,
                "category": dest.category,
                "main_image": dest.main_image,
                "day_number": chosen.day_number,
                "visit_order": chosen.visit_order,
            }

    days_until_start = (trip.start_date - date.today()).days if trip.start_date else 0

    return {
        "trip": _serialize_trip(trip, db),
        "stats": {
            "participants": participant_count,
            "destinations": destination_count,
            "days": len(days),
            "memories": memories_count,
            "announcements": announcements_count,
            "total_activities": total_activities,
            "completed_activities": completed_activities,
            "progress_percent": progress_pct,
            "days_until_start": days_until_start,
        },
        "current_day": current_day,
        "next_destination": next_destination,
        "next_activity": next_activity,
        "latest_announcement": (
            {
                "id": latest_ann.id,
                "title": latest_ann.title,
                "message": latest_ann.message,
                "priority": latest_ann.priority,
                "category": latest_ann.category,
                "created_at": latest_ann.created_at.isoformat(),
            }
            if latest_ann
            else None
        ),
    }


# --- Participants ---
@router.get("/trips/{trip_id}/participants")
def list_participants(
    trip_id: int,
    search: Optional[str] = Query(None),
    bus_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(TripParticipant, User, Bus)
        .join(User, TripParticipant.user_id == User.id)
        .outerjoin(Bus, TripParticipant.bus_id == Bus.id)
        .filter(TripParticipant.trip_id == trip_id)
        .order_by(User.name.asc())
        .all()
    )
    results = []
    q = search.strip().lower() if search else None
    for tp, u, b in rows:
        if bus_id and tp.bus_id != bus_id:
            continue
        if q and q not in u.name.lower() and q not in u.register_number.lower():
            continue
        results.append(
            {
                "id": tp.id,
                "trip_id": tp.trip_id,
                "user_id": u.id,
                "name": u.name,
                "register_number": u.register_number,
                "department": u.department,
                "class_year": u.class_year,
                "phone": u.phone,
                "email": u.email,
                "avatar_url": u.avatar_url,
                "role": u.role,
                "bus_id": tp.bus_id,
                "bus_name": b.bus_name if b else None,
                "joined_at": tp.joined_at.isoformat() if tp.joined_at else None,
            }
        )
    return results


@router.post("/trips/{trip_id}/participants", status_code=status.HTTP_201_CREATED)
def add_participant(
    trip_id: int,
    payload: ParticipantCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")

    reg_no = payload.register_number.strip().upper()
    user = db.query(User).filter(User.register_number == reg_no).first()
    if not user:
        user = User(
            name=payload.name.strip(),
            register_number=reg_no,
            department=payload.department or trip.department,
            class_year=payload.class_year or "3rd Year",
            phone=payload.phone,
            role="student",
        )
        db.add(user)
        db.flush()

    existing = (
        db.query(TripParticipant)
        .filter(TripParticipant.trip_id == trip_id, TripParticipant.user_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"{user.name} ({reg_no}) is already a participant in this trip.",
        )

    tp = TripParticipant(trip_id=trip_id, user_id=user.id, bus_id=payload.bus_id)
    db.add(tp)
    db.commit()
    db.refresh(tp)
    return {
        "id": tp.id,
        "trip_id": trip_id,
        "user_id": user.id,
        "name": user.name,
        "register_number": user.register_number,
        "department": user.department,
        "class_year": user.class_year,
        "phone": user.phone,
        "bus_id": tp.bus_id,
    }


@router.post("/trips/{trip_id}/participants/import-csv")
async def import_participants_csv(
    trip_id: int,
    file: UploadFile = File(...),
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")

    content = await file.read()
    try:
        text = content.decode("utf-8-sig")
    except Exception:
        text = content.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    added = 0
    skipped = 0
    for row in reader:
        norm = {k.strip().lower(): (v.strip() if v else "") for k, v in row.items() if k}
        name = norm.get("name") or norm.get("student name") or norm.get("full_name")
        reg = (
            norm.get("register_number")
            or norm.get("reg_no")
            or norm.get("register number")
            or norm.get("id")
        )
        if not name or not reg:
            skipped += 1
            continue
        reg = reg.upper()
        user = db.query(User).filter(User.register_number == reg).first()
        if not user:
            user = User(
                name=name,
                register_number=reg,
                department=norm.get("department") or trip.department,
                class_year=norm.get("class_year") or norm.get("year") or "3rd Year",
                phone=norm.get("phone") or None,
                role="student",
            )
            db.add(user)
            db.flush()
        exists = (
            db.query(TripParticipant)
            .filter(TripParticipant.trip_id == trip_id, TripParticipant.user_id == user.id)
            .first()
        )
        if exists:
            skipped += 1
            continue
        db.add(TripParticipant(trip_id=trip_id, user_id=user.id))
        added += 1
    db.commit()
    return {"message": f"Imported {added} students ({skipped} skipped).", "added": added, "skipped": skipped}


@router.put("/participants/{participant_id}")
def update_participant(
    participant_id: int,
    payload: ParticipantUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    tp = db.query(TripParticipant).filter(TripParticipant.id == participant_id).first()
    if not tp:
        raise HTTPException(status_code=404, detail="Participant not found.")
    user = db.query(User).filter(User.id == tp.user_id).first()
    if user:
        if payload.name is not None:
            user.name = payload.name.strip()
        if payload.register_number is not None:
            user.register_number = payload.register_number.strip().upper()
        if payload.department is not None:
            user.department = payload.department.strip()
        if payload.class_year is not None:
            user.class_year = payload.class_year.strip()
        if payload.phone is not None:
            user.phone = payload.phone.strip()
    if payload.bus_id is not None:
        tp.bus_id = payload.bus_id if payload.bus_id > 0 else None
    db.commit()
    return {"message": "Participant updated."}


@router.delete("/participants/{participant_id}")
def remove_participant(
    participant_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    tp = db.query(TripParticipant).filter(TripParticipant.id == participant_id).first()
    if not tp:
        raise HTTPException(status_code=404, detail="Participant not found.")
    db.delete(tp)
    db.commit()
    return {"message": "Participant removed from trip."}


# --- Buses ---
@router.get("/trips/{trip_id}/buses")
def list_buses(trip_id: int, db: Session = Depends(get_db)):
    buses = db.query(Bus).filter(Bus.trip_id == trip_id).all()
    return [
        {
            "id": b.id,
            "trip_id": b.trip_id,
            "bus_name": b.bus_name,
            "bus_number": b.bus_number,
            "driver_name": b.driver_name,
            "driver_phone": b.driver_phone,
            "capacity": b.capacity,
            "assigned_count": db.query(TripParticipant)
            .filter(TripParticipant.bus_id == b.id)
            .count(),
        }
        for b in buses
    ]


@router.post("/buses", status_code=status.HTTP_201_CREATED)
def create_bus(
    payload: BusCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    bus = Bus(**payload.model_dump())
    db.add(bus)
    db.commit()
    db.refresh(bus)
    return {
        "id": bus.id,
        "trip_id": bus.trip_id,
        "bus_name": bus.bus_name,
        "bus_number": bus.bus_number,
        "driver_name": bus.driver_name,
        "driver_phone": bus.driver_phone,
        "capacity": bus.capacity,
    }


@router.delete("/buses/{bus_id}")
def delete_bus(
    bus_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    bus = db.query(Bus).filter(Bus.id == bus_id).first()
    if not bus:
        raise HTTPException(status_code=404, detail="Bus not found.")
    db.delete(bus)
    db.commit()
    return {"message": "Bus deleted."}


# --- Emergency Contacts ---
@router.get("/trips/{trip_id}/emergency-contacts")
def list_emergency_contacts(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    contacts = (
        db.query(EmergencyContact)
        .filter(EmergencyContact.trip_id == trip_id)
        .order_by(EmergencyContact.id.asc())
        .all()
    )
    return {
        "hotel_name": trip.hotel_name if trip else None,
        "hotel_address": trip.hotel_address if trip else None,
        "contacts": [
            {
                "id": c.id,
                "trip_id": c.trip_id,
                "name": c.name,
                "phone": c.phone,
                "contact_type": c.contact_type,
                "notes": c.notes,
            }
            for c in contacts
        ],
    }


@router.post("/emergency-contacts", status_code=status.HTTP_201_CREATED)
def create_emergency_contact(
    payload: EmergencyContactCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    ec = EmergencyContact(**payload.model_dump())
    db.add(ec)
    db.commit()
    db.refresh(ec)
    return {
        "id": ec.id,
        "trip_id": ec.trip_id,
        "name": ec.name,
        "phone": ec.phone,
        "contact_type": ec.contact_type,
        "notes": ec.notes,
    }


@router.delete("/emergency-contacts/{contact_id}")
def delete_emergency_contact(
    contact_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    ec = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id).first()
    if not ec:
        raise HTTPException(status_code=404, detail="Contact not found.")
    db.delete(ec)
    db.commit()
    return {"message": "Contact removed."}


# --- Expenses (Student Expense Tracker) ---
@router.get("/trips/{trip_id}/expenses")
def list_expenses(
    trip_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exps = (
        db.query(Expense)
        .filter(Expense.trip_id == trip_id, Expense.user_id == user.id)
        .order_by(Expense.created_at.desc())
        .all()
    )
    total = round(sum(e.amount for e in exps), 2)
    return {
        "total": total,
        "items": [
            {
                "id": e.id,
                "trip_id": e.trip_id,
                "description": e.description,
                "category": e.category,
                "amount": e.amount,
                "created_at": e.created_at.isoformat(),
            }
            for e in exps
        ],
    }


@router.post("/expenses", status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = Expense(
        trip_id=payload.trip_id,
        user_id=user.id,
        description=payload.description.strip(),
        category=payload.category or "Food",
        amount=round(payload.amount, 2),
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return {
        "id": exp.id,
        "trip_id": exp.trip_id,
        "description": exp.description,
        "category": exp.category,
        "amount": exp.amount,
        "created_at": exp.created_at.isoformat(),
    }


@router.delete("/expenses/{expense_id}")
def delete_expense(
    expense_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = (
        db.query(Expense)
        .filter(Expense.id == expense_id, Expense.user_id == user.id)
        .first()
    )
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found.")
    db.delete(exp)
    db.commit()
    return {"message": "Expense deleted."}


# --- Coordinator Stats Overview ---
@router.get("/coordinator/stats")
def coordinator_stats(
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    trips = db.query(Trip).all()
    return {
        "total_trips": len(trips),
        "total_students": db.query(User).filter(User.role == "student").count(),
        "total_destinations": db.query(Destination).count(),
        "total_attendance_records": db.query(Attendance).count(),
        "active_trips": sum(1 for t in trips if t.status == "ongoing"),
        "upcoming_trips": sum(1 for t in trips if t.status == "upcoming"),
        "completed_trips": sum(1 for t in trips if t.status == "completed"),
    }
