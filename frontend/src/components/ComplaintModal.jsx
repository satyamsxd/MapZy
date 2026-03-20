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

  const severityLabels = ["", "Low", "Mild", "Medium", "High", "Critical"];
  const severityColors = ["", "text-green-600", "text-blue-600", "text-amber-600", "text-orange-600", "text-red-600"];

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
    if (image) form.append("image", image);

    try {
      setLoading(true);
      setError("");

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        form,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("mapzy_token")}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setComplaintId(response.data.id);
      setSuccess(true);
      setTimeout(() => onClose(), 3000);
    } catch (err) {
      console.error("COMPLAINT ERROR:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Complaint submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-elevated animate-scale-in overflow-hidden">
        {success ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-green-500 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900">Complaint Submitted!</h2>
            <p className="text-gray-500 text-sm">Your complaint has been registered successfully.</p>
            {complaintId && (
              <div className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 px-4 py-2 rounded-xl text-sm">
                <span className="text-gray-500">ID:</span>
                <span className="font-bold text-gray-900">{complaintId}</span>
              </div>
            )}
            <p className="text-xs text-gray-400">Auto-closing in a moment...</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Report an Issue</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    📍 {lat.toFixed(4)}, {lng.toFixed(4)}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  {error}
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Description *
                </label>
                <textarea
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Describe the issue (pothole, garbage, water logging, etc.)..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
              </div>

              {/* Severity */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Severity:{" "}
                  <span className={`${severityColors[severity]} font-bold`}>
                    {severity} — {severityLabels[severity]}
                  </span>
                </label>
                <input
                  type="range"
                  min="1" max="5"
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                  className="w-full h-2 bg-gradient-to-r from-green-300 via-amber-300 to-red-400 rounded-full appearance-none cursor-pointer
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                            [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white
                            [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand-500
                            [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-gray-400 mt-1 font-medium">
                  <span>Low</span><span>Mild</span><span>Medium</span><span>High</span><span>Critical</span>
                </div>
              </div>

              {/* Image */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setImage(e.target.files[0])}
                  className="w-full text-sm text-gray-500
                            file:mr-4 file:py-2.5 file:px-4
                            file:rounded-xl file:border-0
                            file:text-sm file:font-semibold
                            file:bg-brand-50 file:text-brand-700
                            hover:file:bg-brand-100
                            file:cursor-pointer file:transition-colors"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={submit}
                  disabled={loading}
                  className={`btn-primary flex-1 py-3 ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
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
                  className="btn-secondary flex-1 py-3"
                >
                  Cancel
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}