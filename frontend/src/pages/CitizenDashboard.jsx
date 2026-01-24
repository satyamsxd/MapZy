import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useState } from "react";
import ComplaintModal from "../components/ComplaintModal";
import StatCard from "../components/StatCard";

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng);
    },
  });
  return null;
}

export default function CitizenDashboard() {
  const [point, setPoint] = useState(null);

  return (
    <div className="min-h-screen flex flex-col">

      {/* TOP BAR */}
      <header className="h-14 bg-white border-b flex items-center justify-between px-6">
        <h1 className="text-xl font-bold text-blue-600">MapZy</h1>
        <div className="text-sm text-gray-600">Citizen Portal</div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 space-y-6">

        {/* STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total Issues" value="12" color="blue" />
          <StatCard title="Pending" value="8" color="yellow" />
          <StatCard title="Resolved" value="4" color="green" />
        </div>

        {/* MAP + SIDE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* MAP */}
          <div className="lg:col-span-2 h-[420px] rounded-2xl overflow-hidden shadow bg-white">
            <MapContainer
              center={[28.61, 77.20]}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <ClickHandler onSelect={setPoint} />
            </MapContainer>
          </div>

          {/* SIDE PANEL */}
          <div className="bg-white rounded-2xl shadow p-5 space-y-4">
            <h2 className="font-semibold text-lg">Report an Issue</h2>
            <p className="text-sm text-gray-600">
              Click anywhere on the map to report potholes, garbage,
              waterlogging, street light issues, etc.
            </p>

            <div className="text-xs text-gray-500">
              🔹 Severity helps authorities prioritize faster  
              🔹 Image improves resolution speed
            </div>
          </div>
        </div>
      </main>

      {/* FLOATING ACTION */}
      <button
        onClick={() =>
          setPoint({ lat: 28.61, lng: 77.20 }) /* temp fallback */
        }
        className="fixed bottom-6 right-6 bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-blue-700 transition"
      >
        + Report Issue
      </button>

      {/* MODAL */}
      {point && (
        <ComplaintModal
          lat={point.lat}
          lng={point.lng}
          onClose={() => setPoint(null)}
        />
      )}
    </div>
  );
}
