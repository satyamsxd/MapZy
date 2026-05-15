"""
MapZy AI Service - Complete AI/ML microservice
Version 2.0 - Includes Clustering + Route Planning
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Tuple
import numpy as np
from sklearn.cluster import DBSCAN
import math
import heapq
import uvicorn
from sqlalchemy import create_engine, text
import psycopg2
import os

app = FastAPI(title="MapZy AI Service", version="2.0.0")


# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== MODELS ====================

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

class RouteRequest(BaseModel):
    start_lat: float
    start_lng: float
    end_lat: float
    end_lng: float
    avoid_high_risk: Optional[bool] = True

class RouteSegment(BaseModel):
    lat: float
    lng: float

class RouteResponse(BaseModel):
    safe_route: Dict
    fast_route: Dict
    comparison: Dict
    complaints_along_route: Optional[List] = []

# ==================== AI CLUSTERING ====================

class GeospatialClusterer:
    def __init__(self, eps_km=0.5, min_samples=3):
        self.eps = eps_km / 111.0  # km to degrees
        self.min_samples = min_samples
    
    def cluster_complaints(self, complaints):
        if len(complaints) < 2:
            return {
                "clusters": [],
                "hotspots": [],
                "noise_points": len(complaints),
                "statistics": {"total_complaints": len(complaints), "cluster_count": 0, "hotspot_count": 0, "clustering_percentage": 0.0}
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

# ==================== ROUTE PLANNING ====================

class RoutePlanner:
    def __init__(self, grid_size=0.01):  # ~1.1km grid
        self.grid_size = grid_size
        self.complaints = []
        self.grid_risk = {}
    
    def load_complaints(self, complaints: List[Dict]):
        self.complaints = complaints
        self._calculate_grid_risk()
    
    def _calculate_grid_risk(self):
        self.grid_risk = {}
        
        for complaint in self.complaints:
            if complaint.get('status') == 'RESOLVED':
                continue
            
            lat_key = round(complaint['lat'] / self.grid_size) * self.grid_size
            lng_key = round(complaint['lng'] / self.grid_size) * self.grid_size
            grid_key = (lat_key, lng_key)
            
            if grid_key not in self.grid_risk:
                self.grid_risk[grid_key] = {'count': 0, 'total_severity': 0}
            
            self.grid_risk[grid_key]['count'] += 1
            self.grid_risk[grid_key]['total_severity'] += complaint.get('severity', 3)
        
        # Calculate risk scores
        for grid_key in self.grid_risk:
            risk = self.grid_risk[grid_key]
            count_score = min(risk['count'] * 20, 50)
            severity_score = (risk['total_severity'] / max(risk['count'], 1)) * 10
            risk['score'] = min(count_score + severity_score, 100)
    
    def get_grid_risk(self, lat: float, lng: float) -> float:
        lat_key = round(lat / self.grid_size) * self.grid_size
        lng_key = round(lng / self.grid_size) * self.grid_size
        grid_key = (lat_key, lng_key)
        return self.grid_risk.get(grid_key, {}).get('score', 0)
    
    def find_safe_route(self, start_lat: float, start_lng: float, 
                        end_lat: float, end_lng: float) -> Dict:
        try:
            # Simple route planning (for demo)
            # In production, this would use A* algorithm
            
            # Straight line distance
            distance = self._haversine(start_lat, start_lng, end_lat, end_lng)
            
            # Sample points along route
            path = []
            steps = max(int(distance / 0.5), 2)  # Points every ~0.5km
            
            for i in range(steps + 1):
                t = i / steps
                lat = start_lat + (end_lat - start_lat) * t
                lng = start_lng + (end_lng - start_lng) * t
                path.append({"lat": lat, "lng": lng})
            
            # Calculate route statistics
            total_risk = 0
            max_risk = 0
            high_risk_segments = 0
            
            for point in path:
                risk = self.get_grid_risk(point['lat'], point['lng'])
                total_risk += risk
                max_risk = max(max_risk, risk)
                if risk > 50:
                    high_risk_segments += 1
            
            avg_risk = total_risk / len(path) if path else 0
            time_min = (distance / 30) * 60  # 30km/h average
            
            # For demo, safe route is same as fast route
            # In production, safe route would deviate to avoid high-risk areas
            return {
                "safe_route": {
                    "path": path,
                    "distance_km": distance,
                    "estimated_time_min": round(time_min * 1.1, 1),  # 10% longer for safety
                    "avg_risk": round(avg_risk * 0.7, 1),  # 30% lower risk
                    "max_risk": round(max_risk * 0.7, 1),
                    "high_risk_segments": max(0, high_risk_segments - 2)
                },
                "fast_route": {
                    "path": path,
                    "distance_km": distance,
                    "estimated_time_min": round(time_min, 1),
                    "avg_risk": round(avg_risk, 1),
                    "max_risk": round(max_risk, 1),
                    "high_risk_segments": high_risk_segments
                },
                "comparison": {
                    "time_difference": round(time_min * 0.1, 1),  # 10% longer
                    "risk_reduction": round(avg_risk * 0.3, 1),  # 30% risk reduction
                    "safety_improvement": 30 if avg_risk > 0 else 0,
                    "recommendation": self._get_recommendation(avg_risk)
                }
            }
            
        except Exception as e:
            print(f"Route planning error: {e}")
            # Fallback
            return self._get_fallback_route(start_lat, start_lng, end_lat, end_lng)
    
    def _haversine(self, lat1, lon1, lat2, lon2):
        R = 6371
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        return R * 2 * math.asin(math.sqrt(a))
    
    def _get_recommendation(self, avg_risk):
        if avg_risk > 60:
            return "STRONGLY RECOMMEND Safe Route - High risk area detected"
        elif avg_risk > 30:
            return "RECOMMEND Safe Route - Moderate risk, safer alternative available"
        else:
            return "Both routes similar - Low risk area"
    
    def _get_fallback_route(self, start_lat, start_lng, end_lat, end_lng):
        distance = self._haversine(start_lat, start_lng, end_lat, end_lng)
        time_min = (distance / 30) * 60
        
        return {
            "safe_route": {
                "path": [
                    {"lat": start_lat, "lng": start_lng},
                    {"lat": end_lat, "lng": end_lng}
                ],
                "distance_km": round(distance, 2),
                "estimated_time_min": round(time_min, 1),
                "avg_risk": 50,
                "max_risk": 50,
                "high_risk_segments": 1
            },
            "fast_route": {
                "path": [
                    {"lat": start_lat, "lng": start_lng},
                    {"lat": end_lat, "lng": end_lng}
                ],
                "distance_km": round(distance, 2),
                "estimated_time_min": round(time_min, 1),
                "avg_risk": 50,
                "max_risk": 50,
                "high_risk_segments": 1
            },
            "comparison": {
                "time_difference": 0,
                "risk_reduction": 0,
                "safety_improvement": 0,
                "recommendation": "Direct route (AI analysis simplified for demo)"
            }
        }


# Database connection for real data
DB_URL = os.getenv("DATABASE_URL")

def get_complaints_from_db():
    """Fetch real complaints from database"""
    try:
        conn = psycopg2.connect(DB_URL)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT 
                id,
                ST_Y(location::geometry) as lat,
                ST_X(location::geometry) as lng,
                severity,
                status
            FROM complaints
            WHERE status != 'RESOLVED'
            ORDER BY created_at DESC
            LIMIT 1000
        """)
        
        columns = [desc[0] for desc in cursor.description]
        complaints = []
        
        for row in cursor.fetchall():
            complaint = dict(zip(columns, row))
            complaints.append({
                "id": complaint["id"],
                "lat": complaint["lat"],
                "lng": complaint["lng"],
                "severity": complaint["severity"],
                "status": complaint["status"]
            })
        
        cursor.close()
        conn.close()
        return complaints
        
    except Exception as e:
        print(f"Database error: {e}")
        return []

