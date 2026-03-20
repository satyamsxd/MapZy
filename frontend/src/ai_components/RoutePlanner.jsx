// import { useState, useEffect } from "react";
// import { MapContainer, TileLayer, Polyline, Marker, Popup, useMapEvents } from "react-leaflet";
// import axios from "axios";
// import "leaflet/dist/leaflet.css";

// // Marker icons
// import L from 'leaflet';
// import markerIcon from 'leaflet/dist/images/marker-icon.png';
// import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
// import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// // Fix Leaflet default icons
// delete L.Icon.Default.prototype._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconUrl: markerIcon,
//   iconRetinaUrl: markerIcon2x,
//   shadowUrl: markerShadow,
// });

// // Click handler for selecting points
// function MapClickHandler({ onSelectPoint, selecting }) {
//   useMapEvents({
//     click(e) {
//       if (selecting) {
//         onSelectPoint(e.latlng);
//       }
//     },
//   });
//   return null;
// }

// export default function RoutePlanner() {
//   const [startPoint, setStartPoint] = useState(null);
//   const [endPoint, setEndPoint] = useState(null);
//   const [selecting, setSelecting] = useState("start"); // "start", "end", or null
//   const [routeData, setRouteData] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [showComparison, setShowComparison] = useState(true);
//   const [complaintsAlongRoute, setComplaintsAlongRoute] = useState([]);

//   // Handle map click for point selection
//   const handleMapClick = (latlng) => {
//     if (selecting === "start") {
//       setStartPoint(latlng);
//       setSelecting("end");
//     } else if (selecting === "end") {
//       setEndPoint(latlng);
//       setSelecting(null);
//     }
//   };

//   // Calculate route
//   const calculateRoute = async () => {
//     if (!startPoint || !endPoint) {
//       setError("Please select both start and end points");
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");
      
//       const token = localStorage.getItem("mapzy_token");
//       if (!token) {
//         throw new Error("Please login first");
//       }

//       const response = await axios.post(
//         `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/ai/route`,
//         {
//           start_lat: startPoint.lat,
//           start_lng: startPoint.lng,
//           end_lat: endPoint.lat,
//           end_lng: endPoint.lng
//         },
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//             'Content-Type': 'application/json'
//           }
//         }
//       );

//       setRouteData(response.data);
//       setComplaintsAlongRoute(response.data.complaints_along_route || []);
      
//     } catch (err) {
//       console.error("Route calculation error:", err);
//       setError(err.response?.data?.message || "Failed to calculate route");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Reset route
//   const resetRoute = () => {
//     setStartPoint(null);
//     setEndPoint(null);
//     setRouteData(null);
//     setSelecting("start");
//     setComplaintsAlongRoute([]);
//   };

//   // Format time
//   const formatTime = (minutes) => {
//     if (minutes < 60) {
//       return `${Math.round(minutes)} min`;
//     } else {
//       const hours = Math.floor(minutes / 60);
//       const mins = Math.round(minutes % 60);
//       return `${hours}h ${mins}m`;
//     }
//   };

//   // Get risk color
//   const getRiskColor = (risk) => {
//     if (risk >= 70) return "#ff4444";
//     if (risk >= 40) return "#ffaa00";
//     if (risk >= 20) return "#ffff00";
//     return "#44ff44";
//   };

//   // Get risk label
//   const getRiskLabel = (risk) => {
//     if (risk >= 70) return "High Risk";
//     if (risk >= 40) return "Medium Risk";
//     if (risk >= 20) return "Low Risk";
//     return "Very Low Risk";
//   };

