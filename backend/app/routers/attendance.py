import csv
import io
import re
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Attendance,
    Destination,
    Trip,
    TripDestination,
    TripParticipant,
    User,
)
from app.schemas.schemas import AttendanceUpdateRequest, BulkAttendanceRequest
from app.utils.auth import get_current_user, require_coordinator

router = APIRouter(tags=["Attendance"])


@router.get("/trips/{trip_id}/attendance/{destination_id}")
def get_destination_attendance(
    trip_id: int,
    destination_id: int,
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not trip or not dest:
        raise HTTPException(status_code=404, detail="Trip or destination not found.")

    participants = (
        db.query(TripParticipant, User)
        .join(User, TripParticipant.user_id == User.id)
        .filter(TripParticipant.trip_id == trip_id)
        .order_by(User.name.asc())
        .all()
    )
    records = (
        db.query(Attendance)
        .filter(
            Attendance.trip_id == trip_id,
            Attendance.destination_id == destination_id,
        )
        .all()
    )
    rec_map = {r.user_id: r for r in records}

    marker_ids = {r.marked_by for r in records if r.marked_by}
    markers = (
        {u.id: u.name for u in db.query(User).filter(User.id.in_(marker_ids)).all()}
        if marker_ids
        else {}
    )

    students = []
    present_count = 0
    absent_count = 0
    unmarked_count = 0

    for tp, u in participants:
        rec = rec_map.get(u.id)
        status_val = rec.status if rec else "unmarked"
        if status_val == "present":
            present_count += 1
        elif status_val == "absent":
            absent_count += 1
        else:
            unmarked_count += 1
        students.append(
            {
                "user_id": u.id,
                "participant_id": tp.id,
                "name": u.name,
                "register_number": u.register_number,
                "department": u.department,
                "attendance_id": rec.id if rec else None,
                "status": status_val,
                "marked_by": rec.marked_by if rec else None,
                "marked_by_name": markers.get(rec.marked_by) if rec and rec.marked_by else None,
                "marked_at": rec.marked_at.isoformat() if rec and rec.marked_at else None,
            }
        )

    total = len(participants)
    percentage = round((present_count / total) * 100, 1) if total > 0 else 0.0

    return {
        "trip_id": trip_id,
        "destination_id": destination_id,
        "destination_name": dest.name,
        "total_students": total,
        "present_count": present_count,
        "absent_count": absent_count,
        "unmarked_count": unmarked_count,
        "percentage": percentage,
        "students": students,
    }


@router.post("/attendance/bulk")
def submit_bulk_attendance(
    payload: BulkAttendanceRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trip = db.query(Trip).filter(Trip.id == payload.trip_id).first()
    dest = db.query(Destination).filter(Destination.id == payload.destination_id).first()
    if not trip or not dest:
        raise HTTPException(status_code=404, detail="Trip or destination not found.")

    participant_ids = {
        tp.user_id
        for tp in db.query(TripParticipant)
        .filter(TripParticipant.trip_id == payload.trip_id)
        .all()
    }
    present_set = set(payload.present_user_ids) & participant_ids

    existing_records = {
        r.user_id: r
        for r in db.query(Attendance)
        .filter(
            Attendance.trip_id == payload.trip_id,
            Attendance.destination_id == payload.destination_id,
        )
        .all()
    }

    now = datetime.utcnow()
    created = 0
    updated = 0
    skipped = 0

    target_ids = participant_ids if payload.mark_unselected_absent else present_set

    for uid in target_ids:
        desired_status = "present" if uid in present_set else "absent"
        rec = existing_records.get(uid)
        if rec:
            if rec.status == desired_status:
                skipped += 1
                continue
            # Allow student to upgrade absent->present, or coordinator to change either way
            if user.role == "coordinator" or (
                rec.status == "absent" and desired_status == "present"
            ) or rec.marked_by == user.id:
                rec.status = desired_status
                rec.marked_by = user.id
                rec.marked_at = now
                updated += 1
            else:
                skipped += 1
        else:
            db.add(
                Attendance(
                    trip_id=payload.trip_id,
                    destination_id=payload.destination_id,
                    user_id=uid,
                    status=desired_status,
                    marked_by=user.id,
                    marked_at=now,
                )
            )
            created += 1

    db.commit()
    return {
        "message": f"Attendance saved for {dest.name}! ({created} added, {updated} updated, {skipped} already recorded).",
        "created": created,
        "updated": updated,
        "skipped": skipped,
        "marked_by": user.name,
        "marked_at": now.isoformat(),
    }


@router.put("/attendance/{attendance_id}")
def update_attendance_record(
    attendance_id: int,
    payload: AttendanceUpdateRequest,
    coordinator: User = Depends(require_coordinator),
    db: Session = Depends(get_db),
):
    if payload.status not in ("present", "absent"):
        raise HTTPException(status_code=400, detail="Status must be 'present' or 'absent'.")
    rec = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Attendance record not found.")
    rec.status = payload.status
    rec.marked_by = coordinator.id
    rec.marked_at = datetime.utcnow()
    db.commit()
    return {"message": "Attendance updated.", "status": rec.status}


@router.get("/trips/{trip_id}/attendance-summary")
def get_attendance_summary(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")

    dest_links = (
        db.query(TripDestination)
        .filter(TripDestination.trip_id == trip_id)
        .order_by(TripDestination.visit_order.asc())
        .all()
    )
    destinations = [
        {"id": td.destination.id, "name": td.destination.name, "day_number": td.day_number}
        for td in dest_links
        if td.destination
    ]

    participants = (
        db.query(TripParticipant, User)
        .join(User, TripParticipant.user_id == User.id)
        .filter(TripParticipant.trip_id == trip_id)
        .order_by(User.name.asc())
        .all()
    )
    records = db.query(Attendance).filter(Attendance.trip_id == trip_id).all()
    lookup = {(r.user_id, r.destination_id): r.status for r in records}

    rows = []
    for _, u in participants:
        dest_statuses = {}
        present_total = 0
        for d in destinations:
            st = lookup.get((u.id, d["id"]), "absent")
            dest_statuses[str(d["id"])] = st
            if st == "present":
                present_total += 1
        pct = round((present_total / len(destinations)) * 100, 1) if destinations else 0.0
        rows.append(
            {
                "user_id": u.id,
                "name": u.name,
                "register_number": u.register_number,
                "statuses": dest_statuses,
                "present_count": present_total,
                "total_destinations": len(destinations),
                "percentage": pct,
            }
        )

    return {
        "trip_id": trip_id,
        "trip_name": trip.trip_name,
        "destinations": destinations,
        "rows": rows,
    }


@router.get("/trips/{trip_id}/attendance-export")
def export_attendance(
    trip_id: int,
    format: str = Query("csv", pattern="^(csv|xlsx)$"),
    db: Session = Depends(get_db),
):
    summary = get_attendance_summary(trip_id, db)
    headers = ["Student Name", "Register Number"] + [
        d["name"] for d in summary["destinations"]
    ] + ["Present Count", "Total Destinations", "Attendance %"]

    data_rows = []
    for r in summary["rows"]:
        row = [r["name"], r["register_number"]]
        for d in summary["destinations"]:
            st = r["statuses"].get(str(d["id"]), "absent")
            row.append("Present" if st == "present" else "Absent")
        row.extend([r["present_count"], r["total_destinations"], f"{r['percentage']}%"])
        data_rows.append(row)

    safe_name = re.sub(r"[^A-Za-z0-9_-]+", "_", summary["trip_name"]).strip("_") or "trip"

    if format == "xlsx":
        import openpyxl

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Attendance"
        ws.append(headers)
        for row in data_rows:
            ws.append(row)
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f'attachment; filename="TripMate_Attendance_{safe_name}.xlsx"'
            },
        )

    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(headers)
    writer.writerows(data_rows)
    out.seek(0)
    return StreamingResponse(
        iter([out.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="TripMate_Attendance_{safe_name}.csv"'
        },
    )