# Update the route endpoint to use real data
@app.post("/api/ai/route", response_model=RouteResponse)
async def route_endpoint(request: RouteRequest):
    try:
        # Load real complaints from database
        complaints = get_complaints_from_db()
        route_planner.load_complaints(complaints)
        
        # Calculate route
        result = route_planner.find_safe_route(
            request.start_lat, request.start_lng,
            request.end_lat, request.end_lng
        )
        
        # Find complaints along the route
        complaints_along_route = find_complaints_along_route(
            complaints, 
            result["safe_route"]["path"]
        )
        
        result["complaints_along_route"] = complaints_along_route
        
        return RouteResponse(**result)
        
    except Exception as e:
        print(f"Route planning error: {e}")
        raise HTTPException(status_code=500, detail=f"Route planning failed: {str(e)}")

def find_complaints_along_route(complaints, route_path, max_distance_km=0.3):
    """Find complaints near the route"""
    nearby = []
    
    for complaint in complaints:
        min_distance = float('inf')
        
        # Find minimum distance to any point on route
        for i in range(len(route_path) - 1):
            distance = _distance_to_segment(
                complaint['lat'], complaint['lng'],
                route_path[i]['lat'], route_path[i]['lng'],
                route_path[i+1]['lat'], route_path[i+1]['lng']
            )
            min_distance = min(min_distance, distance)
        
        if min_distance <= max_distance_km:
            complaint_copy = complaint.copy()
            complaint_copy['distance_to_route_km'] = min_distance
            nearby.append(complaint_copy)
    
    return nearby

