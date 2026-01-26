from pydantic import BaseModel
from typing import List, Optional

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

class ClusterPoint(BaseModel):
    complaint_id: int
    lat: float
    lng: float
    severity: int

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