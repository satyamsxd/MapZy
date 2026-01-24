from fastapi import FastAPI, UploadFile, File, Form, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from geoalchemy2 import Geography
from fastapi_socketio import SocketManager
from routes import complaints
app.include_router(complaints.router, prefix="/api")

import jwt
import uuid
import os

DATABASE_URL = "postgresql://user:pass@localhost/mapzy"
JWT_SECRET = "mapzy_super_secret"

engine = create_engine(DATABASE_URL)
Session = sessionmaker(bind=engine)

app = FastAPI()
socket = SocketManager(app=app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_headers=["*"],
    allow_methods=["*"],
)

# 🔐 AUTH MIDDLEWARE
def get_user(token: str = Depends(lambda req: req.headers.get("Authorization").split(" ")[1])):
    decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    return decoded