//   return (
//     <div className="bg-white rounded-2xl shadow-lg overflow-hidden h-full flex flex-col">
//       {/* Header */}
//       <div className="p-4 border-b bg-gradient-to-r from-green-50 to-blue-50">
//         <div className="flex justify-between items-center">
//           <div>
//             <h2 className="text-lg font-semibold text-gray-800">
//               🧭 AI-Powered Safe Route Planner
//             </h2>
//             <p className="text-xs text-gray-600">
//               Navigation that avoids potholes, garbage, water logging, and other urban issues
//             </p>
//           </div>
//           <div className="flex gap-2">
//             <button
//               onClick={resetRoute}
//               className="text-sm bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-3 py-1.5 rounded-lg flex items-center gap-2"
//             >
//               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
//               </svg>
//               Reset
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Controls Panel */}
//       <div className="p-4 border-b bg-gray-50">
//         <div className="space-y-4">
//           {/* Selection Instructions */}
//           <div className="text-sm">
//             <div className="flex items-center gap-2 mb-2">
//               <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
//                 selecting === "start" ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-600"
//               }`}>
//                 1
//               </div>
//               <span className={selecting === "start" ? "font-medium" : ""}>
//                 {startPoint ? "Start point selected" : "Click map to select START point"}
//               </span>
//               {startPoint && (
//                 <span className="text-xs text-gray-500">
//                   ({startPoint.lat.toFixed(4)}, {startPoint.lng.toFixed(4)})
//                 </span>
//               )}
//             </div>
            
//             <div className="flex items-center gap-2">
//               <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
//                 selecting === "end" ? "bg-green-600 text-white" : 
//                 startPoint ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"
//               }`}>
//                 2
//               </div>
//               <span className={selecting === "end" ? "font-medium" : ""}>
//                 {endPoint ? "End point selected" : "Click map to select END point"}
//               </span>
//               {endPoint && (
//                 <span className="text-xs text-gray-500">
//                   ({endPoint.lat.toFixed(4)}, {endPoint.lng.toFixed(4)})
//                 </span>
//               )}
//             </div>
//           </div>

//           {/* Action Buttons */}
//           <div className="flex gap-3">
//             <button
//               onClick={() => setSelecting("start")}
//               className={`flex-1 py-2 rounded-lg text-sm font-medium ${
//                 selecting === "start" 
//                   ? "bg-blue-600 text-white" 
//                   : "bg-blue-100 text-blue-600 hover:bg-blue-200"
//               }`}
//             >
//               Select Start
//             </button>
            
//             <button
//               onClick={() => setSelecting("end")}
//               disabled={!startPoint}
//               className={`flex-1 py-2 rounded-lg text-sm font-medium ${
//                 selecting === "end" 
//                   ? "bg-green-600 text-white" 
//                   : !startPoint
//                   ? "bg-gray-100 text-gray-400 cursor-not-allowed"
//                   : "bg-green-100 text-green-600 hover:bg-green-200"
//               }`}
//             >
//               Select End
//             </button>
            
//             <button
//               onClick={calculateRoute}
//               disabled={!startPoint || !endPoint || loading}
//               className={`flex-1 py-2 rounded-lg text-sm font-medium ${
//                 loading 
//                   ? "bg-purple-400 text-white cursor-not-allowed" 
//                   : !startPoint || !endPoint
//                   ? "bg-gray-100 text-gray-400 cursor-not-allowed"
//                   : "bg-purple-600 text-white hover:bg-purple-700"
//               }`}
//             >
//               {loading ? (
//                 <span className="flex items-center justify-center">
//                   <svg className="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
//                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
//                   </svg>
//                   Calculating...
//                 </span>
//               ) : (
//                 "Find Safe Route"
//               )}
//             </button>
//           </div>

//           {/* Error Message */}
//           {error && (
//             <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
//               <div className="flex items-center text-red-700">
//                 <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//                 </svg>
//                 <span className="text-sm">{error}</span>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Map Container */}
//       <div className="flex-1 p-4">
//         <div className="h-[400px] rounded-lg overflow-hidden border border-gray-200">
//           <MapContainer
//             center={[28.61, 77.20]}
//             zoom={13}
//             style={{ height: "100%", width: "100%" }}
//             scrollWheelZoom={true}
//           >
//             <TileLayer
//               attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
//               url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//             />
            
//             <MapClickHandler 
//               onSelectPoint={handleMapClick} 
//               selecting={selecting !== null}
//             />
            
