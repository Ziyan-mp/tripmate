from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# --- Auth & Users ---
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    register_number: str = Field(..., min_length=2, max_length=60)
    department: Optional[str] = "Computer Science"
    class_year: Optional[str] = "3rd Year"
    phone: Optional[str] = None
    email: Optional[str] = None
    joining_code: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = "student"


class LoginRequest(BaseModel):
    name: Optional[str] = None
    register_number: str = Field(..., min_length=2, max_length=60)
    joining_code: Optional[str] = None
    password: Optional[str] = None


class UserOut(BaseModel):
    id: int
    name: str
    register_number: str
    department: Optional[str] = None
    class_year: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    role: str
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


class UserUpdate(BaseModel):
    name: Optional[str] = None
    department: Optional[str] = None
    class_year: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    avatar_url: Optional[str] = None


class AuthResponse(BaseModel):
    token: str
    user: UserOut
    active_trip_id: Optional[int] = None
    trips: List[dict] = []


# --- Trips ---
class TripCreate(BaseModel):
    trip_name: str = Field(..., min_length=2, max_length=160)
    college_name: str = Field(..., min_length=2, max_length=180)
    department: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = None
    start_date: date
    end_date: date
    cover_image: Optional[str] = None
    joining_code: str = Field(..., min_length=3, max_length=30)
    status: Optional[str] = "upcoming"
    hotel_name: Optional[str] = None
    hotel_address: Optional[str] = None


class TripUpdate(BaseModel):
    trip_name: Optional[str] = None
    college_name: Optional[str] = None
    department: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    cover_image: Optional[str] = None
    joining_code: Optional[str] = None
    status: Optional[str] = None
    hotel_name: Optional[str] = None
    hotel_address: Optional[str] = None


class JoinTripRequest(BaseModel):
    joining_code: str


# --- Buses ---
class BusCreate(BaseModel):
    trip_id: int
    bus_name: str
    bus_number: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    capacity: Optional[int] = 45


# --- Participants ---
class ParticipantCreate(BaseModel):
    name: str
    register_number: str
    department: Optional[str] = None
    class_year: Optional[str] = None
    phone: Optional[str] = None
    bus_id: Optional[int] = None
    role: Optional[str] = "student"


class ParticipantUpdate(BaseModel):
    name: Optional[str] = None
    register_number: Optional[str] = None
    department: Optional[str] = None
    class_year: Optional[str] = None
    phone: Optional[str] = None
    bus_id: Optional[int] = None


# --- Itinerary ---
class ItineraryDayCreate(BaseModel):
    trip_id: int
    day_number: int
    date: date
    title: str
    starting_location: Optional[str] = None
    accommodation: Optional[str] = None
    travel_details: Optional[str] = None
    notes: Optional[str] = None


class ItineraryDayUpdate(BaseModel):
    date: Optional[date] = None
    title: Optional[str] = None
    starting_location: Optional[str] = None
    accommodation: Optional[str] = None
    travel_details: Optional[str] = None
    notes: Optional[str] = None


class ActivityCreate(BaseModel):
    itinerary_day_id: int
    title: str
    description: Optional[str] = None
    start_time: str
    end_time: Optional[str] = None
    location: Optional[str] = None
    destination_id: Optional[int] = None
    activity_type: Optional[str] = "visit"
    image_url: Optional[str] = None
    sort_order: Optional[int] = 0
    is_completed: Optional[bool] = False


class ActivityUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    destination_id: Optional[int] = None
    activity_type: Optional[str] = None
    image_url: Optional[str] = None
    sort_order: Optional[int] = None
    is_completed: Optional[bool] = None


# --- Destinations ---
class AttractionCreate(BaseModel):
    name: str
    description: Optional[str] = None
    location: Optional[str] = None
    image_url: Optional[str] = None
    category: Optional[str] = "Landmark"


class FoodSpotCreate(BaseModel):
    name: str
    description: Optional[str] = None
    address: Optional[str] = None
    specialty: Optional[str] = None
    price_range: Optional[str] = None
    spot_type: Optional[str] = "Restaurant"
    image_url: Optional[str] = None


class DestinationCreate(BaseModel):
    name: str
    city: str
    state: str
    country: Optional[str] = "India"
    category: Optional[str] = "Tourist Spot"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    short_description: Optional[str] = None
    history: Optional[str] = None
    established_year: Optional[str] = None
    historical_importance: Optional[str] = None
    cultural_significance: Optional[str] = None
    interesting_facts: Optional[str] = None
    opening_hours: Optional[str] = None
    entry_fee: Optional[str] = None
    best_time_to_visit: Optional[str] = None
    visitor_rules: Optional[str] = None
    shopping_areas: Optional[str] = None
    local_transport: Optional[str] = None
    tips: Optional[str] = None
    main_image: Optional[str] = None
    gallery_images: Optional[List[str]] = None
    trip_id: Optional[int] = None
    visit_order: Optional[int] = 1
    day_number: Optional[int] = 1


class DestinationUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    category: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    short_description: Optional[str] = None
    history: Optional[str] = None
    established_year: Optional[str] = None
    historical_importance: Optional[str] = None
    cultural_significance: Optional[str] = None
    interesting_facts: Optional[str] = None
    opening_hours: Optional[str] = None
    entry_fee: Optional[str] = None
    best_time_to_visit: Optional[str] = None
    visitor_rules: Optional[str] = None
    shopping_areas: Optional[str] = None
    local_transport: Optional[str] = None
    tips: Optional[str] = None
    main_image: Optional[str] = None
    gallery_images: Optional[List[str]] = None


class LinkDestinationRequest(BaseModel):
    trip_id: int
    destination_id: int
    visit_order: Optional[int] = 1
    day_number: Optional[int] = 1


# --- Attendance ---
class BulkAttendanceRequest(BaseModel):
    trip_id: int
    destination_id: int
    present_user_ids: List[int] = []
    mark_unselected_absent: Optional[bool] = False


class AttendanceUpdateRequest(BaseModel):
    status: str  # "present" or "absent"


# --- Announcements ---
class AnnouncementCreate(BaseModel):
    trip_id: int
    title: str
    message: str
    priority: Optional[str] = "normal"
    category: Optional[str] = "General"
    image_url: Optional[str] = None


class AnnouncementUpdate(BaseModel):
    title: Optional[str] = None
    message: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    image_url: Optional[str] = None


# --- Memories ---
class MemoryCreate(BaseModel):
    trip_id: int
    destination_id: Optional[int] = None
    day_number: Optional[int] = None
    image_url: str
    caption: Optional[str] = None


# --- Emergency Contacts ---
class EmergencyContactCreate(BaseModel):
    trip_id: int
    name: str
    phone: str
    contact_type: Optional[str] = "Coordinator"
    notes: Optional[str] = None


# --- Favourites ---
class FavouriteRequest(BaseModel):
    destination_id: int
    personal_note: Optional[str] = None


# --- Expenses ---
class ExpenseCreate(BaseModel):
    trip_id: int
    description: str
    category: Optional[str] = "Food"
    amount: float = Field(..., gt=0)
