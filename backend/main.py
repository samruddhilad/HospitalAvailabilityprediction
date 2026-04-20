import json
import os
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="MediRoute AI API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "database.json")

def load_db():
    if not os.path.exists(DB_PATH):
        return {"users": [], "hospitals": [], "appointments": []}
    with open(DB_PATH, "r") as f:
        return json.load(f)

def save_db(data):
    with open(DB_PATH, "w") as f:
        json.dump(data, f, indent=2)

# ─────────────────────────────────────────────
#  AUTH
# ─────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/login")
def login(req: LoginRequest):
    db = load_db()
    for u in db.get("users", []):
        if u["email"] == req.email and u["password"] == req.password:
            # Return user without password
            return {k: v for k, v in u.items() if k != "password"}
    raise HTTPException(status_code=401, detail="Invalid email or password.")

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str  # "patient" or "hospital"

@app.post("/api/register")
def register(req: RegisterRequest):
    db = load_db()
    for u in db.get("users", []):
        if u["email"] == req.email:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

    new_user: Dict[str, Any] = {
        "id": "u_" + str(uuid.uuid4())[:8],
        "name": req.name,
        "email": req.email,
        "password": req.password,
        "role": req.role,
    }

    if req.role == "hospital":
        hospital_id = "h_" + str(uuid.uuid4())[:8]
        new_user["hospitalId"] = hospital_id
        new_hospital = {
            "id": hospital_id,
            "name": f"{req.name}'s Hospital",
            "location": "Location not set",
            "contact": "",
            "lat": 0.0,
            "lng": 0.0,
            "totalBeds": 0,
            "availableBeds": 0,
            "totalIcuBeds": 0,
            "availableIcuBeds": 0,
            "availableDoctors": 0,
            "specialization": "General",
            "emergencyReady": False,
            "lastUpdated": datetime.utcnow().isoformat() + "Z"
        }
        db.setdefault("hospitals", []).append(new_hospital)

    db.setdefault("users", []).append(new_user)
    save_db(db)
    return {k: v for k, v in new_user.items() if k != "password"}

# ─────────────────────────────────────────────
#  HOSPITALS
# ─────────────────────────────────────────────

@app.get("/api/hospitals")
def get_hospitals():
    db = load_db()
    return db.get("hospitals", [])

class HospitalCreateRequest(BaseModel):
    name: str
    location: str
    contact: Optional[str] = ""
    lat: float = 0.0
    lng: float = 0.0
    totalBeds: int = 0
    availableBeds: int = 0
    totalIcuBeds: int = 0
    availableIcuBeds: int = 0
    availableDoctors: int = 0
    specialization: str = "General"
    emergencyReady: bool = False

@app.post("/api/hospitals")
def create_hospital(req: HospitalCreateRequest):
    db = load_db()
    hospital_id = "h_" + str(uuid.uuid4())[:8]
    new_hospital = {
        "id": hospital_id,
        "name": req.name,
        "location": req.location,
        "contact": req.contact,
        "lat": req.lat,
        "lng": req.lng,
        "totalBeds": req.totalBeds,
        "availableBeds": req.availableBeds,
        "totalIcuBeds": req.totalIcuBeds,
        "availableIcuBeds": req.availableIcuBeds,
        "availableDoctors": req.availableDoctors,
        "specialization": req.specialization,
        "emergencyReady": req.emergencyReady,
        "lastUpdated": datetime.utcnow().isoformat() + "Z"
    }
    db.setdefault("hospitals", []).append(new_hospital)
    save_db(db)
    return new_hospital

@app.get("/api/hospitals/{hospital_id}")
def get_hospital(hospital_id: str):
    db = load_db()
    for h in db.get("hospitals", []):
        if h["id"] == hospital_id:
            return h
    raise HTTPException(status_code=404, detail="Hospital not found")