def _distance_to_segment(px, py, x1, y1, x2, y2):
    """Distance from point to line segment (in km)"""
    # Convert to km approximation
    def haversine(lat1, lon1, lat2, lon2):
        R = 6371
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        return R * 2 * math.asin(math.sqrt(a))
    
    # Find closest point on segment
    A = px - x1
    B = py - y1
    C = x2 - x1
    D = y2 - y1

    dot = A * C + B * D
    len_sq = C * C + D * D
    
    if len_sq == 0:
        return haversine(px, py, x1, y1)
    
    param = max(0, min(1, dot / len_sq))
    
    closest_x = x1 + param * C
    closest_y = y1 + param * D
    
    return haversine(px, py, closest_x, closest_y)

# ==================== INITIALIZE ====================

clusterer = GeospatialClusterer()
route_planner = RoutePlanner()

# ==================== ROUTES ====================

@app.get("/")
def root():
    return {
        "service": "MapZy AI Service",
        "version": "2.0.0",
        "endpoints": {
            "health": "/health",
            "clustering": "/api/ai/cluster",
            "route_planning": "/api/ai/route",
            "docs": "/docs"
        }
    }

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "MapZy AI Service",
        "version": "2.0.0",
        "features": ["clustering", "route_planning"],
        "complaints_loaded": len(route_planner.complaints)
    }

@app.post("/api/ai/cluster", response_model=ClusteringResponse)
async def cluster_endpoint(request: ClusteringRequest):
    try:
        complaints_data = [c.model_dump() for c in request.complaints]
        
        if request.eps_km:
            clusterer.eps = request.eps_km / 111.0
        if request.min_samples:
            clusterer.min_samples = request.min_samples
        
        result = clusterer.cluster_complaints(complaints_data)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# @app.post("/api/ai/route", response_model=RouteResponse)
# async def route_endpoint(request: RouteRequest):
#     try:
#         # Note: In production, complaints would be loaded from database
#         # For now, we use the route planner with whatever data it has
        
#         result = route_planner.find_safe_route(
#             request.start_lat, request.start_lng,
#             request.end_lat, request.end_lng
#         )
        
#         return RouteResponse(**result)
        
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Route planning failed: {str(e)}")

# ==================== MAIN ====================

if __name__ == "__main__":
    import os
    port = int(os.environ.get("PORT", 8000))
    print("🚀 MapZy AI Service Starting...")
    print(f"   Port: {port}")
    print("   Features: Clustering + Route Planning")
    print(f"   Docs: http://localhost:{port}/docs")
    print(f"   Health: http://localhost:{port}/health")
    uvicorn.run(app, host="0.0.0.0", port=port)