import axios from "axios";
import { useState } from "react";

export default function StatusBadge({ id, status, onUpdate }) {
  const [updating, setUpdating] = useState(false);

  const nextStatus = {
    PENDING: "IN_PROGRESS",
    IN_PROGRESS: "RESOLVED",
    RESOLVED: "RESOLVED"
  }[status] || "PENDING";

  const themes = {
    PENDING:     { dot: "bg-amber-500", bg: "bg-amber-50 hover:bg-amber-100", text: "text-amber-700", border: "border-amber-200" },
    IN_PROGRESS: { dot: "bg-blue-500",  bg: "bg-blue-50 hover:bg-blue-100",   text: "text-blue-700",  border: "border-blue-200" },
    RESOLVED:    { dot: "bg-emerald-500",bg: "bg-emerald-50",                  text: "text-emerald-700",border: "border-emerald-200" },
  };

  const t = themes[status] || themes.PENDING;
  const label = { PENDING: "Pending", IN_PROGRESS: "In Progress", RESOLVED: "Resolved" }[status] || status;

  const handleClick = async () => {
    if (status === "RESOLVED") return;

    try {
      setUpdating(true);
      const token = localStorage.getItem("mapzy_token");
      if (!token) {
        alert("Session expired. Please login again.");
        window.location.href = "/auth";
        return;
      }

      const response = await axios.patch(
        `${import.meta.env.VITE_API_URL || `${import.meta.env.VITE_API_URL || "http://localhost:5001"}`}/api/complaints/${id}`,
        { status: nextStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (onUpdate && typeof onUpdate === "function") {
        onUpdate(response.data);
      }
    } catch (err) {
      console.error("Status update failed:", err);
      let errorMessage = "Failed to update status";
      if (err.response) {
        errorMessage = err.response.data?.message || `Server error: ${err.response.status}`;
      } else if (err.request) {
        errorMessage = "No response from server. Is the backend running?";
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
      className={`badge border ${t.bg} ${t.text} ${t.border}
                  transition-all duration-200
                  ${updating ? "opacity-50 cursor-not-allowed" : ""}
                  ${status === "RESOLVED" ? "cursor-default" : "cursor-pointer hover:shadow-sm active:scale-95"}`}
      title={status === "RESOLVED" ? "Already resolved" : `Click to change to ${nextStatus}`}
    >
      {updating ? (
        <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
        </svg>
      ) : (
        <>
          <span className={`w-2 h-2 rounded-full ${t.dot}`}></span>
          {label}
          {status !== "RESOLVED" && (
            <svg className="w-3 h-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
            </svg>
          )}
        </>
      )}
    </button>
  );
}