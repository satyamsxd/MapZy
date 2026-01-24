import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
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

    heatRef.current = window.L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
    }).addTo(map);
  }, [points, map]);

  return null;
}

export default function AdminHeatmap({ onNew }) {
  const heatPoints = useRef([]);

  useEffect(() => {
    socket.connect();

    socket.on("new_complaint", (c) => {
      // severity controls intensity
      heatPoints.current.push([
        c.lat,
        c.lng,
        c.severity / 5,
      ]);

      onNew();
    });

    return () => socket.disconnect();
  }, []);

  return (
    <div className="h-full w-full relative z-0">
    <MapContainer
      center={[28.61, 77.20]}
      zoom={12}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <HeatLayer points={heatPoints.current} />
    </MapContainer></div>
  );
}
