import { MapContainer, TileLayer, useMap } from "react-leaflet";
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
    const points = complaints.map((c) => [
      c.lat,
      c.lng,
      c.severity / 5, // Normalize severity to 0-1
    ]);

    heatRef.current = window.L.heatLayer(points, {
      radius: 30,
      blur: 20,
      maxZoom: 17,
      minOpacity: 0.35,
      max: 1.0,
      gradient: {
        0.0: "#0b0e63",
        0.15: "#1a237e",
        0.3: "#0d47a1",
        0.45: "#00838f",
        0.55: "#00c853",
        0.65: "#ffd600",
        0.8: "#ff6d00",
        0.9: "#e53935",
        1.0: "#b71c1c",
      },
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
    circlesRef.current.forEach((circle) => circle.remove());
    circlesRef.current = [];

    // Add new circles for clusters
    clusters.forEach((cluster) => {
      const color =
        cluster.priority_level >= 60
          ? "#ef4444"
          : cluster.priority_level >= 40
          ? "#f59e0b"
          : "#10b981";

      const circle = new window.L.Circle(
        [cluster.center.lat, cluster.center.lng],
        {
          radius: cluster.radius_km * 1000,
          color: color,
          fillColor: color,
          fillOpacity: 0.15,
          weight: 2,
          opacity: 0.8,
          dashArray: cluster.is_hotspot ? "8,6" : null,
        }
      ).addTo(map);

      // Styled popup
      circle.bindPopup(`
        <div style="padding:10px;min-width:220px;font-family:Inter,system-ui,sans-serif">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <div style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,${color}33,${color}66);display:flex;align-items:center;justify-content:center;font-size:16px">
              ${cluster.is_hotspot ? "🔥" : "📊"}
            </div>
            <div>
              <div style="font-weight:700;font-size:13px;color:#1e293b">
                ${cluster.is_hotspot ? "Hotspot" : "Cluster"} #${cluster.cluster_id}
              </div>
              <div style="font-size:11px;color:#64748b">Priority: ${cluster.priority_level.toFixed(0)}/100</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div style="background:#f8fafc;padding:8px;border-radius:8px;text-align:center">
              <div style="font-size:18px;font-weight:800;color:${color}">${cluster.total_complaints}</div>
              <div style="font-size:10px;color:#94a3b8;margin-top:2px">Complaints</div>
            </div>
            <div style="background:#f8fafc;padding:8px;border-radius:8px;text-align:center">
              <div style="font-size:18px;font-weight:800;color:${color}">${cluster.avg_severity.toFixed(1)}</div>
              <div style="font-size:10px;color:#94a3b8;margin-top:2px">Avg Severity</div>
            </div>
          </div>
          <div style="margin-top:8px;font-size:10px;color:#94a3b8;text-align:center">
            Radius: ${cluster.radius_km.toFixed(1)} km
          </div>
        </div>
      `);

      circlesRef.current.push(circle);
    });

    // Cleanup
    return () => {
      circlesRef.current.forEach((circle) => circle.remove());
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
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComplaints(complaintsRes.data);

      // Fetch AI clusters
      const complaintData = complaintsRes.data.map((c) => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        severity: c.severity,
      }));

      try {
        const aiRes = await axios.post(
          `${import.meta.env.VITE_AI_URL || "http://localhost:8000"}/api/ai/cluster`,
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
      {/* Premium loading */}
      {loading && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/60 to-violet-900/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-6 py-5 shadow-elevated flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 border-[3px] border-violet-200 rounded-full"></div>
              <div className="absolute top-0 left-0 w-10 h-10 border-[3px] border-transparent border-t-violet-600 rounded-full animate-spin"></div>
            </div>
            <p className="text-sm font-semibold text-gray-700">Analyzing with AI...</p>
          </div>
        </div>
      )}

      <MapContainer
        center={[28.61, 77.2]}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
        zoomControl={false}
      >
        {/* OpenStreetMap tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Regular heatmap */}
        <HeatLayer complaints={complaints} />

        {/* AI clusters overlay */}
        <ClusterLayer clusters={clusters} />
      </MapContainer>

      {/* Premium Legend */}
      <div className="absolute bottom-4 left-4 z-[1000]">
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-5 py-4 shadow-elevated border border-white/30">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm">🧠</span>
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">AI Layers</span>
          </div>
          <div className="space-y-2">
            {[
              { color: "bg-red-500", border: "border-red-300", label: "High Priority Hotspot", dash: true },
              { color: "bg-amber-500", border: "border-amber-300", label: "Medium Priority Cluster", dash: false },
              { color: "bg-emerald-500", border: "border-emerald-300", label: "Low Priority Cluster", dash: false },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <div className={`w-5 h-5 rounded-lg ${item.color} opacity-30 border-2 ${item.border} ${item.dash ? "border-dashed" : ""}`} />
                <span className="text-[11px] text-gray-600 font-medium">{item.label}</span>
              </div>
            ))}
            <div className="pt-1.5 mt-1.5 border-t border-gray-200">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-2.5 rounded-full bg-gradient-to-r from-blue-900 via-emerald-500 via-amber-400 to-red-600" />
                <span className="text-[11px] text-gray-600 font-medium">Complaint Density</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats pill */}
      <div className="absolute top-4 right-4 z-[1000] flex gap-2">
        <div className="bg-white/90 backdrop-blur-xl rounded-xl px-3.5 py-2 shadow-lg border border-white/30 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-semibold text-gray-700">{complaints.length} pts</span>
        </div>
        {clusters.length > 0 && (
          <div className="bg-white/90 backdrop-blur-xl rounded-xl px-3.5 py-2 shadow-lg border border-white/30 flex items-center gap-2">
            <span className="text-[11px]">🧠</span>
            <span className="text-[11px] font-semibold text-gray-700">{clusters.length} clusters</span>
          </div>
        )}
      </div>
    </div>
  );
}