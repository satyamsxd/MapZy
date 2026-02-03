# FastAPI Main Application
from fastapi import FastAPI, UploadFile, File, Form, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import jwt
import uuid
import os

# Import AI modules
from ai.clustering import GeospatialClusterer
from ai.models import ClusteringRequest

# Database configuration
DATABASE_URL = "postgresql://postgres:kanika4db@localhost:5432/mapzy"
JWT_SECRET = "mapzy_super_secret"

# Create database engine
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

# Initialize FastAPI app
app = FastAPI(title="MapZy AI Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AI clusterer
clusterer = GeospatialClusterer()

# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Dependency to authenticate user
def get_user(token: str = Depends(lambda req: req.headers.get("Authorization", "").replace("Bearer ", ""))):
    if not token:
        return None
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return decoded
    except:
        return None

# Health check endpoint
@app.get("/")
async def root():
    return {
        "service": "MapZy AI Service",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "clustering": "/api/ai/cluster",
            "docs": "/docs"
        }
    }

@app.get("/health")
async def health_check():
    """Health check endpoint for AI service"""
    return {
        "status": "healthy",
        "service": "MapZy AI Clustering",
        "version": "1.0.0"
    }

@app.post("/api/ai/cluster")
async def cluster_complaints(request: ClusteringRequest):
    """
    AI endpoint for geospatial clustering of complaints
    Identifies hotspots automatically using machine learning
    """
    try:
        # Convert complaints to dictionary format
        complaints_data = []
        for comp in request.complaints:
            complaints_data.append({
                "id": comp.id,
                "lat": comp.lat,
                "lng": comp.lng,
                "severity": comp.severity,
                "description": comp.description,
                "status": comp.status
            })
        
        # Update clusterer parameters if provided
        if request.eps_km:
            clusterer.eps = request.eps_km / 111.0
        if request.min_samples:
            clusterer.min_samples = request.min_samples
        
        # Perform AI clustering
        result = clusterer.cluster_complaints(complaints_data)
        
        return result
        
    except Exception as e:
        return {
            "error": str(e),
            "clusters": [],
            "hotspots": [],
            "statistics": {"error": True}
        }

# Complaints endpoint (if you still want to keep it)
@app.post("/api/complaints")
async def create_complaint(
    description: str = Form(...),
    severity: int = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    image: UploadFile = File(...),
    user = Depends(get_user)
):
    """
    Create a new complaint (kept for compatibility)
    Consider moving this to Node.js as primary
    """
    return {
        "message": "Use Node.js endpoint for complaints",
        "recommended_endpoint": "POST http://localhost:5001/api/complaints"
    }

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting MapZy AI Service on http://localhost:8000")
    print("📊 AI Clustering available at /api/ai/cluster")
    print("📚 API Documentation at http://localhost:8000/docs")
    uvicorn.run(app, host="0.0.0.0", port=8000)