class HospitalUpdateRequest(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    contact: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    totalBeds: Optional[int] = None
    availableBeds: Optional[int] = None
    totalIcuBeds: Optional[int] = None
    availableIcuBeds: Optional[int] = None
    availableDoctors: Optional[int] = None
    specialization: Optional[str] = None
    emergencyReady: Optional[bool] = None

@app.put("/api/hospitals/{hospital_id}")
def update_hospital(hospital_id: str, req: HospitalUpdateRequest):
    db = load_db()
    for h in db.get("hospitals", []):
        if h["id"] == hospital_id:
            update_data = {k: v for k, v in req.dict().items() if v is not None}
            h.update(update_data)
            h["lastUpdated"] = datetime.utcnow().isoformat() + "Z"
            save_db(db)
            return h
    raise HTTPException(status_code=404, detail="Hospital not found")

# ─────────────────────────────────────────────
#  APPOINTMENTS
# ─────────────────────────────────────────────

@app.get("/api/appointments")
def get_appointments(hospitalId: str = None, patientId: str = None):
    db = load_db()
    apps = db.get("appointments", [])
    if hospitalId:
        apps = [a for a in apps if a["hospitalId"] == hospitalId]
    if patientId:
        apps = [a for a in apps if a["patientId"] == patientId]
    return apps

class AppointmentCreate(BaseModel):
    patientId: str
    patientName: str
    hospitalId: str
    hospitalName: str
    date: str
    time: str
    reason: str

@app.post("/api/appointments")
def create_appointment(req: AppointmentCreate):
    db = load_db()
    new_app = req.dict()
    new_app["id"] = "a_" + str(uuid.uuid4())[:8]
    new_app["status"] = "pending"
    new_app["createdAt"] = datetime.utcnow().isoformat() + "Z"
    db.setdefault("appointments", []).append(new_app)
    save_db(db)
    return new_app

class AppointmentUpdateStatus(BaseModel):
    status: str  # "accepted" | "rejected"

@app.put("/api/appointments/{appointment_id}/status")
def update_appointment_status(appointment_id: str, req: AppointmentUpdateStatus):
    db = load_db()
    for a in db.get("appointments", []):
        if a["id"] == appointment_id:
            a["status"] = req.status
            save_db(db)
            return a
    raise HTTPException(status_code=404, detail="Appointment not found")

# ─────────────────────────────────────────────
#  AI TRIAGE
# ─────────────────────────────────────────────

class PredictRequest(BaseModel):
    symptoms: str

@app.post("/api/predict")
def predict_triage(req: PredictRequest):
    symptoms = req.symptoms.lower()
    if any(w in symptoms for w in ["chest pain", "heart attack", "stroke", "can't breathe", "bleeding heavily", "unconscious"]):
        return {"level": "Red", "message": "Critical: Immediate emergency care required. Call an ambulance now.", "action": "Call Emergency Services (911)"}
    elif any(w in symptoms for w in ["broken", "fracture", "high fever", "severe pain", "head injury", "vomiting"]):
        return {"level": "Yellow", "message": "Urgent: Visit an emergency room or urgent care center within 2–4 hours.", "action": "Visit Nearest ER / Urgent Care"}
    else:
        return {"level": "Green", "message": "Non-Urgent: Schedule an appointment with your primary care physician.", "action": "Schedule a Standard Appointment"}

# ─────────────────────────────────────────────
#  AI HOSPITAL RECOMMENDER
# ─────────────────────────────────────────────

import math

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two GPS points in kilometres."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

def ai_score(hospital: dict, patient_lat: float, patient_lon: float, specialization: str = "") -> dict:
    """
    Composite AI score out of 100:
      - Distance       : 40 pts  (closer = better, falls off after 50 km)
      - Bed Avail      : 25 pts  (available / total)
      - ICU Avail      : 20 pts  (available_icu / total_icu)
      - Emergency Ready: 10 pts  (binary flag)
      - Specialization : 5  pts  (keyword match bonus)
    """
    dist_km   = haversine_km(patient_lat, patient_lon, hospital.get("lat", 0), hospital.get("lng", 0))
    dist_score = max(0.0, 1.0 - dist_km / 50.0) * 40.0

    total_beds = hospital.get("totalBeds", 1) or 1
    avail_beds = hospital.get("availableBeds", 0)
    bed_score  = (avail_beds / total_beds) * 25.0

    total_icu  = hospital.get("totalIcuBeds", 1) or 1
    avail_icu  = hospital.get("availableIcuBeds", 0)
    icu_score  = (avail_icu / total_icu) * 20.0

    emg_score  = 10.0 if hospital.get("emergencyReady") else 0.0

    spec_score = 0.0
    if specialization:
        hosp_spec = hospital.get("specialization", "").lower()
        if any(kw.strip().lower() in hosp_spec for kw in specialization.split(",")):
            spec_score = 5.0

    total = dist_score + bed_score + icu_score + emg_score + spec_score

    # Breakdown labels for the frontend
    return {
        **hospital,
        "distanceKm":      round(dist_km, 1),
        "aiScore":         round(total, 1),
        "scoreBreakdown": {
            "distance":       round(dist_score, 1),
            "bedAvailability": round(bed_score, 1),
            "icuAvailability": round(icu_score, 1),
            "emergency":       round(emg_score, 1),
            "specialization":  round(spec_score, 1),
        },
        "recommendation": (
            "Best Match"      if total >= 70 else
            "Good Option"     if total >= 45 else
            "Consider"
        ),
    }

@app.get("/api/recommend")
def recommend_hospitals(lat: float, lon: float, specialization: str = "", limit: int = 5):
    """
    Returns registered hospitals ranked by a composite AI score based on
    patient GPS coordinates, bed availability, ICU seats, emergency readiness,
    and optional specialization preference.
    """
    db = load_db()
    hospitals = db.get("hospitals", [])

    scored = [ai_score(h, lat, lon, specialization) for h in hospitals]
    scored.sort(key=lambda x: x["aiScore"], reverse=True)
    return scored[:limit]


if __name__ == "__main__":
    import uvicorn
    import os
    
    # Render sets the PORT environment variable. Default to 8000 if not set.
    port = int(os.environ.get("PORT", 8000))
    
    # reload=True is removed because it is not recommended for production deployments.
    uvicorn.run("main:app", host="0.0.0.0", port=port)
