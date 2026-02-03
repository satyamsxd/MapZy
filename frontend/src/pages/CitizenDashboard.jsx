// import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
// import { useState, useEffect } from "react";
// import axios from "axios";
// import ComplaintModal from "../components/ComplaintModal";
// import StatCard from "../components/StatCard";
// import OsrmRoutePlanner from "../ai_components/OsrmRoutePlanner";

// // import RoutePlanner from "../ai_components/RoutePlanner"; // Import the new component
// // Change from:
// // import RoutePlanner from "../components/RoutePlanner";

// // To:


// // Then in the JSX, replace:

// function ClickHandler({ onSelect }) {
//   useMapEvents({
//     click(e) {
//       onSelect(e.latlng);
//     },
//   });
//   return null;
// }

// export default function CitizenDashboard() {
//   const [point, setPoint] = useState(null);
//   const [stats, setStats] = useState({
//     total: 0,
//     pending: 0,
//     resolved: 0
//   });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [activeTab, setActiveTab] = useState("report"); // "report" or "plan"

//   // Fetch statistics for the logged-in citizen
//   const fetchStats = async () => {
//     try {
//       setLoading(true);
//       setError("");
      
//       const token = localStorage.getItem("mapzy_token");
//       if (!token) {
//         throw new Error("Not authenticated");
//       }

//       // Fetch user's complaints to calculate stats
//       const response = await axios.get(
//         "http://localhost:5001/api/complaints",
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//           params: {
//             limit: 1000 // Get all complaints for stats calculation
//           }
//         }
//       );

//       const complaints = response.data;
      
//       // Calculate statistics
//       const total = complaints.length;
//       const pending = complaints.filter(c => c.status === 'PENDING').length;
//       const resolved = complaints.filter(c => c.status === 'RESOLVED').length;
      
//       setStats({ total, pending, resolved });
      
//     } catch (err) {
//       console.error("Failed to fetch stats:", err);
//       setError("Failed to load statistics. Please try again.");
//       // Set default values in case of error
//       setStats({ total: 0, pending: 0, resolved: 0 });
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fetch stats on component mount
//   useEffect(() => {
//     fetchStats();
//   }, []);

//   // Refresh stats when a new complaint is submitted
//   const handleComplaintSubmitted = () => {
//     fetchStats(); // Refresh stats
//     setPoint(null); // Close modal
//   };

//   return (
//     <div className="min-h-screen flex flex-col bg-gray-50">

//       {/* TOP BAR */}
//       <header className="h-14 bg-white border-b flex items-center justify-between px-6 shadow-sm">
//         <div className="flex items-center gap-3">
//           <h1 className="text-xl font-bold text-blue-600">MapZy Citizen Portal</h1>
//           <div className="h-6 w-px bg-gray-300"></div>
//           <div className="text-sm text-gray-600">
//             {activeTab === "report" ? "Report Issues" : "Plan Safe Routes"}
//           </div>
//         </div>
        
//         <div className="flex items-center gap-4">
//           {loading ? (
//             <div className="text-sm text-gray-500 flex items-center">
//               <svg className="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
//                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
//               </svg>
//               Loading...
//             </div>
//           ) : error ? (
//             <div className="text-sm text-red-600">{error}</div>
//           ) : null}
          
//           <button
//             onClick={() => {
//               localStorage.removeItem("mapzy_token");
//               localStorage.removeItem("mapzy_user");
//               window.location.href = "/auth";
//             }}
//             className="text-sm text-gray-600 hover:text-gray-800 px-3 py-1 rounded hover:bg-gray-100"
//           >
//             Logout
//           </button>
//         </div>
//       </header>

//       {/* TAB NAVIGATION */}
//       <div className="bg-white border-b px-8 py-6 shadow-sm">
//         <div className="flex gap-1 bg-gray-100 p-1 rounded-lg max-w-md">
//           <button
//             onClick={() => setActiveTab("report")}
//             className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
//               activeTab === "report" 
//                 ? "bg-blue-600 text-white shadow" 
//                 : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
//             }`}
//           >
//             <div className="flex items-center justify-center gap-2">
//               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//               </svg>
//               Report Issues
//             </div>
//           </button>
//           <button
//             onClick={() => setActiveTab("plan")}
//             className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
//               activeTab === "plan" 
//                 ? "bg-green-600 text-white shadow" 
//                 : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
//             }`}
//           >
//             <div className="flex items-center justify-center gap-2">
//               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
//               </svg>
//               Plan Safe Route
//             </div>
//           </button>
          

