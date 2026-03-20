import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import StatusBadge from "./StatusBadge";

const socket = io(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}`, { autoConnect: false });

export default function ComplaintList({ filters = {} }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  // Fetch complaints from API
  const fetchComplaints = async () => {
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("mapzy_token");
      if (!token) {
        throw new Error("Not authenticated");
      }

      // Build query params from filters
      const params = {
        limit: 50,
        ...(filters.severity && { severity: filters.severity }),
        ...(filters.status && { status: filters.status })
      };

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params
        }
      );

      setComplaints(response.data);
    } catch (err) {
      console.error("Failed to fetch complaints:", err);
      setError("Failed to load complaints. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch complaints on mount and when filters change
  useEffect(() => {
    fetchComplaints();
  }, [filters]);

  // Socket connection for real-time updates
  useEffect(() => {
    socket.connect();

    socket.on("new_complaint", (event) => {
      if (event.type === "NEW_COMPLAINT") {
        // Add new complaint to the top of the list
        setComplaints(prev => [event.payload, ...prev]);
      }

      if (event.type === "STATUS_UPDATE") {
        // Update the specific complaint
        setComplaints(prev =>
          prev.map((c) =>
            c.id === event.payload.id ? event.payload : c
          )
        );
      }
    });

    return () => socket.disconnect();
  }, []);

  // Handle status update from StatusBadge
  const handleStatusUpdate = (updatedComplaint) => {
    setComplaints(prev =>
      prev.map(c => c.id === updatedComplaint.id ? updatedComplaint : c)
    );
  };

  // Handle complaint click for details
  const handleComplaintClick = (complaint) => {
    setSelectedComplaint(complaint);
  };

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get severity label and color
  const getSeverityInfo = (severity) => {
    const severityMap = {
      1: { label: "Low", color: "bg-green-100 text-green-800" },
      2: { label: "Medium-Low", color: "bg-blue-100 text-blue-800" },
      3: { label: "Medium", color: "bg-yellow-100 text-yellow-800" },
      4: { label: "High", color: "bg-orange-100 text-orange-800" },
      5: { label: "Critical", color: "bg-red-100 text-red-800" },
    };
    return severityMap[severity] || { label: "Unknown", color: "bg-gray-100 text-gray-800" };
  };

  // Close details modal
  const closeDetails = () => {
    setSelectedComplaint(null);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold text-lg text-gray-800">
            Complaint List {complaints.length > 0 && `(${complaints.length})`}
          </h2>
          <button
            onClick={fetchComplaints}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1 rounded flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Loading complaints...</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-red-600">
            <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p className="text-sm">{error}</p>
            <button
              onClick={fetchComplaints}
              className="mt-2 text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1 rounded"
            >
              Retry
            </button>
          </div>
        </div>
      ) : complaints.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p className="text-sm">No complaints found</p>
            <p className="text-xs mt-1">Try changing filters or check back later</p>
          </div>
        </div>
      ) : (
        <>
          {/* Complaints List */}
          <div className="flex-1 overflow-y-auto divide-y">
            {complaints.map((c) => {
              const severityInfo = getSeverityInfo(c.severity);
              return (
                <div
                  key={c.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition ${
                    selectedComplaint?.id === c.id ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => handleComplaintClick(c)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {c.description || "No description provided"}
                      </p>
                      
                      <div className="flex items-center gap-3 mt-2">
                        <span className={`text-xs px-2 py-1 rounded ${severityInfo.color}`}>
                          Severity: {c.severity} ({severityInfo.label})
                        </span>
                        
                        <span className="text-xs text-gray-500">
                          {formatDate(c.created_at)}
                        </span>
                      </div>
                      
                      {c.user_name && (
                        <p className="text-xs text-gray-500 mt-1">
                          Reported by: {c.user_name}
                        </p>
                      )}
                    </div>
                    
                    <div className="ml-4">
                      <StatusBadge
                        id={c.id}
                        status={c.status}
                        onUpdate={handleStatusUpdate}
                      />
                    </div>
                  </div>
                  
                  {c.image_url && (
                    <div className="mt-3">
                      <div className="text-xs text-gray-500 mb-1">Attached Image:</div>
                      <div className="w-16 h-16 bg-gray-100 rounded border overflow-hidden">
                        <img 
                          src={`${import.meta.env.VITE_API_URL || `${import.meta.env.VITE_API_URL || "http://localhost:5001"}`}${c.image_url}`} 
                          alt="Complaint" 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = `
                              <div class="w-full h-full flex items-center justify-center text-gray-400">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                </svg>
                              </div>
                            `;
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Complaint Details Modal */}
          {selectedComplaint && (
            <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl max-h-[90vh] overflow-hidden">
                <div className="p-6 border-b">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">Complaint Details</h3>
                      <p className="text-sm text-gray-500">ID: {selectedComplaint.id}</p>
                    </div>
                    <button
                      onClick={closeDetails}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto max-h-[60vh]">
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-medium text-gray-500">Description</label>
                      <p className="text-sm text-gray-800 mt-1 p-3 bg-gray-50 rounded">
                        {selectedComplaint.description || "No description provided"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-gray-500">Severity</label>
                        <div className="mt-1">
                          <span className={`text-sm px-3 py-1 rounded ${getSeverityInfo(selectedComplaint.severity).color}`}>
                            Level {selectedComplaint.severity} ({getSeverityInfo(selectedComplaint.severity).label})
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-500">Status</label>
                        <div className="mt-1">
                          <StatusBadge
                            id={selectedComplaint.id}
                            status={selectedComplaint.status}
                            onUpdate={(updated) => {
                              handleStatusUpdate(updated);
                              setSelectedComplaint(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-gray-500">Location</label>
                        <p className="text-sm text-gray-800 mt-1">
                          Lat: {selectedComplaint.lat?.toFixed(6) || "N/A"}<br />
                          Lng: {selectedComplaint.lng?.toFixed(6) || "N/A"}
                        </p>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-500">Reported</label>
                        <p className="text-sm text-gray-800 mt-1">
                          {formatDate(selectedComplaint.created_at)}
                        </p>
                      </div>
                    </div>

                    {selectedComplaint.user_name && (
                      <div>
                        <label className="text-xs font-medium text-gray-500">Reported By</label>
                        <p className="text-sm text-gray-800 mt-1">
                          {selectedComplaint.user_name}
                          {selectedComplaint.user_email && (
                            <span className="text-gray-500"> ({selectedComplaint.user_email})</span>
                          )}
                        </p>
                      </div>
                    )}

                    {selectedComplaint.image_url && (
                      <div>
                        <label className="text-xs font-medium text-gray-500">Attached Image</label>
                        <div className="mt-2">
                          <img 
                            src={`${import.meta.env.VITE_API_URL || `${import.meta.env.VITE_API_URL || "http://localhost:5001"}`}${selectedComplaint.image_url}`} 
                            alt="Complaint" 
                            className="max-w-full max-h-64 rounded-lg border"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `
                                <div class="w-full h-64 bg-gray-100 rounded-lg border flex flex-col items-center justify-center text-gray-400">
                                  <svg class="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                  </svg>
                                  <p class="text-sm">Image not available</p>
                                </div>
                              `;
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6 border-t bg-gray-50">
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={closeDetails}
                      className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                    >
                      Close
                    </button>
                    <button
                      onClick={async () => {
                        const notes = prompt("Add resolution notes:");
                        if (!notes || !notes.trim()) return;
                        try {
                          const token = localStorage.getItem("mapzy_token");
                          const res = await axios.post(
                            `${import.meta.env.VITE_API_URL || `${import.meta.env.VITE_API_URL || "http://localhost:5001"}`}/api/complaints/${selectedComplaint.id}/notes`,
                            { notes },
                            { headers: { Authorization: `Bearer ${token}` } }
                          );
                          handleStatusUpdate(res.data);
                          setSelectedComplaint(res.data);
                          alert("✅ Resolution notes added");
                        } catch (err) {
                          console.error("Failed to add notes:", err);
                          alert("Failed to save notes: " + (err.response?.data?.message || err.message));
                        }
                      }}
                      className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      Add Resolution Notes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}