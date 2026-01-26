import axios from "axios";
import { useState } from "react";

export default function StatusBadge({ id, status, onUpdate }) {
  const [updating, setUpdating] = useState(false);
  
  const nextStatus = {
    PENDING: "IN_PROGRESS",
    IN_PROGRESS: "RESOLVED",
    RESOLVED: "RESOLVED"
  }[status] || "PENDING";

  const colors = {
    PENDING: "bg-red-100 text-red-700 hover:bg-red-200 border border-red-300",
    IN_PROGRESS: "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border border-yellow-300",
    RESOLVED: "bg-green-100 text-green-700 hover:bg-green-200 border border-green-300",
  };

  const handleClick = async () => {
    if (status === "RESOLVED") {
      alert("This complaint is already resolved.");
      return;
    }
    
    try {
      setUpdating(true);
      const token = localStorage.getItem("mapzy_token");
      
      if (!token) {
        alert("Session expired. Please login again.");
        window.location.href = "/auth";
        return;
      }

      console.log("Updating complaint", id, "from", status, "to", nextStatus);
      
      // ✅ CORRECT ENDPOINT - Remove "/test" from the URL
      const response = await axios.patch(
        `http://localhost:5000/api/complaints/${id}`,  // NOT /test/${id}
        { status: nextStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );
      
      console.log("Update successful:", response.data);
      
      // Call the onUpdate callback with the updated data
      if (onUpdate && typeof onUpdate === 'function') {
        onUpdate(response.data);
      } else {
        console.warn("onUpdate callback not provided or not a function");
      }
      
      // Show success message
      alert(`Status updated to ${nextStatus} successfully!`);
      
    } catch (err) {
      console.error("Status update failed:", err);
      
      // Show detailed error
      let errorMessage = "Failed to update status";
      
      if (err.response) {
        // Server responded with error
        errorMessage = err.response.data?.message || 
                      err.response.data?.error || 
                      `Server error: ${err.response.status}`;
        console.error("Server response:", err.response.data);
      } else if (err.request) {
        // No response received
        errorMessage = "No response from server. Is the backend running?";
      } else {
        // Request setup error
        errorMessage = err.message;
      }
      
      alert(`Error: ${errorMessage}`);
      
    } finally {
      setUpdating(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={updating || status === "RESOLVED"}
      className={`text-xs px-3 py-1.5 rounded font-medium transition ${colors[status]} ${
        updating ? "opacity-50 cursor-not-allowed" : ""
      } ${status === "RESOLVED" ? "cursor-default" : "cursor-pointer hover:shadow-sm active:scale-95"}`}
      title={status === "RESOLVED" ? "Already resolved" : `Click to change to ${nextStatus}`}
    >
      {updating ? (
        <span className="flex items-center justify-center min-w-[60px]">
          <svg className="animate-spin h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          ...
        </span>
      ) : (
        <span className="flex items-center">
          {status}
          {status !== "RESOLVED" && (
            <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path>
            </svg>
          )}
        </span>
      )}
    </button>
  );
}