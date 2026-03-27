import { useState } from "react";
import axios from "axios";

export default function ComplaintModal({ lat, lng, onClose }) {
  const [desc, setDesc] = useState("");
  const [severity, setSeverity] = useState(3);
  const [image, setImage] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [complaintId, setComplaintId] = useState(null);

  const severityLabels = ["", "Low", "Mild", "Medium", "High", "Critical"];
  const severityColors = ["", "text-emerald-600", "text-blue-600", "text-amber-600", "text-orange-600", "text-red-600"];
  const severityBg = ["", "bg-emerald-500", "bg-blue-500", "bg-amber-500", "bg-orange-500", "bg-red-500"];

  const submit = async () => {
    if (!desc.trim()) { setError("Description is required"); return; }
    const form = new FormData();
    form.append("description", desc.trim());
    form.append("severity", severity.toString());
    form.append("lat", lat.toString());
    form.append("lng", lng.toString());
    if (image) form.append("image", image);
    try {
      setLoading(true); setError("");
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`, form,
        { headers: { Authorization: `Bearer ${localStorage.getItem("mapzy_token")}`, "Content-Type": "multipart/form-data" } }
      );
      setComplaintId(response.data.id);
      setSuccess(true);
      setTimeout(() => onClose(), 3000);
    } catch (err) {
      console.error("COMPLAINT ERROR:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Complaint submission failed. Please try again.");
    } finally { setLoading(false); }
  };

  const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === "dragenter" || e.type === "dragover"); };
  const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files?.[0]) setImage(e.dataTransfer.files[0]); };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-fade-in"
         onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" />

      {/* Modal */}
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-elevated animate-bounce-in overflow-hidden"
           onClick={e => e.stopPropagation()}>

        {success ? (
          /* ── Success State ── */
          <div className="p-10 text-center space-y-5">
            <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-green-500 rounded-3xl flex items-center justify-center mx-auto shadow-lg
                            animate-bounce-in">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Complaint Submitted!</h2>
            <p className="text-gray-500 text-sm">Your complaint has been registered and will be addressed shortly.</p>
            {complaintId && (
              <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-5 py-2.5 rounded-2xl text-sm">
                <span className="text-emerald-600 font-medium">Complaint ID:</span>
                <span className="font-bold text-emerald-800">#{complaintId}</span>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
              <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Auto-closing...
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-7 pt-7 pb-5 border-b border-gray-100/80">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">Report an Issue</h2>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-lg">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      {lat.toFixed(4)}, {lng.toFixed(4)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-600
                             transition-all duration-200 hover:rotate-90 active:scale-90"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-7 space-y-5">
              {error && (
                <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm animate-scale-in">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Description *
                </label>
                <textarea
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Describe the issue — pothole, garbage, water logging, etc."
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                />
              </div>

              {/* Severity */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Severity:{" "}
                  <span className={`${severityColors[severity]} font-extrabold text-xs`}>
                    {severity} — {severityLabels[severity]}
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="range" min="1" max="5" value={severity}
                    onChange={e => setSeverity(Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer
                              bg-gradient-to-r from-emerald-300 via-amber-300 to-red-400
                              [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6
                              [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white
                              [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand-500
                              [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer
                              [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:duration-200
                              [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:hover:shadow-lg"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-2 font-semibold">
                  {severityLabels.slice(1).map((l, i) => (
                    <span key={l} className={severity === i + 1 ? `${severityColors[i+1]} font-bold` : ""}>{l}</span>
                  ))}
                </div>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Photo (Optional)
                </label>
                <div
                  onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
                  className={`relative border-2 border-dashed rounded-2xl p-6 text-center
                             transition-all duration-200
                             ${dragActive ? "border-brand-400 bg-brand-50/50" : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"}
                             ${image ? "border-emerald-300 bg-emerald-50/30" : ""}`}
                >
                  {image ? (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div className="text-left flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{image.name}</p>
                        <p className="text-[11px] text-gray-400">{(image.size / 1024).toFixed(0)} KB</p>
                      </div>
                      <button onClick={() => setImage(null)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <>
                      <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-sm text-gray-500 font-medium">Drag & drop or <span className="text-brand-600 font-semibold">browse</span></p>
                      <p className="text-[11px] text-gray-400 mt-0.5">Photos improve resolution by ~60%</p>
                      <input type="file" accept="image/*" capture="environment"
                             onChange={e => setImage(e.target.files[0])}
                             className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    </>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button onClick={submit} disabled={loading}
                  className={`btn-primary flex-1 py-3.5 text-sm ${loading ? "opacity-60 cursor-not-allowed" : ""}`}>
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </span>
                  ) : "Submit Complaint"}
                </button>
                <button onClick={onClose} disabled={loading} className="btn-secondary flex-1 py-3.5 text-sm">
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