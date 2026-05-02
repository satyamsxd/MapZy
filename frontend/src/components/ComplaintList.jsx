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

  const fetchComplaints = async () => {
    try {
      setLoading(true); setError("");
      const token = localStorage.getItem("mapzy_token");
      if (!token) throw new Error("Not authenticated");
      const params = { limit: 50, ...(filters.severity && { severity: filters.severity }), ...(filters.status && { status: filters.status }) };
      const response = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        { headers: { Authorization: `Bearer ${token}` }, params });
      setComplaints(response.data);
    } catch (err) {
      setError("Failed to load complaints.");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchComplaints(); }, [filters]);

  useEffect(() => {
    socket.connect();
    socket.on("new_complaint", (event) => {
      if (event.type === "NEW_COMPLAINT") setComplaints(prev => [event.payload, ...prev]);
      if (event.type === "STATUS_UPDATE") setComplaints(prev => prev.map(c => c.id === event.payload.id ? event.payload : c));
    });
    return () => socket.disconnect();
  }, []);

  const handleStatusUpdate = (updatedComplaint) => {
    setComplaints(prev => prev.map(c => c.id === updatedComplaint.id ? updatedComplaint : c));
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const getSeverityInfo = (severity) => {
    const map = {
      1: { label: "Low", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
      2: { label: "Medium", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
      3: { label: "Medium", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
      4: { label: "High", bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", dot: "bg-orange-500" },
      5: { label: "Critical", bg: "bg-red-50", text: "text-red-700", border: "border-red-200", dot: "bg-red-500" },
    };
    return map[severity] || map[1];
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100/80 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h2 className="font-extrabold text-sm text-gray-800">Complaints</h2>
          {complaints.length > 0 && (
            <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-lg">{complaints.length}</span>
          )}
        </div>
        <button onClick={fetchComplaints}
          className="flex items-center gap-1 text-[10px] font-bold text-brand-600 bg-brand-50 hover:bg-brand-100
                     px-2.5 py-1.5 rounded-lg transition-all duration-200 active:scale-95">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-brand-200 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-[11px] text-gray-400 font-medium">Loading...</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">{error}</p>
            <button onClick={fetchComplaints}
              className="mt-3 text-xs font-bold text-brand-600 bg-brand-50 px-4 py-2 rounded-xl hover:bg-brand-100 transition-all active:scale-95">
              Retry
            </button>
          </div>
        </div>
      ) : complaints.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">📭</span>
            </div>
            <p className="text-sm font-bold text-gray-700">No complaints found</p>
            <p className="text-[11px] text-gray-400 mt-1">Try changing filters</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto">
            {complaints.map((c, idx) => {
              const sev = getSeverityInfo(c.severity);
              return (
                <div key={c.id}
                  className={`px-5 py-3.5 border-b border-gray-50 hover:bg-gradient-to-r hover:from-brand-50/30 hover:to-transparent
                             cursor-pointer transition-all duration-200 group
                             ${selectedComplaint?.id === c.id ? 'bg-brand-50/40 border-l-2 border-l-brand-400' : ''}`}
                  onClick={() => setSelectedComplaint(c)}>
                  <div className="flex items-start gap-3">
                    {/* Severity dot */}
                    <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${sev.dot} ring-4 ring-opacity-10 ring-gray-300`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-gray-800 truncate group-hover:text-brand-700 transition-colors">
                        {c.description || "No description"}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${sev.bg} ${sev.text} border ${sev.border}`}>
                          Sev {c.severity}
                        </span>
                        <span className="text-[10px] text-gray-400">{formatDate(c.created_at)}</span>
                        {c.user_name && <span className="text-[10px] text-gray-300">• {c.user_name}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 ml-1">
                      <StatusBadge id={c.id} status={c.status} onUpdate={handleStatusUpdate} />
                    </div>
                  </div>
                  {c.image_url && (
                    <div className="mt-2 ml-5.5">
                      <div className="w-12 h-12 bg-gray-100 rounded-xl border border-gray-200 overflow-hidden">
                        <img src={`${import.meta.env.VITE_API_URL || "http://localhost:5001"}${c.image_url}`}
                          alt="Complaint" className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Complaint Details Modal */}
          {selectedComplaint && (
            <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                 onClick={(e) => { if (e.target === e.currentTarget) setSelectedComplaint(null); }}>
              <div className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden animate-scale-in"
                   style={{ boxShadow: "0 25px 60px rgba(0,0,0,0.2)" }}>
                {/* Modal Header */}
                <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-start"
                     style={{ background: "linear-gradient(135deg, #fafafa 0%, #f0f0ff 100%)" }}>
                  <div>
                    <h3 className="text-lg font-extrabold text-gray-900">Complaint Details</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">ID: {selectedComplaint.id}</p>
                  </div>
                  <button onClick={() => setSelectedComplaint(null)}
                    className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center
                               transition-all duration-200 hover:rotate-90 active:scale-90">
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="p-6 overflow-y-auto max-h-[60vh] space-y-5">
                  <div className="p-4 bg-gray-50 rounded-2xl">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Description</label>
                    <p className="text-sm text-gray-800 mt-1 font-medium">{selectedComplaint.description || "No description"}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Severity</label>
                      <div className="mt-2">
                        <span className={`text-xs font-bold px-3 py-1.5 rounded-xl ${getSeverityInfo(selectedComplaint.severity).bg} ${getSeverityInfo(selectedComplaint.severity).text} border ${getSeverityInfo(selectedComplaint.severity).border}`}>
                          Level {selectedComplaint.severity} ({getSeverityInfo(selectedComplaint.severity).label})
                        </span>
                      </div>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Status</label>
                      <div className="mt-2">
                        <StatusBadge id={selectedComplaint.id} status={selectedComplaint.status}
                          onUpdate={(updated) => { handleStatusUpdate(updated); setSelectedComplaint(updated); }} />
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Location</label>
                      <p className="text-sm text-gray-800 mt-1 font-medium">
                        {selectedComplaint.lat?.toFixed(5)}, {selectedComplaint.lng?.toFixed(5)}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reported</label>
                      <p className="text-sm text-gray-800 mt-1 font-medium">{formatDate(selectedComplaint.created_at)}</p>
                    </div>
                  </div>
                  {selectedComplaint.user_name && (
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reported By</label>
                      <p className="text-sm text-gray-800 mt-1 font-medium">
                        {selectedComplaint.user_name}
                        {selectedComplaint.user_email && <span className="text-gray-400 ml-1">({selectedComplaint.user_email})</span>}
                      </p>
                    </div>
                  )}
                  {selectedComplaint.image_url && (
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Image</label>
                      <img src={`${import.meta.env.VITE_API_URL || "http://localhost:5001"}${selectedComplaint.image_url}`}
                        alt="Complaint" className="mt-2 max-w-full max-h-64 rounded-2xl border border-gray-200"
                        onError={(e) => { e.target.style.display = 'none'; }} />
                    </div>
                  )}
                </div>
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
                  <button onClick={() => setSelectedComplaint(null)}
                    className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 font-semibold rounded-xl hover:bg-gray-100 transition-all">
                    Close
                  </button>
                  <button onClick={async () => {
                    const notes = prompt("Add resolution notes:");
                    if (!notes?.trim()) return;
                    try {
                      const token = localStorage.getItem("mapzy_token");
                      const res = await axios.post(
                        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints/${selectedComplaint.id}/notes`,
                        { notes }, { headers: { Authorization: `Bearer ${token}` } });
                      handleStatusUpdate(res.data); setSelectedComplaint(res.data);
                      alert("✅ Notes added");
                    } catch (err) { alert("Failed: " + (err.response?.data?.message || err.message)); }
                  }}
                    className="px-5 py-2 text-sm font-bold text-white rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                    style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 4px 12px rgba(79,70,229,0.3)" }}>
                    Add Notes
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}