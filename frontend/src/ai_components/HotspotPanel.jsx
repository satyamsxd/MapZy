import { useState, useEffect } from "react";
import axios from "axios";

export default function HotspotPanel() {
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [complaintDetails, setComplaintDetails] = useState([]);

  useEffect(() => {
    fetchHotspots();
  }, []);

  const fetchHotspots = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mapzy_token");
      
      // Get complaints
      const complaintsRes = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const complaintData = complaintsRes.data.map(c => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        severity: c.severity,
        description: c.description,
        status: c.status
      }));

      // Get AI analysis
      const aiRes = await axios.post(
        `${import.meta.env.VITE_AI_URL || "http://localhost:8000"}/api/ai/cluster`,
        { complaints: complaintData }
      );

      setHotspots(aiRes.data.hotspots || []);

    } catch (error) {
      console.error("Error fetching hotspots:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHotspotDetails = async (hotspot) => {
    try {
      setSelectedHotspot(hotspot);
      const token = localStorage.getItem("mapzy_token");
      
      // Fetch detailed complaints for this hotspot
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { ids: hotspot.complaint_ids.join(',') }
        }
      );

      setComplaintDetails(response.data);

    } catch (error) {
      console.error("Error fetching hotspot details:", error);
    }
  };

  const getPriorityColor = (priority) => {
    if (priority >= 80) return "bg-red-500";
    if (priority >= 60) return "bg-orange-500";
    if (priority >= 40) return "bg-yellow-500";
    return "bg-green-500";
  };

  return (
    <div className="bg-white rounded-xl shadow-lg h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold text-gray-800">AI Hotspot Analysis</h2>
        <p className="text-xs text-gray-600">
          Machine learning identifies critical areas needing attention
        </p>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Analyzing urban data...</p>
          </div>
        </div>
      ) : hotspots.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p className="text-sm">No hotspots detected</p>
            <p className="text-xs mt-1">All areas are under control</p>
          </div>
        </div>
      ) : ( 
        <div className="flex-1 overflow-hidden flex">
          {/* Hotspot List */}
          <div className="w-1/2 border-r overflow-y-auto">
            <div className="p-4 space-y-3">
              {hotspots.map((hotspot) => (
                <div
                  key={hotspot.cluster_id}
                  onClick={() => fetchHotspotDetails(hotspot)}
                  className={`p-3 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    selectedHotspot?.cluster_id === hotspot.cluster_id 
                      ? 'bg-blue-50 border-blue-300' 
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${getPriorityColor(hotspot.priority_level)}`}></div>
                        <span className="text-sm font-medium text-gray-800">
                          Hotspot #{hotspot.cluster_id}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {hotspot.total_complaints} complaints • {hotspot.radius_km.toFixed(1)}km radius
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{hotspot.priority_level.toFixed(0)}</div>
                      <div className="text-xs text-gray-500">Priority</div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="text-xs text-gray-700">
                      Avg Severity: <span className="font-medium">{hotspot.avg_severity.toFixed(1)}/5</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                      <div 
                        className={`h-1.5 rounded-full ${getPriorityColor(hotspot.priority_level)}`}
                        style={{ width: `${hotspot.priority_level}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hotspot Details */}
          <div className="w-1/2 overflow-y-auto">
            {selectedHotspot ? (
              <div className="p-4">
                <h3 className="font-semibold text-gray-800 mb-4">
                  Hotspot #{selectedHotspot.cluster_id} Details
                </h3>
                
                <div className="space-y-4">
                  {/* Statistics */}
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600">Total Complaints</div>
                        <div className="text-lg font-bold">{selectedHotspot.total_complaints}</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Avg Severity</div>
                        <div className="text-lg font-bold">{selectedHotspot.avg_severity.toFixed(1)}/5</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Radius</div>
                        <div className="text-lg font-bold">{selectedHotspot.radius_km.toFixed(1)} km</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Priority Score</div>
                        <div className="text-lg font-bold">{selectedHotspot.priority_level.toFixed(0)}/100</div>
                      </div>
                    </div>
                  </div>

                  {/* Complaints in this hotspot */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Complaints in this area ({complaintDetails.length})
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {complaintDetails.map((complaint) => (
                        <div key={complaint.id} className="text-xs p-2 border rounded">
                          <div className="font-medium">#{complaint.id}: {complaint.description?.substring(0, 50)}...</div>
                          <div className="flex justify-between mt-1">
                            <span className="text-gray-600">Severity: {complaint.severity}/5</span>
                            <span className={`px-2 py-0.5 rounded ${
                              complaint.status === 'RESOLVED' ? 'bg-green-100 text-green-700' :
                              complaint.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {complaint.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 border-t">
                    <div className="text-xs text-gray-600 mb-2">Recommended Actions:</div>
                    <div className="flex gap-2">
                      <button className="flex-1 text-xs bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
                        Assign Task Force
                      </button>
                      <button className="flex-1 text-xs bg-green-600 text-white py-2 rounded hover:bg-green-700">
                        Mark as Investigating
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                  </svg>
                  <p className="text-sm">Select a hotspot to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="p-3 border-t bg-gray-50">
        <div className="text-xs text-gray-600 text-center">
          AI analysis updates every 5 minutes • Last updated: Just now
        </div>
      </div>
    </div>
  );
}