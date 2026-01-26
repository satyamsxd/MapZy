"""
MapZy AI Service - Standalone AI/ML microservice
Handles: Geospatial clustering, route planning, priority scoring
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import numpy as np
from sklearn.cluster import DBSCAN
import math
import uvicorn

app = FastAPI(title="MapZy AI Service", version="2.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class ComplaintData(BaseModel):
    id: int
    lat: float
    lng: float
    severity: int
    description: Optional[str] = None
    status: Optional[str] = None

class ClusteringRequest(BaseModel):
    complaints: List[ComplaintData]
    eps_km: Optional[float] = 0.5
    min_samples: Optional[int] = 3

class ClusterResult(BaseModel):
    cluster_id: int
    center: dict
    radius_km: float
    total_complaints: int
    avg_severity: float
    complaint_ids: List[int]
    is_hotspot: bool
    priority_level: float

class ClusteringResponse(BaseModel):
    clusters: List[ClusterResult]
    hotspots: List[ClusterResult]
    noise_points: int
    statistics: dict

# AI Clustering Class
class GeospatialClusterer:
    def __init__(self, eps_km=0.5, min_samples=3):
        self.eps = eps_km / 111.0  # km to degrees
        self.min_samples = min_samples
    
    def cluster_complaints(self, complaints):
        if len(complaints) < 2:
            return {
                "clusters": [],
                "hotspots": [],
                "statistics": {"total_complaints": len(complaints), "cluster_count": 0}
            }
        
        # Extract data
        coords = []
        severities = []
        ids = []
        
        for c in complaints:
            coords.append([c['lng'], c['lat']])
            severities.append(c.get('severity', 3))
            ids.append(c.get('id'))
        
        X = np.array(coords)
        
        # DBSCAN clustering
        dbscan = DBSCAN(eps=self.eps, min_samples=self.min_samples)
        labels = dbscan.fit_predict(X)
        
        # Organize results
        clusters = {}
        for i, label in enumerate(labels):
            if label not in clusters:
                clusters[label] = []
            clusters[label].append({
                "id": ids[i],
                "lat": coords[i][1],
                "lng": coords[i][0],
                "severity": severities[i]
            })
        
        # Process clusters
        result_clusters = []
        hotspots = []
        
        for label, points in clusters.items():
            if label == -1:
                continue
                
            lats = [p['lat'] for p in points]
            lngs = [p['lng'] for p in points]
            sevs = [p['severity'] for p in points]
            
            center_lat = sum(lats) / len(lats)
            center_lng = sum(lngs) / len(lngs)
            avg_severity = sum(sevs) / len(sevs)
            count = len(points)
            
            # Calculate radius
            max_dist = 0
            for p in points:
                dist = self._haversine(center_lat, center_lng, p['lat'], p['lng'])
                max_dist = max(max_dist, dist)
            
            # Determine hotspot
            is_hotspot = (count >= 5) or (count >= 3 and avg_severity >= 4)
            priority = min(count * 10 + avg_severity * 10, 100)
            
            cluster_data = {
                "cluster_id": label,
                "center": {"lat": center_lat, "lng": center_lng},
                "radius_km": max_dist,
                "total_complaints": count,
                "avg_severity": round(avg_severity, 2),
                "complaint_ids": [p['id'] for p in points],
                "is_hotspot": is_hotspot,
                "priority_level": priority
            }
            
            result_clusters.append(cluster_data)
            if is_hotspot:
                hotspots.append(cluster_data)
        
        # Sort by priority
        result_clusters.sort(key=lambda x: x['priority_level'], reverse=True)
        hotspots.sort(key=lambda x: x['priority_level'], reverse=True)
        
        return {
            "clusters": result_clusters,
            "hotspots": hotspots,
            "noise_points": len(clusters.get(-1, [])),
            "statistics": {
                "total_complaints": len(complaints),
                "cluster_count": len(result_clusters),
                "hotspot_count": len(hotspots),
                "clustering_percentage": round((len(complaints) - len(clusters.get(-1, []))) / len(complaints) * 100, 1)
            }
        }
    
    def _haversine(self, lat1, lon1, lat2, lon2):
        R = 6371
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        return R * 2 * math.asin(math.sqrt(a))

# Initialize clusterer
clusterer = GeospatialClusterer()

# Routes
@app.get("/")
def root():
    return {"service": "MapZy AI", "status": "running"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/api/ai/cluster", response_model=ClusteringResponse)
async def cluster_endpoint(request: ClusteringRequest):
    try:
        # Convert to dict
        complaints_data = [c.dict() for c in request.complaints]
        
        # Update params if provided
        if request.eps_km:
            clusterer.eps = request.eps_km / 111.0
        if request.min_samples:
            clusterer.min_samples = request.min_samples
        
        # Cluster
        result = clusterer.cluster_complaints(complaints_data)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    print("🚀 MapZy AI Service starting on http://localhost:8000")
    print("📊 Endpoint: POST /api/ai/cluster")
    print("📚 Docs: http://localhost:8000/docs")
    uvicorn.run(app, host="0.0.0.0", port=8000)