//             {/* Start Marker */}
//             {startPoint && (
//               <Marker position={[startPoint.lat, startPoint.lng]}>
//                 <Popup>
//                   <div className="p-2">
//                     <div className="font-medium text-blue-600">Start Point</div>
//                     <div className="text-sm">
//                       Lat: {startPoint.lat.toFixed(4)}<br />
//                       Lng: {startPoint.lng.toFixed(4)}
//                     </div>
//                   </div>
//                 </Popup>
//               </Marker>
//             )}
            
//             {/* End Marker */}
//             {endPoint && (
//               <Marker position={[endPoint.lat, endPoint.lng]}>
//                 <Popup>
//                   <div className="p-2">
//                     <div className="font-medium text-green-600">End Point</div>
//                     <div className="text-sm">
//                       Lat: {endPoint.lat.toFixed(4)}<br />
//                       Lng: {endPoint.lng.toFixed(4)}
//                     </div>
//                   </div>
//                 </Popup>
//               </Marker>
//             )}
            
//             {/* Safe Route */}
//             {routeData?.safe_route?.path && (
//               <Polyline
//                 positions={routeData.safe_route.path.map(p => [p.lat, p.lng])}
//                 pathOptions={{
//                   color: "#4CAF50",
//                   weight: 5,
//                   opacity: 0.8
//                 }}
//               >
//                 <Popup>
//                   <div className="p-2">
//                     <div className="font-medium text-green-700">Safe Route</div>
//                     <div className="text-sm">
//                       Distance: {routeData.safe_route.distance_km.toFixed(1)} km<br />
//                       Time: {formatTime(routeData.safe_route.estimated_time_min)}<br />
//                       Avg Risk: {routeData.safe_route.avg_risk.toFixed(0)}/100
//                     </div>
//                   </div>
//                 </Popup>
//               </Polyline>
//             )}
            
//             {/* Fast Route (if showing comparison) */}
//             {showComparison && routeData?.fast_route?.path && (
//               <Polyline
//                 positions={routeData.fast_route.path.map(p => [p.lat, p.lng])}
//                 pathOptions={{
//                   color: "#FF5722",
//                   weight: 3,
//                   opacity: 0.6,
//                   dashArray: "10, 10"
//                 }}
//               >
//                 <Popup>
//                   <div className="p-2">
//                     <div className="font-medium text-orange-700">Fastest Route</div>
//                     <div className="text-sm">
//                       Distance: {routeData.fast_route.distance_km.toFixed(1)} km<br />
//                       Time: {formatTime(routeData.fast_route.estimated_time_min)}<br />
//                       Avg Risk: {routeData.fast_route.avg_risk.toFixed(0)}/100
//                     </div>
//                   </div>
//                 </Popup>
//               </Polyline>
//             )}
            
//             {/* Complaints along route */}
//             {complaintsAlongRoute.map((complaint, index) => (
//               <Marker 
//                 key={index} 
//                 position={[complaint.lat, complaint.lng]}
//                 icon={L.divIcon({
//                   className: 'custom-marker',
//                   html: `<div style="
//                     width: 12px; 
//                     height: 12px; 
//                     background-color: ${getRiskColor(complaint.severity * 20)};
//                     border: 2px solid white;
//                     border-radius: 50%;
//                     box-shadow: 0 0 4px rgba(0,0,0,0.3);
//                   "></div>`,
//                   iconSize: [12, 12],
//                   iconAnchor: [6, 6]
//                 })}
//               >
//                 <Popup>
//                   <div className="p-2">
//                     <div className="font-medium">Issue Nearby</div>
//                     <div className="text-sm">
//                       Severity: {complaint.severity}/5<br />
//                       Distance: {complaint.distance_to_route_km?.toFixed(2) || '?'} km<br />
//                       Status: {complaint.status}
//                     </div>
//                   </div>
//                 </Popup>
//               </Marker>
//             ))}
//           </MapContainer>
//         </div>

