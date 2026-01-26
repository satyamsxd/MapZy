import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useState, useEffect } from "react";
import axios from "axios";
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
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    resolved: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch statistics for the logged-in citizen
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("mapzy_token");
      if (!token) {
        throw new Error("Not authenticated");
      }

      // Fetch user's complaints to calculate stats
      const response = await axios.get(
        "http://localhost:5000/api/complaints",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            limit: 1000 // Get all complaints for stats calculation
          }
        }
      );

      const complaints = response.data;
      
      // Calculate statistics
      const total = complaints.length;
      const pending = complaints.filter(c => c.status === 'PENDING').length;
      const resolved = complaints.filter(c => c.status === 'RESOLVED').length;
      
      setStats({ total, pending, resolved });
      
    } catch (err) {
      console.error("Failed to fetch stats:", err);
      setError("Failed to load statistics. Please try again.");
      // Set default values in case of error
      setStats({ total: 0, pending: 0, resolved: 0 });
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats on component mount
  useEffect(() => {
    fetchStats();
  }, []);

  // Refresh stats when a new complaint is submitted
  const handleComplaintSubmitted = () => {
    fetchStats(); // Refresh stats
    setPoint(null); // Close modal
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">

      {/* TOP BAR */}
      <header className="h-14 bg-white border-b flex items-center justify-between px-6 shadow-sm">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-blue-600">MapZy</h1>
          <div className="h-6 w-px bg-gray-300"></div>
          <div className="text-sm text-gray-600">Citizen Portal</div>
        </div>
        
        <div className="flex items-center gap-4">
          {loading ? (
            <div className="text-sm text-gray-500 flex items-center">
              <svg className="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Loading...
            </div>
          ) : error ? (
            <div className="text-sm text-red-600">{error}</div>
          ) : null}
          
          <button
            onClick={() => {
              // Logout functionality
              localStorage.removeItem("mapzy_token");
              localStorage.removeItem("mapzy_user");
              window.location.href = "/auth";
            }}
            className="text-sm text-gray-600 hover:text-gray-800 px-3 py-1 rounded hover:bg-gray-100"
          >
            Logout
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 space-y-6">

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard 
            title="Total Issues" 
            value={loading ? "..." : stats.total.toString()} 
            color="blue" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
              </svg>
            }
          />
          <StatCard 
            title="Pending" 
            value={loading ? "..." : stats.pending.toString()} 
            color="yellow" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            }
          />
          <StatCard 
            title="Resolved" 
            value={loading ? "..." : stats.resolved.toString()} 
            color="green" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            }
          />
        </div>

        {/* MAP + SIDE PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* MAP */}
          <div className="lg:col-span-2 h-[420px] rounded-2xl overflow-hidden shadow-lg bg-white">
            <MapContainer
              center={[28.61, 77.20]}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ClickHandler onSelect={setPoint} />
              
              {/* TODO: Add markers for user's complaints */}
            </MapContainer>
            
            <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow text-xs">
              <span className="font-medium">Tip:</span> Click anywhere on map to report an issue
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="bg-white rounded-2xl shadow-lg p-5 space-y-4">
            <h2 className="font-semibold text-lg text-gray-800">Report an Issue</h2>
            <p className="text-sm text-gray-600">
              Click anywhere on the map to report:
            </p>
            <ul className="text-sm text-gray-600 space-y-1">
              <li className="flex items-center">
                <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                Potholes & Road Damage
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                Garbage Overflow
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                Water Logging & Leakage
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                Street Light Issues
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                Other Civic Issues
              </li>
            </ul>
            
            <div className="pt-4 border-t">
              <div className="text-xs text-gray-500 space-y-2">
                <div className="flex items-start">
                  <div className="text-blue-500 mr-2">🔹</div>
                  <span>Severity helps authorities prioritize faster</span>
                </div>
                <div className="flex items-start">
                  <div className="text-blue-500 mr-2">🔹</div>
                  <span>Image upload improves resolution speed by 60%</span>
                </div>
                <div className="flex items-start">
                  <div className="text-blue-500 mr-2">🔹</div>
                  <span>Average resolution time: 3-7 days</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MY COMPLAINTS SECTION (Optional - could be added later) */}
        {stats.total > 0 && !loading && (
          <div className="bg-white rounded-2xl shadow-lg p-5">
            <h2 className="font-semibold text-lg mb-4">My Recent Reports</h2>
            <div className="text-sm text-gray-500 text-center py-8">
              {/* TODO: Add complaint list component here */}
              <p>Complaint history feature coming soon...</p>
              <button 
                onClick={fetchStats}
                className="mt-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Refresh Data
              </button>
            </div>
          </div>
        )}
      </main>

      {/* FLOATING ACTION BUTTON */}
      <button
        onClick={() => {
          // Use Delhi coordinates as fallback
          setPoint({ lat: 28.61, lng: 77.20 });
        }}
        className="fixed bottom-6 right-6 bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-blue-700 transition flex items-center gap-2 z-50"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
        </svg>
        Report Issue
      </button>

      {/* COMPLAINT MODAL */}
      {point && (
        <ComplaintModal
          lat={point.lat}
          lng={point.lng}
          onClose={handleComplaintSubmitted}
        />
      )}
    </div>
  );
}