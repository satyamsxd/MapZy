import { MapContainer, TileLayer, useMap, Circle } from "react-leaflet";
import { useEffect, useState, useRef } from "react";
import axios from "axios";
import "leaflet.heat";

function HeatLayer({ complaints }) {
  const map = useMap();
  const heatRef = useRef(null);

  useEffect(() => {
    if (!map || complaints.length === 0) return;

    if (heatRef.current) {
      heatRef.current.remove();
    }

    // Create heat points with severity-based intensity
    const points = complaints.map(c => [
      c.lat,
      c.lng,
      c.severity / 5  // Normalize severity to 0-1
    ]);

    heatRef.current = window.L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: {
        0.1: 'blue',
        0.3: 'cyan',
        0.5: 'lime',
        0.7: 'yellow',
        1.0: 'red'
      }
    }).addTo(map);

  }, [complaints, map]);

  return null;
}

function ClusterLayer({ clusters }) {
  const map = useMap();
  const circlesRef = useRef([]);

  useEffect(() => {
    if (!map || !clusters) return;

    // Remove old circles
    circlesRef.current.forEach(circle => circle.remove());
    circlesRef.current = [];

    // Add new circles for clusters
    clusters.forEach(cluster => {
      const color = cluster.priority_level >= 60 ? '#ff4444' : 
                    cluster.priority_level >= 40 ? '#ffaa00' : '#44ff44';
      
      const circle = new window.L.Circle(
        [cluster.center.lat, cluster.center.lng],
        {
          radius: cluster.radius_km * 1000,
          color: color,
          fillColor: color,
          fillOpacity: 0.2,
          weight: 2,
          opacity: 0.7,
          dashArray: cluster.is_hotspot ? '5,5' : null
        }
      ).addTo(map);

      // Add popup
      circle.bindPopup(`
        <div style="padding: 8px; min-width: 200px;">
          <h4 style="margin: 0 0 8px 0; font-weight: bold;">
            ${cluster.is_hotspot ? '🔥 Hotspot' : '📊 Cluster'} #${cluster.cluster_id}
          </h4>
          <p style="margin: 4px 0; font-size: 12px;">
            <b>Complaints:</b> ${cluster.total_complaints}<br>
            <b>Avg Severity:</b> ${cluster.avg_severity.toFixed(1)}/5<br>
            <b>Priority:</b> ${cluster.priority_level.toFixed(0)}/100<br>
            <b>Radius:</b> ${cluster.radius_km.toFixed(1)} km
          </p>
        </div>
      `);

      circlesRef.current.push(circle);
    });

    // Cleanup
    return () => {
      circlesRef.current.forEach(circle => circle.remove());
    };
  }, [clusters, map]);

  return null;
}

export default function ClusterHeatmap() {
  const [complaints, setComplaints] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mapzy_token");
      
      // Fetch complaints
      const complaintsRes = await axios.get(
        "http://localhost:5001/api/complaints",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComplaints(complaintsRes.data);

      // Fetch AI clusters
      const complaintData = complaintsRes.data.map(c => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        severity: c.severity
      }));

      try {
        const aiRes = await axios.post(
          "http://localhost:8000/api/ai/cluster",
          { complaints: complaintData }
        );
        setClusters(aiRes.data.clusters || []);
      } catch (aiError) {
        console.log("AI service unavailable, using heatmap only");
      }

    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full relative">
      {loading && (
        <div className="absolute inset-0 bg-white/80 z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-600 mt-2">Loading AI analysis...</p>
          </div>
        </div>
      )}

      <MapContainer
        center={[28.61, 77.20]}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Regular heatmap */}
        <HeatLayer complaints={complaints} />
        
        {/* AI clusters overlay */}
        <ClusterLayer clusters={clusters} />
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-3 rounded-lg shadow text-sm">
        <div className="font-medium mb-2">Map Legend</div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded opacity-70"></div>
            <span className="text-xs">High Priority Hotspot</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded opacity-70"></div>
            <span className="text-xs">Medium Priority Cluster</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded opacity-70"></div>
            <span className="text-xs">Complaint Heatmap</span>
          </div>
        </div>
      </div>
    </div>
  );
}