// {/* ROUTE PLANNER TAB */}
// {activeTab === "plan" && (
//   <div className="space-y-100">
//     {/* Header */}
//     <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-2xl p-6">
//       <div className="flex items-start">
//         <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
//           <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
//           </svg>
//         </div>
//         <div>
//           <h2 className="text-xl font-semibold text-gray-800 mb-2">
//             🧭 AI-Powered Safe Route Planning
//           </h2>
//           <p className="text-gray-600">
//             Find the safest route that avoids potholes, garbage, water logging, and other urban issues.
//             Our AI analyzes real-time complaint data to keep your journey smooth and safe.
//           </p>
//         </div>
//       </div>
//     </div>

//     {/* Route Planner Component */}
//     <div className="h-[600px]">
//       <OsrmRoutePlanner />
//     </div>
//   </div>
// )}
//         </div>
//       </div>

//       {/* MAIN CONTENT */}
//       <main className="flex-1 p-6">
        
//         {/* REPORT ISSUES TAB */}
//         {activeTab === "report" ? (
//           <div className="space-y-6">
//             {/* STATS CARDS */}
//             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//               <StatCard 
//                 title="Total Issues" 
//                 value={loading ? "..." : stats.total.toString()} 
//                 color="blue" 
//                 loading={loading}
//                 icon={
//                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
//                   </svg>
//                 }
//               />
//               <StatCard 
//                 title="Pending" 
//                 value={loading ? "..." : stats.pending.toString()} 
//                 color="yellow" 
//                 loading={loading}
//                 icon={
//                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//                   </svg>
//                 }
//               />
//               <StatCard 
//                 title="Resolved" 
//                 value={loading ? "..." : stats.resolved.toString()} 
//                 color="green" 
//                 loading={loading}
//                 icon={
//                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//                   </svg>
//                 }
//               />
//             </div>

//             {/* MAP + SIDE PANEL */}
//             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

//               {/* MAP */}
//               <div className="lg:col-span-2 h-[420px] rounded-2xl overflow-hidden shadow-lg bg-white">
//                 <MapContainer
//                   center={[28.61, 77.20]}
//                   zoom={13}
//                   style={{ height: "100%", width: "100%" }}
//                   scrollWheelZoom={true}
//                 >
//                   <TileLayer
//                     attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
//                     url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//                   />
//                   <ClickHandler onSelect={setPoint} />
                  
//                   {/* TODO: Add markers for user's complaints */}
//                 </MapContainer>
                
//                 <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow text-xs">
//                   <span className="font-medium">Tip:</span> Click anywhere on map to report an issue
//                 </div>
//               </div>

//               {/* SIDE PANEL */}
//               <div className="bg-white rounded-2xl shadow-lg p-5 space-y-4">
//                 <h2 className="font-semibold text-lg text-gray-800">Report an Issue</h2>
//                 <p className="text-sm text-gray-600">
//                   Click anywhere on the map to report:
//                 </p>
//                 <ul className="text-sm text-gray-600 space-y-1">
//                   <li className="flex items-center">
//                     <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
//                     Potholes & Road Damage
//                   </li>
//                   <li className="flex items-center">
//                     <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
//                     Garbage Overflow
//                   </li>
//                   <li className="flex items-center">
//                     <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
//                     Water Logging & Leakage
//                   </li>
//                   <li className="flex items-center">
//                     <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
//                     Street Light Issues
//                   </li>
//                   <li className="flex items-center">
//                     <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
//                     Other Civic Issues
//                   </li>
//                 </ul>
                
//                 <div className="pt-4 border-t">
//                   <div className="text-xs text-gray-500 space-y-2">
//                     <div className="flex items-start">
//                       <div className="text-blue-500 mr-2">🔹</div>
//                       <span>Severity helps authorities prioritize faster</span>
//                     </div>
//                     <div className="flex items-start">
//                       <div className="text-blue-500 mr-2">🔹</div>
//                       <span>Image upload improves resolution speed by 60%</span>
//                     </div>
//                     <div className="flex items-start">
//                       <div className="text-blue-500 mr-2">🔹</div>
//                       <span>Average resolution time: 3-7 days</span>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* MY COMPLAINTS SECTION */}
//             {stats.total > 0 && !loading && (
//               <div className="bg-white rounded-2xl shadow-lg p-5">
//                 <h2 className="font-semibold text-lg mb-4">My Recent Reports</h2>
//                 <div className="text-sm text-gray-500 text-center py-8">
//                   <p>Complaint history feature coming soon...</p>
//                   <button 
//                     onClick={fetchStats}
//                     className="mt-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
//                   >
//                     Refresh Data
//                   </button>
//                 </div>
//               </div>
//             )}