//         {/* Route Results */}
//         {routeData && (
//           <div className="mt-4 space-y-4">
//             {/* Comparison Toggle */}
//             <div className="flex items-center justify-between">
//               <h3 className="text-lg font-semibold text-gray-800">Route Analysis</h3>
//               <label className="flex items-center gap-2 text-sm">
//                 <input
//                   type="checkbox"
//                   checked={showComparison}
//                   onChange={(e) => setShowComparison(e.target.checked)}
//                   className="rounded"
//                 />
//                 Show fastest route comparison
//               </label>
//             </div>

//             {/* Recommendation */}
//             <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
//               <div className="flex items-start">
//                 <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
//                 </svg>
//                 <div>
//                   <div className="font-medium text-blue-800">AI Recommendation:</div>
//                   <div className="text-sm text-blue-700 mt-1">
//                     {routeData.comparison?.recommendation || "Safe route recommended"}
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Route Comparison */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Safe Route Card */}
//               <div className="border rounded-lg p-4 bg-green-50">
//                 <div className="flex items-center gap-2 mb-3">
//                   <div className="w-3 h-3 bg-green-500 rounded-full"></div>
//                   <h4 className="font-semibold text-green-800">Safe Route</h4>
//                   <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded ml-auto">
//                     Recommended
//                   </span>
//                 </div>
                
//                 <div className="space-y-2">
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Distance:</span>
//                     <span className="font-medium">{routeData.safe_route.distance_km.toFixed(1)} km</span>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Estimated Time:</span>
//                     <span className="font-medium">{formatTime(routeData.safe_route.estimated_time_min)}</span>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Average Risk:</span>
//                     <div className="flex items-center gap-2">
//                       <div 
//                         className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden"
//                         title={`Risk: ${routeData.safe_route.avg_risk.toFixed(0)}/100`}
//                       >
//                         <div 
//                           className="h-full rounded-full"
//                           style={{
//                             width: `${routeData.safe_route.avg_risk}%`,
//                             backgroundColor: getRiskColor(routeData.safe_route.avg_risk)
//                           }}
//                         ></div>
//                       </div>
//                       <span className="text-xs font-medium">
//                         {routeData.safe_route.avg_risk.toFixed(0)}/100
//                       </span>
//                     </div>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">High Risk Segments:</span>
//                     <span className="font-medium">{routeData.safe_route.high_risk_segments}</span>
//                   </div>
//                 </div>
//               </div>

//               {/* Fast Route Card */}
//               <div className="border rounded-lg p-4 bg-orange-50">
//                 <div className="flex items-center gap-2 mb-3">
//                   <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
//                   <h4 className="font-semibold text-orange-800">Fastest Route</h4>
//                   <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded ml-auto">
//                     {showComparison ? "For Comparison" : "Hidden"}
//                   </span>
//                 </div>
                
