import numpy as np
from sklearn.cluster import DBSCAN
from typing import List, Dict, Any
import math

class GeospatialClusterer:
    """
    AI-powered geospatial clustering for urban complaints
    Identifies hotspots automatically using DBSCAN algorithm
    """
    
    def __init__(self, eps_km=0.5, min_samples=3):
        """
        Initialize clusterer
        
        Args:
            eps_km: Maximum distance (in km) between points to be considered neighbors
            min_samples: Minimum number of points to form a cluster
        """
        # Convert km to degrees (approximate: 1° ≈ 111 km at equator)
        self.eps = eps_km / 111.0
        self.min_samples = min_samples
        
    def cluster_complaints(self, complaints: List[Dict]) -> Dict[str, Any]:
        """
        Cluster complaints by location and severity
        
        Args:
            complaints: List of complaint dictionaries with lat, lng, severity
            
        Returns:
            Dictionary with clusters and analysis
        """
        if len(complaints) < 2:
            return {
                "clusters": [],
                "hotspots": [],
                "noise_points": len(complaints),
                "statistics": {
                    "total_complaints": len(complaints),
                    "cluster_count": 0,
                    "hotspot_count": 0,
                    "noise_count": len(complaints),
                    "clustering_percentage": 0.0
                }
            }
        
        # Extract coordinates and severity
        coordinates = []
        severities = []
        complaint_ids = []
        
        for comp in complaints:
            if 'lat' in comp and 'lng' in comp:
                coordinates.append([comp['lng'], comp['lat']])  # Note: sklearn expects (x, y) = (lng, lat)
                severities.append(comp.get('severity', 3))
                complaint_ids.append(comp.get('id'))
        
        if len(coordinates) == 0:
            return {
                "clusters": [], 
                "hotspots": [], 
                "noise_points": len(complaints),
                "statistics": {
                    "total_complaints": len(complaints),
                    "cluster_count": 0,
                    "hotspot_count": 0,
                    "noise_count": len(complaints),
                    "clustering_percentage": 0.0
                }
            }
        
        # Convert to numpy array
        X = np.array(coordinates)
        
        # Perform DBSCAN clustering
        dbscan = DBSCAN(
            eps=self.eps, 
            min_samples=self.min_samples, 
            metric='euclidean'
        )
        
        labels = dbscan.fit_predict(X)
        
        # Organize complaints by cluster
        clusters = {}
        for i, label in enumerate(labels):
            if label not in clusters:
                clusters[label] = []
            
            clusters[label].append({
                "complaint_id": complaint_ids[i],
                "lat": coordinates[i][1],
                "lng": coordinates[i][0],
                "severity": severities[i],
                "original_index": i
            })
        
        # Calculate cluster statistics and identify hotspots
        result_clusters = []
        hotspots = []
        
        for label, points in clusters.items():
            if label == -1:  # Noise points (not in any cluster)
                continue
                
            # Calculate cluster center
            lats = [p['lat'] for p in points]
            lngs = [p['lng'] for p in points]
            severities = [p['severity'] for p in points]
            
            center_lat = sum(lats) / len(lats)
            center_lng = sum(lngs) / len(lngs)
            
            # Calculate cluster metrics
            avg_severity = sum(severities) / len(severities)
            total_complaints = len(points)
            
            # Calculate cluster radius (max distance from center)
            max_distance = 0
            for point in points:
                distance = self._haversine_distance(
                    center_lat, center_lng, point['lat'], point['lng']
                )
                max_distance = max(max_distance, distance)
            
            # Determine if this is a hotspot
            is_hotspot = (
                total_complaints >= 5 or 
                (total_complaints >= 3 and avg_severity >= 4)
            )
            
            cluster_data = {
                "cluster_id": label,
                "center": {"lat": center_lat, "lng": center_lng},
                "radius_km": max_distance,
                "total_complaints": total_complaints,
                "avg_severity": round(avg_severity, 2),
                "complaint_ids": [p['complaint_id'] for p in points],
                "is_hotspot": is_hotspot,
                "priority_level": self._calculate_priority(total_complaints, avg_severity)
            }
            
            result_clusters.append(cluster_data)
            
            if is_hotspot:
                hotspots.append(cluster_data)
        
        # Sort clusters by priority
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
                "noise_count": len(clusters.get(-1, [])),
                "clustering_percentage": round((len(complaints) - len(clusters.get(-1, []))) / len(complaints) * 100, 1)
            }
        }
    
    def _haversine_distance(self, lat1, lon1, lat2, lon2):
        """
        Calculate great-circle distance between two points
        Returns distance in kilometers
        """
        R = 6371  # Earth's radius in km
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = (math.sin(delta_lat/2) ** 2 + 
             math.cos(lat1_rad) * math.cos(lat2_rad) * 
             math.sin(delta_lon/2) ** 2)
        
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        
        return R * c
    
    def _calculate_priority(self, count, avg_severity):
        """
        Calculate priority score for a cluster (0-100)
        Higher score = higher priority
        """
        count_score = min(count * 10, 50)  # Max 50 points for count
        severity_score = avg_severity * 10  # Max 50 points for severity
        
        return min(count_score + severity_score, 100)