//             {/* FLOATING ACTION BUTTON */}
//             <button
//               onClick={() => {
//                 // Use Delhi coordinates as fallback
//                 setPoint({ lat: 28.61, lng: 77.20 });
//               }}
//               className="fixed bottom-6 right-6 bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-blue-700 transition flex items-center gap-2 z-50"
//             >
//               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
//               </svg>
//               Report Issue
//             </button>

//             {/* COMPLAINT MODAL */}
//             {point && (
//               <ComplaintModal
//                 lat={point.lat}
//                 lng={point.lng}
//                 onClose={handleComplaintSubmitted}
//               />
//             )}
//           </div>
//         ) : (
//           /* PLAN SAFE ROUTE TAB */
//           <div className="space-y-6">
//             {/* WELCOME CARD */}
//             <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-2xl p-6">
//               <div className="flex items-start">
//                 <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
//                   <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
//                   </svg>
//                 </div>
//                 <div>
//                   <h2 className="text-xl font-semibold text-gray-800 mb-2">
//                     🧭 AI-Powered Safe Route Planning
//                   </h2>
//                   <p className="text-gray-600">
//                     Find the safest route that avoids potholes, garbage, water logging, and other urban issues.
//                     Our AI analyzes real-time complaint data to keep your journey smooth and safe.
//                   </p>
//                   <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
//                     <div className="flex items-center">
//                       <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
//                       <span>Avoids high-risk areas automatically</span>
//                     </div>
//                     <div className="flex items-center">
//                       <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
//                       <span>Uses real-time urban issue data</span>
//                     </div>
//                     <div className="flex items-center">
//                       <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
//                       <span>Prioritizes safety over speed</span>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* ROUTE PLANNER COMPONENT
//             <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
//               <RoutePlanner />
//             </div> */}


