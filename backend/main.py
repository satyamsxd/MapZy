# FastAPI Main Application
from fastapi import FastAPI, UploadFile, File, Form, Depends, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import jwt
import uuid
import os
import psycopg2
from datetime import datetime

# Import AI modules
from ai.clustering import GeospatialClusterer
from ai.models import ClusteringRequest

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:satyam4db@localhost:5432/mapzy")
DB_URL = DATABASE_URL
JWT_SECRET = os.getenv("JWT_SECRET", "mapzy_super_secret")

# Create database engine
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

# Initialize FastAPI app
app = FastAPI(title="MapZy AI Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # React Frontend dev
        "http://localhost:5001",  # Node.js Backend
        os.getenv("FRONTEND_URL", "https://mapzy-demo.com") # Production frontend
    ],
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

@app.post("/api/heatmap/grid-optimized")
async def heatmap_grid_optimized(request: Request):
    """
    Optimized heatmap endpoint for large datasets
    Returns grid-based data for efficient rendering
    """
    try:
        data = await request.json()
        bounds = data.get('bounds')
        zoom = data.get('zoom', 12)
        filters = data.get('filters', {})
        
        # Calculate grid size based on zoom
        grid_size = calculate_grid_size(zoom)
        
        # Query database with grid aggregation
        conn = psycopg2.connect(DB_URL)
        cursor = conn.cursor()
        
        query = """
            SELECT 
                FLOOR(lat / %s) * %s + %s/2 as grid_lat,
                FLOOR(lng / %s) * %s + %s/2 as grid_lng,
                COUNT(*) as count,
                AVG(severity) as avg_severity,
                MAX(severity) as max_severity
            FROM (
                SELECT 
                    ST_Y(location::geometry) as lat,
                    ST_X(location::geometry) as lng,
                    severity
                FROM complaints
                WHERE lat BETWEEN %s AND %s
                  AND lng BETWEEN %s AND %s
                  AND status != 'RESOLVED'
            ) as subquery
            GROUP BY FLOOR(lat / %s), FLOOR(lng / %s)
            HAVING COUNT(*) >= 1
            LIMIT 10000
        """
        
        params = [
            grid_size, grid_size, grid_size,
            grid_size, grid_size, grid_size,
            bounds['south'], bounds['north'],
            bounds['west'], bounds['east'],
            grid_size, grid_size
        ]
        
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        grid_data = []
        for row in results:
            grid_data.append({
                "grid_lat": float(row[0]),
                "grid_lng": float(row[1]),
                "count": row[2],
                "avg_severity": float(row[3]),
                "max_severity": row[4],
                "grid_size": grid_size
            })
        
        return {
            "type": "grid",
            "zoom": zoom,
            "grid_size": grid_size,
            "data": grid_data,
            "total_points": sum(g['count'] for g in grid_data),
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def calculate_grid_size(zoom):
    """Calculate appropriate grid size based on zoom level"""
    if zoom <= 8:
        return 1.0  # Country level
    elif zoom <= 10:
        return 0.5  # State level
    elif zoom <= 12:
        return 0.1  # City level
    elif zoom <= 14:
        return 0.05 # District level
    else:
        return 0.01 # Street level

@app.post("/api/heatmap/density-matrix")
async def heatmap_density_matrix(request: Request):
    """
    Create a density matrix for ultra-fast heatmap rendering
    Returns a 2D matrix of densities
    """
    try:
        data = await request.json()
        bounds = data.get('bounds')
        matrix_size = data.get('matrix_size', 50)  # 50x50 matrix
        
        conn = psycopg2.connect(DB_URL)
        cursor = conn.cursor()
        
        # Create density matrix
        query = """
            WITH grid AS (
                SELECT 
                    width_bucket(lat, %s, %s, %s) - 1 as lat_idx,
                    width_bucket(lng, %s, %s, %s) - 1 as lng_idx,
                    severity
                FROM (
                    SELECT 
                        ST_Y(location::geometry) as lat,
                        ST_X(location::geometry) as lng,
                        severity
                    FROM complaints
                    WHERE lat BETWEEN %s AND %s
                      AND lng BETWEEN %s AND %s
                      AND status != 'RESOLVED'
                ) as subquery
            )
            SELECT 
                lat_idx,
                lng_idx,
                COUNT(*) as density,
                AVG(severity) as avg_severity
            FROM grid
            GROUP BY lat_idx, lng_idx
            ORDER BY lat_idx, lng_idx
        """
        
        params = [
            bounds['south'], bounds['north'], matrix_size,
            bounds['west'], bounds['east'], matrix_size,
            bounds['south'], bounds['north'],
            bounds['west'], bounds['east']
        ]
        
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        # Create matrix
        matrix = [[0 for _ in range(matrix_size)] for _ in range(matrix_size)]
        severity_matrix = [[0 for _ in range(matrix_size)] for _ in range(matrix_size)]
        
        for row in results:
            lat_idx, lng_idx, density, avg_severity = row
            if 0 <= lat_idx < matrix_size and 0 <= lng_idx < matrix_size:
                matrix[lat_idx][lng_idx] = density
                severity_matrix[lat_idx][lng_idx] = float(avg_severity)
        
        cursor.close()
        conn.close()
        
        return {
            "type": "matrix",
            "matrix_size": matrix_size,
            "density_matrix": matrix,
            "severity_matrix": severity_matrix,
            "bounds": bounds,
            "total_points": sum(sum(row) for row in matrix),
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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