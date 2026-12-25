from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Trip, TripParticipant, User
from app.schemas.schemas import LoginRequest, RegisterRequest, UserOut, UserUpdate
from app.utils.auth import (
    create_session_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _get_user_trips(db: Session, user: User) -> list[dict]:
    if user.role == "coordinator":
        trips = db.query(Trip).order_by(Trip.created_at.desc()).all()
    else:
        links = (
            db.query(TripParticipant)
            .filter(TripParticipant.user_id == user.id)
            .all()
        )
        trip_ids = [l.trip_id for l in links]
        trips = (
            db.query(Trip)
            .filter(Trip.id.in_(trip_ids))
            .order_by(Trip.start_date.desc())
            .all()
            if trip_ids
            else []
        )
    return [
        {
            "id": t.id,
            "trip_name": t.trip_name,
            "college_name": t.college_name,
            "department": t.department,
            "start_date": t.start_date.isoformat() if t.start_date else None,
            "end_date": t.end_date.isoformat() if t.end_date else None,
            "joining_code": t.joining_code,
            "status": t.status,
            "cover_image": t.cover_image,
        }
        for t in trips
    ]


def _set_cookie(response: Response, token: str):
    response.set_cookie(
        key="tripmate_session",
        value=token,
        httponly=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 14,
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    reg_no = payload.register_number.strip().upper()
    name = payload.name.strip()
    if not reg_no or not name:
        raise HTTPException(status_code=400, detail="Full name and register number are required.")

    trip: Optional[Trip] = None
    if payload.joining_code and payload.joining_code.strip():
        code = payload.joining_code.strip().upper()
        trip = db.query(Trip).filter(Trip.joining_code == code).first()
        if not trip:
            raise HTTPException(
                status_code=404,
                detail=f"No trip found with joining code '{code}'. Check the code with your coordinator.",
            )

    # Check if user with register_number already exists
    existing_user = db.query(User).filter(User.register_number == reg_no).first()
    if existing_user:
        if trip:
            already_joined = (
                db.query(TripParticipant)
                .filter(
                    TripParticipant.trip_id == trip.id,
                    TripParticipant.user_id == existing_user.id,
                )
                .first()
            )
            if already_joined:
                raise HTTPException(
                    status_code=409,
                    detail="A student with this register number is already registered in this trip. Please log in instead.",
                )
            # Reuse user account and enroll in the new trip
            user = existing_user
        else:
            raise HTTPException(
                status_code=409,
                detail="This register number is already registered. Please log in instead.",
            )
    else:
        role = "student"
        if payload.role == "coordinator":
            role = "coordinator"
        user = User(
            name=name,
            register_number=reg_no,
            department=payload.department.strip() if payload.department else "Computer Science",
            class_year=payload.class_year.strip() if payload.class_year else "3rd Year",
            phone=payload.phone.strip() if payload.phone else None,
            email=payload.email.strip() if payload.email else None,
            password_hash=hash_password(payload.password) if payload.password else None,
            role=role,
        )
        db.add(user)
        db.flush()

    if trip:
        participant = TripParticipant(trip_id=trip.id, user_id=user.id)
        db.add(participant)

    db.commit()
    db.refresh(user)

    trips = _get_user_trips(db, user)
    active_trip_id = trip.id if trip else (trips[0]["id"] if trips else None)
    token = create_session_token(user.id, user.role, active_trip_id)
    _set_cookie(response, token)

    return {
        "token": token,
        "user": UserOut.model_validate(user),
        "active_trip_id": active_trip_id,
        "trips": trips,
    }


@router.post("/login")
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    reg_no = payload.register_number.strip().upper()
    user = db.query(User).filter(User.register_number == reg_no).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Account not found for that Register Number / ID. Please register first.",
        )

    if user.password_hash and payload.password:
        if not verify_password(payload.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Incorrect password.")
    elif user.password_hash and user.role == "coordinator" and not payload.password:
        raise HTTPException(status_code=401, detail="Please enter your coordinator password.")

    trip: Optional[Trip] = None
    if payload.joining_code and payload.joining_code.strip():
        code = payload.joining_code.strip().upper()
        trip = db.query(Trip).filter(Trip.joining_code == code).first()
        if not trip:
            raise HTTPException(
                status_code=404,
                detail=f"Trip joining code '{code}' was not found.",
            )
        if user.role == "student":
            exists = (
                db.query(TripParticipant)
                .filter(
                    TripParticipant.trip_id == trip.id,
                    TripParticipant.user_id == user.id,
                )
                .first()
            )
            if not exists:
                db.add(TripParticipant(trip_id=trip.id, user_id=user.id))
                db.commit()

    trips = _get_user_trips(db, user)
    active_trip_id = trip.id if trip else (trips[0]["id"] if trips else None)
    token = create_session_token(user.id, user.role, active_trip_id)
    _set_cookie(response, token)

    return {
        "token": token,
        "user": UserOut.model_validate(user),
        "active_trip_id": active_trip_id,
        "trips": trips,
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("tripmate_session")
    return {"message": "Logged out successfully."}


@router.get("/me")
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trips = _get_user_trips(db, user)
    return {
        "user": UserOut.model_validate(user),
        "trips": trips,
        "active_trip_id": trips[0]["id"] if trips else None,
    }


@router.put("/profile")
def update_profile(
    payload: UserUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    for field in ("name", "department", "class_year", "phone", "email", "avatar_url"):
        val = getattr(payload, field)
        if val is not None:
            setattr(user, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(user)
    return {"user": UserOut.model_validate(user), "message": "Profile updated."}
