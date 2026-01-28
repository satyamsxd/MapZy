import socket
from fastapi import APIRouter, UploadFile, File, Form, Depends
from geoalchemy2.shape import from_shape
from shapely.geometry import Point
from sqlalchemy.orm import Session

import jwt
import uuid
import os

def get_db():
    # You'll need to create engine here or import it
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    
    DATABASE_URL = "postgresql://postgres:kanika4db@localhost:5432/mapzy"
    engine = create_engine(DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# JWT authentication
def get_user(token: str = Depends(lambda req: req.headers.get("Authorization", "").replace("Bearer ", ""))):
    JWT_SECRET = "mapzy_super_secret"
    if not token:
        return None
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return decoded
    except:
        return None

router = APIRouter()

@router.post("/complaints")
async def create_complaint(
    description: str = Form(...),
    severity: int = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    image: UploadFile = File(...),
    user = Depends(get_user)
):
    
 router = APIRouter()

@router.post("/complaints")
async def create_complaint(
    description: str = Form(...),
    severity: int = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    image: UploadFile = File(...),
    user = Depends(get_user)
):
    db = Session()

    filename = f"{uuid.uuid4()}.jpg"
    path = f"uploads/{filename}"

    with open(path, "wb") as f:
        f.write(await image.read())

    point = from_shape(Point(lng, lat), srid=4326)

    result = db.execute(
        """
        INSERT INTO complaints (user_id, description, severity, image_url, location)
        VALUES (%s,%s,%s,%s,%s)
        RETURNING id
        """,
        (user["userId"], description, severity, path, point)
    )

    complaint_id = result.fetchone()[0]
    db.commit()

    # 🔥 REALTIME PUSH TO ADMINS
    await socket.emit("new_complaint", {
        "id": complaint_id,
        "lat": lat,
        "lng": lng,
        "severity": severity
    })

    return { "id": complaint_id, "message": "Complaint submitted" }
