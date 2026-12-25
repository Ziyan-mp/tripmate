import shutil
import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Announcement, Memory, User
from app.schemas.schemas import AnnouncementCreate, AnnouncementUpdate, MemoryCreate
from app.utils.auth import get_current_user, require_coordinator

router = APIRouter(tags=["Announcements & Memories"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def _save_upload(upload: UploadFile) -> str:
    ext = Path(upload.filename or "photo.jpg").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, WebP, or GIF image files are allowed.",
        )
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = settings.UPLOAD_DIR / filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(upload.file, buffer)
    return f"/uploads/{filename}"


@router.post("/uploads/image")
async def upload_image(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    url = _save_upload(file)
    return {"image_url": url}


# --- Announcements ---
@router.get("/trips/{trip_id}/announcements")
def list_announcements(trip_id: int, db: Session = Depends(get_db)):
    anns = (
        db.query(Announcement)
        .filter(Announcement.trip_id == trip_id)
        .order_by(Announcement.created_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "trip_id": a.trip_id,
            "title": a.title,
            "message": a.message,
            "priority": a.priority,
            "category": a.category,
            "image_url": a.image_url,
            "author_name": a.author.name if a.author else "Trip Coordinator",
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in anns
    ]


@router.post("/announcements", status_code=status.HTTP_201_CREATED)
def create_announcement(
    payload: AnnouncementCreate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    ann = Announcement(
        trip_id=payload.trip_id,
        title=payload.title.strip(),
        message=payload.message.strip(),
        priority=payload.priority if payload.priority in ("normal", "important", "urgent") else "normal",
        category=payload.category or "General",
        image_url=payload.image_url,
        created_by=coordinator.id,
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)
    return {
        "id": ann.id,
        "trip_id": ann.trip_id,
        "title": ann.title,
        "message": ann.message,
        "priority": ann.priority,
        "category": ann.category,
        "image_url": ann.image_url,
        "author_name": coordinator.name,
        "created_at": ann.created_at.isoformat(),
    }


@router.put("/announcements/{announcement_id}")
def update_announcement(
    announcement_id: int,
    payload: AnnouncementUpdate,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    ann = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    for field in ("title", "message", "priority", "category", "image_url"):
        val = getattr(payload, field)
        if val is not None:
            setattr(ann, field, val)
    db.commit()
    db.refresh(ann)
    return {"message": "Announcement updated."}


@router.delete("/announcements/{announcement_id}")
def delete_announcement(
    announcement_id: int,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    ann = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    db.delete(ann)
    db.commit()
    return {"message": "Announcement deleted."}


# --- Memories ---
@router.get("/trips/{trip_id}/memories")
def list_memories(
    trip_id: int,
    destination_id: Optional[int] = None,
    day_number: Optional[int] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Memory).filter(Memory.trip_id == trip_id)
    if destination_id:
        query = query.filter(Memory.destination_id == destination_id)
    if day_number:
        query = query.filter(Memory.day_number == day_number)
    mems = query.order_by(Memory.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "trip_id": m.trip_id,
            "destination_id": m.destination_id,
            "destination_name": m.destination.name if m.destination else None,
            "day_number": m.day_number,
            "user_id": m.user_id,
            "user_name": m.user.name if m.user else "Student",
            "image_url": m.image_url,
            "caption": m.caption,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in mems
    ]


@router.post("/memories", status_code=status.HTTP_201_CREATED)
def create_memory(
    payload: MemoryCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = Memory(
        trip_id=payload.trip_id,
        destination_id=payload.destination_id,
        day_number=payload.day_number,
        user_id=user.id,
        image_url=payload.image_url,
        caption=payload.caption,
    )
    db.add(mem)
    db.commit()
    db.refresh(mem)
    return {
        "id": mem.id,
        "trip_id": mem.trip_id,
        "destination_id": mem.destination_id,
        "day_number": mem.day_number,
        "user_id": user.id,
        "user_name": user.name,
        "image_url": mem.image_url,
        "caption": mem.caption,
        "created_at": mem.created_at.isoformat(),
    }


@router.post("/memories/upload", status_code=status.HTTP_201_CREATED)
async def upload_memory_photo(
    trip_id: int = Form(...),
    caption: Optional[str] = Form(None),
    destination_id: Optional[int] = Form(None),
    day_number: Optional[int] = Form(None),
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    image_url = _save_upload(file)
    mem = Memory(
        trip_id=trip_id,
        destination_id=destination_id if destination_id and destination_id > 0 else None,
        day_number=day_number if day_number and day_number > 0 else None,
        user_id=user.id,
        image_url=image_url,
        caption=caption,
    )
    db.add(mem)
    db.commit()
    db.refresh(mem)
    return {
        "id": mem.id,
        "trip_id": mem.trip_id,
        "destination_id": mem.destination_id,
        "day_number": mem.day_number,
        "user_id": user.id,
        "user_name": user.name,
        "image_url": mem.image_url,
        "caption": mem.caption,
        "created_at": mem.created_at.isoformat(),
    }


@router.delete("/memories/{memory_id}")
def delete_memory(
    memory_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = db.query(Memory).filter(Memory.id == memory_id).first()
    if not mem:
        raise HTTPException(status_code=404, detail="Memory not found.")
    if user.role != "coordinator" and mem.user_id != user.id:
        raise HTTPException(
            status_code=403, detail="You can only delete your own photos."
        )
    db.delete(mem)
    db.commit()
    return {"message": "Memory deleted."}