//                 <div className="space-y-2">
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Distance:</span>
//                     <span className="font-medium">{routeData.fast_route.distance_km.toFixed(1)} km</span>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Estimated Time:</span>
//                     <span className="font-medium">{formatTime(routeData.fast_route.estimated_time_min)}</span>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">Average Risk:</span>
//                     <div className="flex items-center gap-2">
//                       <div 
//                         className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden"
//                         title={`Risk: ${routeData.fast_route.avg_risk.toFixed(0)}/100`}
//                       >
//                         <div 
//                           className="h-full rounded-full"
//                           style={{
//                             width: `${routeData.fast_route.avg_risk}%`,
//                             backgroundColor: getRiskColor(routeData.fast_route.avg_risk)
//                           }}
//                         ></div>
//                       </div>
//                       <span className="text-xs font-medium">
//                         {routeData.fast_route.avg_risk.toFixed(0)}/100
//                       </span>
//                     </div>
//                   </div>
//                   <div className="flex justify-between">
//                     <span className="text-sm text-gray-600">High Risk Segments:</span>
//                     <span className="font-medium">{routeData.fast_route.high_risk_segments}</span>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Comparison Summary */}
//             <div className="bg-gray-50 rounded-lg p-4">
//               <h4 className="font-medium text-gray-800 mb-2">Route Comparison Summary</h4>
//               <div className="grid grid-cols-2 gap-4 text-sm">
//                 <div>
//                   <div className="text-gray-600">Time Difference:</div>
//                   <div className={`font-medium ${
//                     routeData.comparison?.time_difference > 0 
//                       ? "text-orange-600" 
//                       : "text-green-600"
//                   }`}>
//                     {routeData.comparison?.time_difference > 0 
//                       ? `+${routeData.comparison.time_difference.toFixed(1)} min slower` 
//                       : `${Math.abs(routeData.comparison?.time_difference || 0).toFixed(1)} min faster`}
//                   </div>
//                 </div>
//                 <div>
//                   <div className="text-gray-600">Risk Reduction:</div>
//                   <div className="font-medium text-green-600">
//                     {routeData.comparison?.risk_reduction?.toFixed(1) || "0"} points
//                   </div>
//                 </div>
//                 <div>
//                   <div className="text-gray-600">Safety Improvement:</div>
//                   <div className="font-medium text-green-600">
//                     {routeData.comparison?.safety_improvement?.toFixed(1) || "0"}%
//                   </div>
//                 </div>
//                 <div>
//                   <div className="text-gray-600">Issues Along Route:</div>
//                   <div className="font-medium">
//                     {complaintsAlongRoute.length} urban issues detected
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Issues Along Route */}
//             {complaintsAlongRoute.length > 0 && (
//               <div className="border rounded-lg overflow-hidden">
//                 <div className="p-3 bg-gray-100 border-b">
//                   <h4 className="font-medium text-gray-800">
//                     ⚠️ Urban Issues Along Route ({complaintsAlongRoute.length})
//                   </h4>
//                 </div>
//                 <div className="max-h-40 overflow-y-auto">
//                   {complaintsAlongRoute.slice(0, 10).map((complaint, index) => (
//                     <div key={index} className="p-3 border-b last:border-b-0 hover:bg-gray-50">
//                       <div className="flex justify-between items-center">
//                         <div>
//                           <div className="text-sm font-medium">Issue #{complaint.id}</div>
//                           <div className="text-xs text-gray-600">
//                             Severity: {complaint.severity}/5 • 
//                             Distance: {complaint.distance_to_route_km?.toFixed(2) || '?'}km
//                           </div>
//                         </div>
//                         <span className={`text-xs px-2 py-1 rounded ${
//                           complaint.severity >= 4 ? "bg-red-100 text-red-700" :
//                           complaint.severity >= 3 ? "bg-yellow-100 text-yellow-700" :
//                           "bg-green-100 text-green-700"
//                         }`}>
//                           {complaint.severity >= 4 ? "High" : 
//                            complaint.severity >= 3 ? "Medium" : "Low"}
//                         </span>
//                       </div>
//                     </div>
//                   ))}
//                   {complaintsAlongRoute.length > 10 && (
//                     <div className="p-3 text-center text-sm text-gray-500">
//                       + {complaintsAlongRoute.length - 10} more issues along route
//                     </div>
//                   )}
//                 </div>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Instructions when no route */}
//         {!routeData && (
//           <div className="mt-4 p-6 border rounded-lg bg-gray-50 text-center">
//             <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
//             </svg>
//             <h3 className="text-lg font-medium text-gray-700 mb-2">Plan Your Safe Journey</h3>
//             <p className="text-sm text-gray-600 mb-4">
//               Select start and end points on the map to find the safest route avoiding urban issues
//             </p>
//             <div className="space-y-2 text-sm text-left max-w-md mx-auto">
//               <div className="flex items-center gap-2">
//                 <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
//                 <span>Click map to select start point</span>
//               </div>
//               <div className="flex items-center gap-2">
//                 <div className="w-3 h-3 bg-green-500 rounded-full"></div>
//                 <span>Click map to select end point</span>
//               </div>
//               <div className="flex items-center gap-2">
//                 <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
//                 <span>AI will find the safest route avoiding problem areas</span>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* Footer */}
//       <div className="p-3 border-t bg-gray-50">
//         <div className="text-xs text-gray-600 flex justify-between">
//           <span>AI Route Planning • Powered by Machine Learning</span>
//           <span>Real-time urban issue data</span>
//         </div>
//       </div>
//     </div>
//   );
// }