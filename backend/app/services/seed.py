import json
import logging
from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.models import (
    Activity,
    Announcement,
    Attendance,
    Bus,
    Destination,
    DestinationAttraction,
    EmergencyContact,
    FoodSpot,
    ItineraryDay,
    Memory,
    Trip,
    TripDestination,
    TripParticipant,
    User,
)
from app.utils.auth import hash_password

logger = logging.getLogger("tripmate.seed")


def seed_sample_data(db: Session):
    """Populate initial demonstration data if the database is empty.
    All sample content is clearly editable/deletable from the Coordinator Dashboard.
    """
    if db.query(Trip).first() is not None:
        return

    logger.info("Seeding sample TripMate IV data...")

    # 1. Coordinator
    coordinator = User(
        name="Prof. Rajesh Nair (Sample Coordinator)",
        register_number="COORD01",
        department="Computer Science & Engineering",
        class_year="Faculty",
        phone="+91 98450 11223",
        email="coordinator@greenfield.edu.example",
        password_hash=hash_password("admin123"),
        role="coordinator",
    )
    db.add(coordinator)
    db.flush()

    # 2. Sample Trip (2 days from today so countdown / ongoing views shine)
    today = date.today()
    start_dt = today
    end_dt = today + timedelta(days=2)

    trip = Trip(
        trip_name="Bengaluru – Mysuru Tech & Heritage IV",
        college_name="Greenfield College of Engineering (Sample Data)",
        department="Computer Science & Engineering",
        description=(
            "Sample 3-day college Industrial Visit combining software industry exposure "
            "with verified historical landmarks, botanical science, and local South Indian cuisine. "
            "Coordinators can edit or delete this sample trip anytime."
        ),
        start_date=start_dt,
        end_date=end_dt,
        cover_image="https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=80",
        joining_code="IV2026CS",
        status="ongoing",
        hotel_name="Parkview Residency, Mysuru (Sample)",
        hotel_address="Sayyaji Rao Road, Near Mysore Palace, Mysuru, Karnataka 570001",
        created_by=coordinator.id,
    )
    db.add(trip)
    db.flush()

    # 3. Buses
    bus_a = Bus(
        trip_id=trip.id,
        bus_name="Bus A – Western Express",
        bus_number="KL-07-IV-1024",
        driver_name="Suresh Kumar",
        driver_phone="+91 98450 22334",
        capacity=45,
    )
    bus_b = Bus(
        trip_id=trip.id,
        bus_name="Bus B – Deccan Cruiser",
        bus_number="KL-07-IV-2048",
        driver_name="Manjunath R",
        driver_phone="+91 98450 33445",
        capacity=45,
    )
    db.add_all([bus_a, bus_b])
    db.flush()

    # 4. Sample Students
    sample_students = [
        ("Akhil Menon", "CS23001", "CSE", "3rd Year", "+91 90000 10001", bus_a.id),
        ("Ziyan MP", "CS23002", "CSE", "3rd Year", "+91 90000 10002", bus_a.id),
        ("Fathima Nasrin", "CS23003", "CSE", "3rd Year", "+91 90000 10003", bus_a.id),
        ("Nihal Rahman", "CS23004", "CSE", "3rd Year", "+91 90000 10004", bus_a.id),
        ("Anjana Krishna", "CS23005", "CSE", "3rd Year", "+91 90000 10005", bus_a.id),
        ("Muhammed Shafi", "CS23006", "CSE", "3rd Year", "+91 90000 10006", bus_b.id),
        ("Riya Thomas", "CS23007", "CSE", "3rd Year", "+91 90000 10007", bus_b.id),
        ("Adil Basheer", "CS23008", "CSE", "3rd Year", "+91 90000 10008", bus_b.id),
        ("Sneha Nair", "CS23009", "CSE", "3rd Year", "+91 90000 10009", bus_b.id),
        ("Arjun Das", "CS23010", "CSE", "3rd Year", "+91 90000 10010", bus_b.id),
    ]
    student_users = []
    for name, reg, dept, yr, phone, b_id in sample_students:
        u = User(
            name=name,
            register_number=reg,
            department=dept,
            class_year=yr,
            phone=phone,
            role="student",
        )
        db.add(u)
        db.flush()
        db.add(TripParticipant(trip_id=trip.id, user_id=u.id, bus_id=b_id))
        student_users.append(u)

    # 5. Real Destinations with Verified Historical Information
    dest_vitm = Destination(
        name="Visvesvaraya Industrial & Technological Museum",
        city="Bengaluru",
        state="Karnataka",
        country="India",
        category="Industrial Visit",
        latitude=12.9752,
        longitude=77.5963,
        short_description="Interactive science and engineering museum honoring Bharat Ratna Sir M. Visvesvaraya.",
        history=(
            "Visvesvaraya Industrial & Technological Museum (VITM) was established in Bengaluru "
            "to commemorate Sir M. Visvesvaraya, the renowned Indian civil engineer and statesman. "
            "The foundation stone was laid in 1958, and the museum was inaugurated by Prime Minister "
            "Jawaharlal Nehru in 1962 under the National Council of Science Museums."
        ),
        established_year="1962",
        historical_importance=(
            "One of India's earliest science museums, built to spark curiosity in engineering, "
            "electronics, space technology, and applied mechanics among students and the public."
        ),
        cultural_significance=(
            "Located near Cubbon Park, VITM has hosted generations of school and college students "
            "from across South India with working engineering exhibits."
        ),
        interesting_facts=(
            "The museum features a full-scale Wright Flyer replica, an interactive Engine Hall, "
            "and dedicated galleries on Electrotechnic, Space, and Fun Science."
        ),
        opening_hours="09:30 AM – 06:00 PM (Daily, except Diwali & Ganesh Chaturthi)",
        entry_fee="Check current official ticket counter / student group tariff",
        best_time_to_visit="Morning hours (10:00 AM – 01:00 PM) on weekdays",
        visitor_rules="Carry college ID cards for student group visits; follow staff instructions near live demos.",
        shopping_areas="MG Road and Church Street (walking distance)",
        local_transport="Cubbon Park Metro Station (Purple Line) is about 500m away.",
        tips="Allow at least 2 hours to explore the Engine Hall and Space gallery.",
        main_image="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=80",
        gallery_images=json.dumps([
            "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=80",
            "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80",
        ]),
    )

    dest_lalbagh = Destination(
        name="Lalbagh Botanical Garden",
        city="Bengaluru",
        state="Karnataka",
        country="India",
        category="Nature & Heritage",
        latitude=12.9507,
        longitude=77.5848,
        short_description="Historic 240-acre botanical garden famed for its 1889 Glass House and ancient rock formation.",
        history=(
            "Lalbagh Botanical Garden was originally commissioned in 1760 by Hyder Ali, ruler of Mysore, "
            "and later expanded and enriched with rare global plant species by his son Tipu Sultan. "
            "The iconic Glass House inside the garden was modeled after London's Crystal Palace and "
            "completed in 1889."
        ),
        established_year="1760",
        historical_importance=(
            "The garden also preserves the Lalbagh Rock, a 3-billion-year-old Peninsular Gneiss "
            "formation designated as a National Geological Monument of India."
        ),
        cultural_significance=(
            "Famous across India for its bi-annual Independence Day and Republic Day flower shows "
            "hosted inside the Glass House."
        ),
        interesting_facts=(
            "It spans roughly 240 acres in central Bengaluru and contains over 1,000 plant species, "
            "including century-old trees and a serene lake."
        ),
        opening_hours="06:00 AM – 07:00 PM (Daily)",
        entry_fee="Nominal park entry (check gate for updated fee)",
        best_time_to_visit="Early morning or late afternoon (04:00 PM – 06:30 PM)",
        visitor_rules="No plastic littering; stay on marked pathways near the lake and rock monument.",
        shopping_areas="Gandhi Bazaar & Jayanagar 4th Block nearby",
        local_transport="Lalbagh Metro Station (Green Line) connects directly to the West Gate.",
        tips="Wear comfortable walking shoes and bring water.",
        main_image="https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1000&q=80",
        gallery_images=json.dumps([
            "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1000&q=80",
        ]),
    )

    dest_infosys = Destination(
        name="Infosys Mysuru Campus (Industrial Visit)",
        city="Mysuru",
        state="Karnataka",
        country="India",
        category="Industrial Visit",
        latitude=12.3578,
        longitude=76.5977,
        short_description="Renowned 337-acre corporate campus and Global Education Centre for software engineering training.",
        history=(
            "Located in Hebbal Industrial Area on the outskirts of Mysuru, the Infosys campus serves "
            "as the company's Global Education Centre (GEC). Established to train thousands of newly "
            "hired software engineers in technology and professional skills, it became one of the "
            "largest corporate education facilities in the world."
        ),
        established_year="2005 (GEC)",
        historical_importance=(
            "A landmark example of India's modern IT industry growth and large-scale engineering "
            "education infrastructure."
        ),
        cultural_significance=(
            "Known for its sustainable architecture, green landscapes, food courts, and iconic "
            "neoclassical-inspired Global Education Centre building."
        ),
        interesting_facts=(
            "Entry requires prior institutional approval; photography inside certain work zones "
            "is restricted per campus policy."
        ),
        opening_hours="By prior institutional appointment only",
        entry_fee="Pre-approved college visit",
        best_time_to_visit="Scheduled morning slot (10:00 AM – 01:00 PM)",
        visitor_rules="Mandatory college ID card, formal/smart-casual dress code, and prior guest pass list.",
        shopping_areas="Mysuru city center (approx. 10 km away)",
        local_transport="Campus is accessed via chartered college bus from Ring Road.",
        tips="Keep phones on silent during technical sessions and prepare questions for the Q&A.",
        main_image="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80",
        gallery_images=json.dumps([
            "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80",
        ]),
    )

    dest_palace = Destination(
        name="Mysore Palace (Amba Vilas Palace)",
        city="Mysuru",
        state="Karnataka",
        country="India",
        category="Historical Monument",
        latitude=12.3052,
        longitude=76.6552,
        short_description="Grand Indo-Saracenic royal palace of the Wadiyar dynasty, illuminated on evenings and Sundays.",
        history=(
            "Mysore Palace, officially known as Amba Vilas Palace, is the historical residence of "
            "the Wadiyar dynasty of the Kingdom of Mysore. After an earlier wooden palace was destroyed "
            "by fire in 1897, the present palace was commissioned and designed by British architect "
            "Henry Irwin, with construction completed in 1912."
        ),
        established_year="1912",
        historical_importance=(
            "A celebrated masterpiece of Indo-Saracenic architecture blending Hindu, Rajput, Mughal, "
            "and Gothic design elements."
        ),
        cultural_significance=(
            "Centerpiece of the world-famous Mysuru Dasara festival, where the palace is illuminated "
            "with tens of thousands of incandescent bulbs."
        ),
        interesting_facts=(
            "Features richly carved rosewood doors, stained glass ceilings in the Kalyana Mantapa, "
            "and grand Durbar halls displaying royal murals."
        ),
        opening_hours="10:00 AM – 05:30 PM (Daily); Illumination typically 07:00 PM – 07:45 PM on Sundays & public holidays",
        entry_fee="Check official Mysore Palace counter for student & general rates",
        best_time_to_visit="Late afternoon to stay for evening grounds viewing",
        visitor_rules="Footwear must be deposited outside; photography inside the main palace interior is restricted.",
        shopping_areas="Devaraja Market and Cauvery Handicrafts Emporium (nearby)",
        local_transport="Centrally located near Mysuru City Bus Stand and Mysuru Junction railway station.",
        tips="Keep small change ready for footwear deposit counters and enjoy the lawns outside.",
        main_image="https://images.unsplash.com/photo-1600100397608-e4b45bc7b3c4?auto=format&fit=crop&w=1000&q=80",
        gallery_images=json.dumps([
            "https://images.unsplash.com/photo-1600100397608-e4b45bc7b3c4?auto=format&fit=crop&w=1000&q=80",
        ]),
    )

    db.add_all([dest_vitm, dest_lalbagh, dest_infosys, dest_palace])
    db.flush()

    # Link Destinations to Trip in travel order
    db.add_all([
        TripDestination(trip_id=trip.id, destination_id=dest_vitm.id, visit_order=1, day_number=1),
        TripDestination(trip_id=trip.id, destination_id=dest_lalbagh.id, visit_order=2, day_number=1),
        TripDestination(trip_id=trip.id, destination_id=dest_infosys.id, visit_order=3, day_number=2),
        TripDestination(trip_id=trip.id, destination_id=dest_palace.id, visit_order=4, day_number=2),
    ])

    # Attractions (Real nearby places)
    db.add_all([
        DestinationAttraction(destination_id=dest_vitm.id, name="Cubbon Park", description="Expansive 300-acre historic green lung right beside the museum.", location="Kasturba Road, Bengaluru", category="Nature"),
        DestinationAttraction(destination_id=dest_vitm.id, name="Vidhana Soudha", description="Iconic Neo-Dravidian granite seat of Karnataka's state legislature.", location="Ambedkar Veedhi, Bengaluru", category="Landmark"),
        DestinationAttraction(destination_id=dest_lalbagh.id, name="Glass House", description="1889 iron-and-glass conservatory modeled on London's Crystal Palace.", location="Central Lalbagh", category="Monument"),
        DestinationAttraction(destination_id=dest_lalbagh.id, name="Peninsular Gneiss Rock", description="Ancient geological monument estimated to be ~3 billion years old.", location="Lalbagh West Hill", category="Nature"),
        DestinationAttraction(destination_id=dest_infosys.id, name="Global Education Centre Dome", description="Neoclassical training center building renowned for its grand columns.", location="Hebbal Industrial Area, Mysuru", category="Campus Landmark"),
        DestinationAttraction(destination_id=dest_palace.id, name="Devaraja Market", description="Century-old bustling market famed for flowers, spices, incense, and fruits.", location="Sayyaji Rao Road, Mysuru", category="Market"),
        DestinationAttraction(destination_id=dest_palace.id, name="Chamundi Hill Viewpoint", description="Hilltop viewpoint overlooking Mysuru city and the palace.", location="Chamundi Hills (~13 km)", category="Nature"),
    ])

    # Food Spots (Real famous spots)
    db.add_all([
        FoodSpot(destination_id=dest_vitm.id, name="Koshy's Parade Café", description="Historic Bengaluru institution serving classic South Indian & continental fare.", address="St. Mark's Road, Bengaluru", specialty="Filter Coffee & Breakfast", price_range="₹200 – ₹450", spot_type="Café"),
        FoodSpot(destination_id=dest_vitm.id, name="Church Street Social & Cafés", description="Vibrant student-friendly street lined with quick bites and bookstores.", address="Church Street, Bengaluru", specialty="Snacks & Fast Casual", price_range="₹150 – ₹400", spot_type="Street & Cafés"),
        FoodSpot(destination_id=dest_lalbagh.id, name="Mavalli Tiffin Rooms (MTR)", description="Iconic restaurant established in 1924 near Lalbagh's main gate.", address="Lalbagh Road, Bengaluru", specialty="Masala Dosa, Rava Idli & Filter Coffee", price_range="₹150 – ₹300", spot_type="Traditional Restaurant"),
        FoodSpot(destination_id=dest_infosys.id, name="Campus Food Court (Sample Note)", description="Multi-cuisine student-friendly meals during authorized campus tours.", address="Infosys Mysuru Campus", specialty="South & North Indian Thali", price_range="₹80 – ₹200", spot_type="Food Court"),
        FoodSpot(destination_id=dest_palace.id, name="Mylari Dosa (Original)", description="Well-known Mysuru spot famous for soft butter Mysore masala dosas.", address="Agrahara / Nazarbad, Mysuru", specialty="Butter Masala Dosa", price_range="₹80 – ₹180", spot_type="Local Specialty"),
        FoodSpot(destination_id=dest_palace.id, name="Guru Sweet Mart", description="Famous traditional sweet shop associated with the origin of Mysore Pak.", address="Sayyaji Rao Road, Mysuru", specialty="Mysore Pak", price_range="₹100 – ₹300", spot_type="Sweet Shop"),
    ])

    # 6. Itinerary Days & Activities
    day1 = ItineraryDay(
        trip_id=trip.id,
        day_number=1,
        date=start_dt,
        title="Bengaluru Science & Heritage Exploration",
        starting_location="College Main Gate",
        accommodation="Parkview Residency, Mysuru",
        travel_details="Chartered AC Coaches (Bus A & Bus B) via NH-275",
        notes="Carry college ID cards and water bottles. Wear comfortable walking shoes.",
    )
    day2 = ItineraryDay(
        trip_id=trip.id,
        day_number=2,
        date=start_dt + timedelta(days=1),
        title="Industrial Visit & Royal Mysuru",
        starting_location="Parkview Residency, Mysuru",
        accommodation="Parkview Residency, Mysuru",
        travel_details="Local coach transfers across Mysuru",
        notes="Smart-casual/formal dress code is mandatory for the morning campus visit.",
    )
    day3 = ItineraryDay(
        trip_id=trip.id,
        day_number=3,
        date=start_dt + timedelta(days=2),
        title="Local Markets & Return Journey",
        starting_location="Parkview Residency, Mysuru",
        accommodation="Return to College",
        travel_details="Evening highway return to campus",
        notes="Check hotel rooms carefully before checkout so nothing is left behind.",
    )
    db.add_all([day1, day2, day3])
    db.flush()

    db.add_all([
        Activity(itinerary_day_id=day1.id, title="Departure from College Campus", description="Board assigned buses (Bus A / Bus B) after roll call.", start_time="06:00 AM", end_time="06:30 AM", location="College Main Gate", activity_type="travel", sort_order=1, is_completed=True),
        Activity(itinerary_day_id=day1.id, title="Breakfast Halt", description="Fresh idli, dosa, and tea break along the highway.", start_time="08:30 AM", end_time="09:15 AM", location="Highway Food Plaza", activity_type="meal", sort_order=2, is_completed=True),
        Activity(itinerary_day_id=day1.id, title="Visvesvaraya Museum Visit", description="Guided tour of Engine Hall, Electrotechnic, and Space galleries.", start_time="10:00 AM", end_time="12:45 PM", location="Kasturba Road, Bengaluru", destination_id=dest_vitm.id, activity_type="visit", sort_order=3, is_completed=False),
        Activity(itinerary_day_id=day1.id, title="Group Lunch near Lalbagh", description="Traditional South Indian meals near MTR / Lalbagh gate.", start_time="01:00 PM", end_time="02:00 PM", location="Lalbagh Road", activity_type="meal", sort_order=4, is_completed=False),
        Activity(itinerary_day_id=day1.id, title="Lalbagh Botanical Garden Walk", description="Explore the 1889 Glass House and Peninsular Gneiss rock monument.", start_time="02:30 PM", end_time="05:00 PM", location="Lalbagh West Gate", destination_id=dest_lalbagh.id, activity_type="sightseeing", sort_order=5, is_completed=False),
        Activity(itinerary_day_id=day1.id, title="Drive to Mysuru & Hotel Check-in", description="Check into rooms, freshen up, and have dinner.", start_time="05:30 PM", end_time="09:30 PM", location="Parkview Residency, Mysuru", activity_type="hotel", sort_order=6, is_completed=False),

        Activity(itinerary_day_id=day2.id, title="Hotel Breakfast & Roll Call", description="Assemble in the lobby with college ID cards.", start_time="08:00 AM", end_time="08:45 AM", location="Hotel Dining Hall", activity_type="meal", sort_order=1, is_completed=False),
        Activity(itinerary_day_id=day2.id, title="Infosys Mysuru Campus Session", description="Orientation talk, architecture tour, and Q&A with software engineers.", start_time="09:30 AM", end_time="12:45 PM", location="Hebbal Industrial Area, Mysuru", destination_id=dest_infosys.id, activity_type="visit", sort_order=2, is_completed=False),
        Activity(itinerary_day_id=day2.id, title="Lunch Break", description="Group lunch in Mysuru city center.", start_time="01:00 PM", end_time="02:15 PM", location="Sayyaji Rao Road", activity_type="meal", sort_order=3, is_completed=False),
        Activity(itinerary_day_id=day2.id, title="Mysore Palace Heritage Tour", description="Walk through the Durbar halls and royal architecture of Amba Vilas Palace.", start_time="03:00 PM", end_time="05:30 PM", location="Mysore Palace", destination_id=dest_palace.id, activity_type="sightseeing", sort_order=4, is_completed=False),
        Activity(itinerary_day_id=day2.id, title="Evening Devaraja Market & Dinner", description="Optional shopping for Mysore Pak & handicrafts, followed by dinner.", start_time="06:00 PM", end_time="08:30 PM", location="Devaraja Market", activity_type="meal", sort_order=5, is_completed=False),

        Activity(itinerary_day_id=day3.id, title="Breakfast & Hotel Checkout", description="Pack luggage and load into assigned buses.", start_time="08:30 AM", end_time="09:30 AM", location="Parkview Residency", activity_type="hotel", sort_order=1, is_completed=False),
        Activity(itinerary_day_id=day3.id, title="Group Photo & Return Journey", description="Final group photograph and departure back to college.", start_time="10:00 AM", end_time="06:30 PM", location="College Campus", activity_type="travel", sort_order=2, is_completed=False),
    ])

    # 7. Sample Attendance (Only first destination pre-filled so students can test marking friends on others!)
    for idx, stu in enumerate(student_users):
        st = "present" if idx < 8 else "absent"
        db.add(
            Attendance(
                trip_id=trip.id,
                destination_id=dest_vitm.id,
                user_id=stu.id,
                status=st,
                marked_by=student_users[1].id,  # Marked by Ziyan MP (demo)
            )
        )

    # 8. Sample Announcements
    db.add_all([
        Announcement(
            trip_id=trip.id,
            title="Welcome to TripMate – Sample IV Trip!",
            message="This is sample demonstration data for testing. Mark attendance for yourself and your friends at each destination, and explore history, attractions, and food spots.",
            priority="important",
            category="General",
            created_by=coordinator.id,
        ),
        Announcement(
            trip_id=trip.id,
            title="Dress Code Reminder for Day 2 Campus Visit",
            message="Please carry your original College ID card and wear formal or smart-casual attire tomorrow morning for the Infosys Mysuru campus tour.",
            priority="urgent",
            category="Destination Update",
            created_by=coordinator.id,
        ),
        Announcement(
            trip_id=trip.id,
            title="Breakfast Time Confirmed",
            message="Breakfast opens at 08:00 AM in the hotel dining hall. Please assemble near the bus by 08:50 AM.",
            priority="normal",
            category="Meal Reminder",
            created_by=coordinator.id,
        ),
    ])

    # 9. Sample Memories
    db.add_all([
        Memory(
            trip_id=trip.id,
            destination_id=dest_vitm.id,
            day_number=1,
            user_id=student_users[0].id,
            image_url="https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80",
            caption="Morning group check-in before starting our Industrial Visit! (Sample)",
        ),
        Memory(
            trip_id=trip.id,
            destination_id=dest_palace.id,
            day_number=2,
            user_id=student_users[1].id,
            image_url="https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=900&q=80",
            caption="Incredible heritage architecture across Karnataka! (Sample)",
        ),
    ])

    # 10. Emergency Contacts
    db.add_all([
        EmergencyContact(trip_id=trip.id, name="Prof. Rajesh Nair (Sample)", phone="+91 98450 11223", contact_type="Coordinator", notes="Primary Trip Coordinator – Bus A"),
        EmergencyContact(trip_id=trip.id, name="Dr. Kavitha Rao (Sample)", phone="+91 98450 44556", contact_type="Faculty", notes="Faculty In-Charge – Bus B"),
        EmergencyContact(trip_id=trip.id, name="Suresh Kumar (Bus A)", phone="+91 98450 22334", contact_type="Driver", notes="Bus KL-07-IV-1024"),
        EmergencyContact(trip_id=trip.id, name="Manjunath R (Bus B)", phone="+91 98450 33445", contact_type="Driver", notes="Bus KL-07-IV-2048"),
        EmergencyContact(trip_id=trip.id, name="National Emergency Helpline", phone="112", contact_type="Emergency", notes="Police / Ambulance / Fire (India)"),
        EmergencyContact(trip_id=trip.id, name="KR Hospital, Mysuru (Nearby)", phone="0821-2420105", contact_type="Hospital", notes="Verify exact emergency line on arrival"),
    ])

    db.commit()
    logger.info("Sample TripMate data seeded successfully.")
