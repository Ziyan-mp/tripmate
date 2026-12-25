from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Index,
)
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    register_number = Column(String(60), nullable=False, index=True)
    department = Column(String(100), nullable=True)
    class_year = Column(String(40), nullable=True)
    phone = Column(String(25), nullable=True)
    email = Column(String(150), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    password_hash = Column(String(255), nullable=True)
    role = Column(
        Enum("student", "coordinator", name="user_role_enum"),
        nullable=False,
        default="student",
        index=True,
    )
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    participations = relationship("TripParticipant", back_populates="user", cascade="all, delete-orphan")
    favourites = relationship("Favourite", back_populates="user", cascade="all, delete-orphan")


class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    trip_name = Column(String(160), nullable=False)
    college_name = Column(String(180), nullable=False)
    department = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    cover_image = Column(String(500), nullable=True)
    joining_code = Column(String(30), nullable=False, unique=True, index=True)
    status = Column(
        Enum("upcoming", "ongoing", "completed", name="trip_status_enum"),
        nullable=False,
        default="upcoming",
        index=True,
    )
    hotel_name = Column(String(180), nullable=True)
    hotel_address = Column(String(300), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    buses = relationship("Bus", back_populates="trip", cascade="all, delete-orphan")
    participants = relationship("TripParticipant", back_populates="trip", cascade="all, delete-orphan")
    itinerary_days = relationship(
        "ItineraryDay",
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="ItineraryDay.day_number",
    )
    trip_destinations = relationship(
        "TripDestination",
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="TripDestination.visit_order",
    )
    announcements = relationship(
        "Announcement",
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="Announcement.created_at.desc()",
    )
    memories = relationship(
        "Memory",
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="Memory.created_at.desc()",
    )
    emergency_contacts = relationship(
        "EmergencyContact", back_populates="trip", cascade="all, delete-orphan"
    )
    expenses = relationship("Expense", back_populates="trip", cascade="all, delete-orphan")


class Bus(Base):
    __tablename__ = "buses"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    bus_name = Column(String(80), nullable=False)
    bus_number = Column(String(40), nullable=True)
    driver_name = Column(String(120), nullable=True)
    driver_phone = Column(String(25), nullable=True)
    capacity = Column(Integer, nullable=True)

    trip = relationship("Trip", back_populates="buses")
    participants = relationship("TripParticipant", back_populates="bus")


class TripParticipant(Base):
    __tablename__ = "trip_participants"
    __table_args__ = (
        UniqueConstraint("trip_id", "user_id", name="uq_trip_participant"),
    )

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    bus_id = Column(Integer, ForeignKey("buses.id", ondelete="SET NULL"), nullable=True)
    joined_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trip = relationship("Trip", back_populates="participants")
    user = relationship("User", back_populates="participations")
    bus = relationship("Bus", back_populates="participants")


class Destination(Base):
    __tablename__ = "destinations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    state = Column(String(100), nullable=False)
    country = Column(String(100), nullable=False, default="India")
    category = Column(String(60), nullable=False, default="Tourist Spot", index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    short_description = Column(Text, nullable=True)
    history = Column(Text, nullable=True)
    established_year = Column(String(40), nullable=True)
    historical_importance = Column(Text, nullable=True)
    cultural_significance = Column(Text, nullable=True)
    interesting_facts = Column(Text, nullable=True)
    opening_hours = Column(String(200), nullable=True)
    entry_fee = Column(String(120), nullable=True)
    best_time_to_visit = Column(String(160), nullable=True)
    visitor_rules = Column(Text, nullable=True)
    shopping_areas = Column(Text, nullable=True)
    local_transport = Column(Text, nullable=True)
    tips = Column(Text, nullable=True)
    main_image = Column(String(500), nullable=True)
    gallery_images = Column(Text, nullable=True)  # JSON array of URLs

    trip_links = relationship("TripDestination", back_populates="destination", cascade="all, delete-orphan")
    attractions = relationship("DestinationAttraction", back_populates="destination", cascade="all, delete-orphan")
    food_spots = relationship("FoodSpot", back_populates="destination", cascade="all, delete-orphan")


class TripDestination(Base):
    __tablename__ = "trip_destinations"
    __table_args__ = (
        UniqueConstraint("trip_id", "destination_id", name="uq_trip_destination"),
    )

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False, index=True)
    visit_order = Column(Integer, nullable=False, default=1)
    day_number = Column(Integer, nullable=False, default=1)

    trip = relationship("Trip", back_populates="trip_destinations")
    destination = relationship("Destination", back_populates="trip_links")


class DestinationAttraction(Base):
    __tablename__ = "destination_attractions"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    location = Column(String(200), nullable=True)
    image_url = Column(String(500), nullable=True)
    category = Column(String(60), nullable=True)

    destination = relationship("Destination", back_populates="attractions")


class FoodSpot(Base):
    __tablename__ = "food_spots"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    address = Column(String(250), nullable=True)
    specialty = Column(String(160), nullable=True)
    price_range = Column(String(80), nullable=True)
    spot_type = Column(String(60), nullable=True)
    image_url = Column(String(500), nullable=True)

    destination = relationship("Destination", back_populates="food_spots")


class ItineraryDay(Base):
    __tablename__ = "itinerary_days"
    __table_args__ = (
        UniqueConstraint("trip_id", "day_number", name="uq_trip_day"),
    )

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    day_number = Column(Integer, nullable=False)
    date = Column(Date, nullable=False)
    title = Column(String(160), nullable=False)
    starting_location = Column(String(160), nullable=True)
    accommodation = Column(String(200), nullable=True)
    travel_details = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    trip = relationship("Trip", back_populates="itinerary_days")
    activities = relationship(
        "Activity",
        back_populates="day",
        cascade="all, delete-orphan",
        order_by="Activity.sort_order, Activity.start_time",
    )


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    itinerary_day_id = Column(Integer, ForeignKey("itinerary_days.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    start_time = Column(String(20), nullable=False)
    end_time = Column(String(20), nullable=True)
    location = Column(String(200), nullable=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="SET NULL"), nullable=True)
    activity_type = Column(String(50), nullable=False, default="visit")
    image_url = Column(String(500), nullable=True)
    sort_order = Column(Integer, nullable=False, default=0)
    is_completed = Column(Boolean, nullable=False, default=False)

    day = relationship("ItineraryDay", back_populates="activities")
    destination = relationship("Destination")


class Attendance(Base):
    __tablename__ = "attendance"
    __table_args__ = (
        UniqueConstraint("trip_id", "destination_id", "user_id", name="uq_attendance_trip_dest_user"),
        Index("idx_att_trip_dest", "trip_id", "destination_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(
        Enum("present", "absent", name="attendance_status_enum"),
        nullable=False,
        default="present",
    )
    marked_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    marked_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id])
    marker = relationship("User", foreign_keys=[marked_by])
    destination = relationship("Destination")


class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    priority = Column(
        Enum("normal", "important", "urgent", name="announcement_priority_enum"),
        nullable=False,
        default="normal",
    )
    category = Column(String(60), nullable=False, default="General")
    image_url = Column(String(500), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trip = relationship("Trip", back_populates="announcements")
    author = relationship("User", foreign_keys=[created_by])


class Memory(Base):
    __tablename__ = "memories"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="SET NULL"), nullable=True)
    day_number = Column(Integer, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    image_url = Column(String(500), nullable=False)
    caption = Column(String(400), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trip = relationship("Trip", back_populates="memories")
    user = relationship("User")
    destination = relationship("Destination")


class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(140), nullable=False)
    phone = Column(String(30), nullable=False)
    contact_type = Column(String(60), nullable=False, default="Coordinator")
    notes = Column(String(300), nullable=True)

    trip = relationship("Trip", back_populates="emergency_contacts")


class Favourite(Base):
    __tablename__ = "favourites"
    __table_args__ = (
        UniqueConstraint("user_id", "destination_id", name="uq_fav_user_dest"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    personal_note = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    user = relationship("User", back_populates="favourites")
    destination = relationship("Destination")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    description = Column(String(200), nullable=False)
    category = Column(String(60), nullable=False, default="Food")
    amount = Column(Float, nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    trip = relationship("Trip", back_populates="expenses")
    user = relationship("User")
