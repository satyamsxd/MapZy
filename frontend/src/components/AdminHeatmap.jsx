import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import "leaflet.heat";

const socket = io(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}`, { autoConnect: false });

function HeatLayer({ points }) {
  const map = useMap();
  const heatRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    if (heatRef.current) {
      heatRef.current.remove();
    }

    if (points.length > 0) {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("willReadFrequently", "true");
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
    }
  }, [points, map]);

  return null;
}

export default function AdminHeatmap({ onNew, filters = {} }) {
  const [heatPoints, setHeatPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch real complaint data for heatmap
  const fetchComplaintsForHeatmap = async () => {
    try {
      const token = localStorage.getItem("mapzy_token");
      if (!token) return;

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            limit: 1000,
            ...(filters.severity && { severity: filters.severity }),
            ...(filters.status && { status: filters.status }),
          },
        }
      );

      const complaints = response.data;

      // Convert complaints to heatmap points
      const points = complaints.map((c) => {
        // Use severity to determine intensity (1-5 becomes 0.2-1.0)
        const intensity = c.severity / 5;
        return [c.lat, c.lng, intensity];
      });

      setHeatPoints(points);
    } catch (err) {
      console.error("Failed to fetch heatmap data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaintsForHeatmap();
  }, [filters]);

  // Socket connection for real-time updates
  useEffect(() => {
    socket.connect();

    socket.on("new_complaint", (event) => {
      if (event.type === "NEW_COMPLAINT") {
        // Add new complaint to heatmap
        const newPoint = [
          event.payload.lat,
          event.payload.lng,
          event.payload.severity / 5,
        ];
        setHeatPoints((prev) => [...prev, newPoint]);
        onNew();
      }
    });

    return () => socket.disconnect();
  }, [onNew]);

  return (
    <div className="h-full w-full relative">
      {/* Premium loading overlay */}
      {loading && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/60 to-brand-900/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-6 py-5 shadow-elevated flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 border-[3px] border-brand-200 rounded-full"></div>
              <div className="absolute top-0 left-0 w-10 h-10 border-[3px] border-transparent border-t-brand-600 rounded-full animate-spin"></div>
            </div>
            <p className="text-sm font-semibold text-gray-700">Loading heatmap...</p>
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
        <HeatLayer points={heatPoints} />
      </MapContainer>

      {/* Premium Legend */}
      <div className="absolute bottom-4 left-4 z-[1000]">
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-5 py-4 shadow-elevated border border-white/30">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
            </div>
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">Intensity</span>
          </div>
          <div className="space-y-1.5">
            {[
              { gradient: "from-blue-900 to-blue-700", label: "Low", severity: "1" },
              { gradient: "from-cyan-600 to-emerald-500", label: "Medium", severity: "2-3" },
              { gradient: "from-amber-400 to-orange-500", label: "High", severity: "4" },
              { gradient: "from-red-500 to-red-900", label: "Critical", severity: "5" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <div className={`w-5 h-2.5 rounded-full bg-gradient-to-r ${item.gradient}`} />
                <span className="text-[11px] text-gray-600 font-medium">{item.label}</span>
                <span className="text-[10px] text-gray-400 ml-auto">Sev {item.severity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats pill */}
      <div className="absolute top-4 right-4 z-[1000]">
        <div className="bg-white/90 backdrop-blur-xl rounded-xl px-4 py-2 shadow-lg border border-white/30 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-gray-700">{heatPoints.length} data points</span>
        </div>
      </div>
    </div>
  );
}