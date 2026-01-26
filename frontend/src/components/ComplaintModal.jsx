import { useState } from "react";
import axios from "axios";

export default function ComplaintModal({ lat, lng, onClose }) {
  const [desc, setDesc] = useState("");
  const [severity, setSeverity] = useState(3);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [complaintId, setComplaintId] = useState(null);

  const submit = async () => {
    if (!desc.trim()) {
      setError("Description is required");
      return;
    }

    const form = new FormData();
    form.append("description", desc.trim());
    form.append("severity", severity.toString());
    form.append("lat", lat.toString());
    form.append("lng", lng.toString());
    
    if (image) {
      form.append("image", image);
    }

    try {
      setLoading(true);
      setError("");
      
      const response = await axios.post(
        "http://localhost:5000/api/complaints",
        form,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("mapzy_token")}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Show success with complaint ID
      setComplaintId(response.data.id);
      setSuccess(true);
      
      // Auto-close after 3 seconds
      setTimeout(() => {
        onClose();
      }, 3000);

    } catch (err) {
      console.error("COMPLAINT ERROR:", err.response?.data || err.message);
      
      // Display specific error from backend
      const errorMsg = err.response?.data?.message || 
                      err.response?.data?.error || 
                      "Complaint submission failed. Please try again.";
      setError(errorMsg);
      
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-5 shadow-xl">
        
        {success ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-green-700">Complaint Submitted!</h2>
            <p className="text-gray-600">
              Your complaint has been registered successfully.
            </p>
            {complaintId && (
              <p className="text-sm bg-gray-100 p-2 rounded">
                <span className="font-medium">Complaint ID:</span> {complaintId}
              </p>
            )}
            <p className="text-xs text-gray-500">
              This modal will close automatically...
            </p>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold">Report an Issue</h2>

            <p className="text-xs text-gray-500">
              Location: {lat.toFixed(4)}, {lng.toFixed(4)}
            </p>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="text-sm font-medium block mb-1">
                Description *
              </label>
              <textarea
                className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                rows={3}
                placeholder="Describe the issue (pothole, garbage, water logging, etc.)..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">
                Severity: <span className="text-blue-600">{severity}</span>
                <span className="text-xs text-gray-500 ml-2">
                  ({severity === 1 ? "Low" : severity === 5 ? "Critical" : "Medium"})
                </span>
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Low</span>
                <span>Medium</span>
                <span>High</span>
                <span>Critical</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">
                Upload Photo (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setImage(e.target.files[0])}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Photo helps authorities identify and resolve issues faster
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={submit}
                disabled={loading}
                className={`flex-1 py-2 rounded-lg font-medium ${
                  loading
                    ? "bg-blue-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                } text-white transition`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-4 w-4 mr-2 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                    </svg>
                    Submitting...
                  </span>
                ) : (
                  "Submit Complaint"
                )}
              </button>
              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 bg-gray-100 hover:bg-gray-200 py-2 rounded-lg font-medium transition"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}