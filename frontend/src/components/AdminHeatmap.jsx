import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import "leaflet.heat";


const socket = io("http://localhost:5000", { autoConnect: false });

function HeatLayer({ points }) {
  const map = useMap();
  const heatRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    if (heatRef.current) {
      heatRef.current.remove();
    }

    if (points.length > 0) {
       const canvas = document.createElement('canvas');
       canvas.setAttribute('willReadFrequently', 'true');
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
        "http://localhost:5000/api/complaints",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            limit: 1000,
            ...(filters.severity && { severity: filters.severity }),
            ...(filters.status && { status: filters.status })
          }
        }
      );

      const complaints = response.data;
      
      // Convert complaints to heatmap points
      const points = complaints.map(c => {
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
          event.payload.severity / 5
        ];
        setHeatPoints(prev => [...prev, newPoint]);
        onNew();
      }
    });

    return () => socket.disconnect();
  }, [onNew]);

  return (
    <div className="h-full w-full relative">
      {loading && (
        <div className="absolute inset-0 bg-white/70 z-50 flex items-center justify-center">
          <div className="text-gray-600">Loading heatmap data...</div>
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
        <HeatLayer points={heatPoints} />
      </MapContainer>
      
      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-3 rounded-lg shadow text-sm">
        <div className="font-medium mb-2">Heatmap Legend</div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-500 rounded"></div>
          <span className="text-xs">Low Severity</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
          <span className="text-xs">Medium Severity</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-xs">High Severity</span>
        </div>
      </div>
    </div>
  );
}