//             {/* HOW IT WORKS */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//               <div className="bg-white rounded-2xl shadow-lg p-5">
//                 <h3 className="font-semibold text-gray-800 mb-4">How AI Route Planning Works</h3>
//                 <div className="space-y-4">
//                   <div className="flex items-start">
//                     <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
//                       <span className="text-blue-600 font-medium">1</span>
//                     </div>
//                     <div>
//                       <div className="font-medium text-gray-700">Select Points</div>
//                       <div className="text-sm text-gray-600">Click on map to choose start and end points</div>
//                     </div>
//                   </div>
//                   <div className="flex items-start">
//                     <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
//                       <span className="text-green-600 font-medium">2</span>
//                     </div>
//                     <div>
//                       <div className="font-medium text-gray-700">AI Analysis</div>
//                       <div className="text-sm text-gray-600">ML algorithm analyzes complaint data and finds safest path</div>
//                     </div>
//                   </div>
//                   <div className="flex items-start">
//                     <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
//                       <span className="text-purple-600 font-medium">3</span>
//                     </div>
//                     <div>
//                       <div className="font-medium text-gray-700">Route Comparison</div>
//                       <div className="text-sm text-gray-600">See safe route vs. fastest route with risk scores</div>
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               <div className="bg-white rounded-2xl shadow-lg p-5">
//                 <h3 className="font-semibold text-gray-800 mb-4">Benefits of Safe Routes</h3>
//                 <div className="space-y-3">
//                   <div className="flex items-center p-3 bg-green-50 rounded-lg">
//                     <svg className="w-5 h-5 text-green-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//                     </svg>
//                     <div>
//                       <div className="font-medium text-green-800">Vehicle Safety</div>
//                       <div className="text-xs text-green-700">Reduces wear and tear from potholes</div>
//                     </div>
//                   </div>
//                   <div className="flex items-center p-3 bg-blue-50 rounded-lg">
//                     <svg className="w-5 h-5 text-blue-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
//                     </svg>
//                     <div>
//                       <div className="font-medium text-blue-800">Personal Safety</div>
//                       <div className="text-xs text-blue-700">Avoids flooded areas and garbage zones</div>
//                     </div>
//                   </div>
//                   <div className="flex items-center p-3 bg-purple-50 rounded-lg">
//                     <svg className="w-5 h-5 text-purple-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
//                     </svg>
//                     <div>
//                       <div className="font-medium text-purple-800">Time Efficiency</div>
//                       <div className="text-xs text-purple-700">Avoids traffic from road repairs and issues</div>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* QUICK SWITCH BUTTON */}
//             <div className="text-center">
//               <button
//                 onClick={() => setActiveTab("report")}
//                 className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
//               >
//                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
//                 </svg>
//                 Back to Issue Reporting
//               </button>
//             </div>
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }
import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useState, useEffect } from "react";
import axios from "axios";
import ComplaintModal from "../components/ComplaintModal";
import StatCard from "../components/StatCard";
import OsrmRoutePlanner from "../ai_components/OsrmRoutePlanner";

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
  const [activeTab, setActiveTab] = useState("report"); // "report" or "plan"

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
        "http://localhost:5001/api/complaints",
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
          <h1 className="text-xl font-bold text-blue-600">MapZy Citizen Portal</h1>
          <div className="h-6 w-px bg-gray-300"></div>
          <div className="text-sm text-gray-600">
            {activeTab === "report" ? "Report Issues" : "Plan Safe Routes"}
          </div>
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

      {/* TAB NAVIGATION */}
      <div className="bg-white border-b px-8 py-6 shadow-sm">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg max-w-md">
          <button
            onClick={() => setActiveTab("report")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
              activeTab === "report" 
                ? "bg-blue-600 text-white shadow" 
                : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              Report Issues
            </div>
          </button>
          <button
            onClick={() => setActiveTab("plan")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
              activeTab === "plan" 
                ? "bg-green-600 text-white shadow" 
                : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
              </svg>
              Plan Safe Route
            </div>
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6">
        
        {/* REPORT ISSUES TAB */}
        {activeTab === "report" ? (
          <div className="space-y-6">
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
                
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow text-xs z-[1000]">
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

            {/* MY COMPLAINTS SECTION */}
            {stats.total > 0 && !loading && (
              <div className="bg-white rounded-2xl shadow-lg p-5">
                <h2 className="font-semibold text-lg mb-4">My Recent Reports</h2>
                <div className="text-sm text-gray-500 text-center py-8">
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
        ) : (
          /* PLAN SAFE ROUTE TAB */
          <div className="space-y-6">
            {/* WELCOME CARD */}
            <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-2xl p-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">
                    🧭 AI-Powered Safe Route Planning
                  </h2>
                  <p className="text-gray-600">
                    Find the safest route that avoids potholes, garbage, water logging, and other urban issues.
                    Our AI analyzes real-time complaint data to keep your journey smooth and safe.
                  </p>
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <span>Avoids high-risk areas automatically</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <span>Uses real-time urban issue data</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                      <span>Prioritizes safety over speed</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ROUTE PLANNER COMPONENT */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden h-[600px] border border-gray-100">
              <OsrmRoutePlanner />
            </div>


            {/* HOW IT WORKS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl shadow-lg p-5">
                <h3 className="font-semibold text-gray-800 mb-4">How AI Route Planning Works</h3>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-blue-600 font-medium">1</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Select Points</div>
                      <div className="text-sm text-gray-600">Click on map to choose start and end points</div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-green-600 font-medium">2</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">AI Analysis</div>
                      <div className="text-sm text-gray-600">ML algorithm analyzes complaint data and finds safest path</div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-purple-600 font-medium">3</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Route Comparison</div>
                      <div className="text-sm text-gray-600">See safe route vs. fastest route with risk scores</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-5">
                <h3 className="font-semibold text-gray-800 mb-4">Benefits of Safe Routes</h3>
                <div className="space-y-3">
                  <div className="flex items-center p-3 bg-green-50 rounded-lg">
                    <svg className="w-5 h-5 text-green-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <div>
                      <div className="font-medium text-green-800">Vehicle Safety</div>
                      <div className="text-xs text-green-700">Reduces wear and tear from potholes</div>
                    </div>
                  </div>
                  <div className="flex items-center p-3 bg-blue-50 rounded-lg">
                    <svg className="w-5 h-5 text-blue-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                    </svg>
                    <div>
                      <div className="font-medium text-blue-800">Personal Safety</div>
                      <div className="text-xs text-blue-700">Avoids flooded areas and garbage zones</div>
                    </div>
                  </div>
                  <div className="flex items-center p-3 bg-purple-50 rounded-lg">
                    <svg className="w-5 h-5 text-purple-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                    <div>
                      <div className="font-medium text-purple-800">Time Efficiency</div>
                      <div className="text-xs text-purple-700">Avoids traffic from road repairs and issues</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* QUICK SWITCH BUTTON */}
            <div className="text-center">
              <button
                onClick={() => setActiveTab("report")}
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                </svg>
                Back to Issue Reporting
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}