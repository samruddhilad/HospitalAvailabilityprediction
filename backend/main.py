import json
import os
import uuid
from typing import List, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()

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

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/login")
def login(req: LoginRequest):
    db = load_db()
    for u in db.get("users", []):
        if u["email"] == req.email and u["password"] == req.password:
            return u
    raise HTTPException(status_code=401, detail="Invalid credentials")

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str  # "patient" or "hospital"

@app.post("/api/register")
def register(req: RegisterRequest):
    db = load_db()
    # Check if email already exists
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

    # If registering as a hospital admin, create a stub hospital entry too
    if req.role == "hospital":
        hospital_id = "h_" + str(uuid.uuid4())[:8]
        new_user["hospitalId"] = hospital_id
        new_hospital = {
            "id": hospital_id,
            "name": f"{req.name}'s Hospital",
            "location": "Location not set",
            "specialties": [],
            "beds": {
                "icu": {"total": 0, "occupied": 0},
                "general": {"total": 0, "occupied": 0}
            },
            "latitude": 0,
            "longitude": 0,
            "distance": "Unknown"
        }
        db.setdefault("hospitals", []).append(new_hospital)

    db.setdefault("users", []).append(new_user)
    save_db(db)
    return new_user

@app.get("/api/hospitals")
def get_hospitals():
    db = load_db()
    return db.get("hospitals", [])

@app.get("/api/hospitals/{hospital_id}")
def get_hospital(hospital_id: str):
    db = load_db()
    for h in db.get("hospitals", []):
        if h["id"] == hospital_id:
            return h
    raise HTTPException(status_code=404, detail="Hospital not found")

class BedUpdateRequest(BaseModel):
    icu_total: int
    icu_occupied: int
    general_total: int
    general_occupied: int

@app.put("/api/hospitals/{hospital_id}/beds")
def update_beds(hospital_id: str, req: BedUpdateRequest):
    db = load_db()
    for h in db.get("hospitals", []):
        if h["id"] == hospital_id:
            h["beds"] = {
                "icu": {"total": req.icu_total, "occupied": req.icu_occupied},
                "general": {"total": req.general_total, "occupied": req.general_occupied}
            }
            save_db(db)
            return h
    raise HTTPException(status_code=404, detail="Hospital not found")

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
    db.setdefault("appointments", []).append(new_app)
    save_db(db)
    return new_app

class AppointmentUpdateStatus(BaseModel):
    status: str

@app.put("/api/appointments/{appointment_id}/status")
def update_appointment_status(appointment_id: str, req: AppointmentUpdateStatus):
    db = load_db()
    for a in db.get("appointments", []):
        if a["id"] == appointment_id:
            a["status"] = req.status
            save_db(db)
            return a
    raise HTTPException(status_code=404, detail="Appointment not found")

class PredictRequest(BaseModel):
    symptoms: str

@app.post("/api/predict")
def predict_triage(req: PredictRequest):
    symptoms = req.symptoms.lower()
    
    if any(word in symptoms for word in ["chest pain", "heart", "breathing", "stroke", "bleeding"]):
        level = "Red"
        message = "Critical: Immediate emergency care is required. An ambulance should be called."
        action = "Call Emergency Services (911)"
    elif any(word in symptoms for word in ["broken", "fever", "severe pain", "headache"]):
        level = "Yellow"
        message = "Urgent: You should visit an emergency room or an urgent care center within the next few hours."
        action = "Visit Nearest ER/Urgent Care"
    else:
        level = "Green"
        message = "Non-Urgent: You can see your primary care physician or visit a walk-in clinic during normal hours."
        action = "Schedule a Standard Appointment"
        
    return {"level": level, "message": message, "action": action}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
