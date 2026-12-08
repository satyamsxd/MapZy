import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useState, useEffect } from "react";
import axios from "axios";
import ComplaintModal from "../components/ComplaintModal";
import OsrmRoutePlanner from "../ai_components/OsrmRoutePlanner";
import AiChatbot from "../components/AiChatbot";

function ClickHandler({ onSelect }) {
  useMapEvents({ click(e) { onSelect(e.latlng); } });
  return null;
}

export default function CitizenDashboard() {
  const [point, setPoint] = useState(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState("report");
  const [showComplaints, setShowComplaints] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const fetchStats = async () => {
    try {
      setLoading(true); setError("");
      const token = localStorage.getItem("mapzy_token");
      if (!token) throw new Error("Not authenticated");
      const response = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`, {
        headers: { Authorization: `Bearer ${token}` }, params: { limit: 1000 },
      });
      const data = response.data;
      setComplaints(data);
      setStats({
        total: data.length,
        pending: data.filter(c => c.status === "PENDING").length,
        inProgress: data.filter(c => c.status === "IN_PROGRESS").length,
        resolved: data.filter(c => c.status === "RESOLVED").length,
      });
    } catch (err) {
      setError("Failed to load.");
      setStats({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); }, []);
  const handleComplaintSubmitted = () => { fetchStats(); setPoint(null); };

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const statusColor = {
    PENDING: { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" },
    IN_PROGRESS: { bg: "bg-blue-100", text: "text-blue-700", dot: "bg-blue-500" },
    RESOLVED: { bg: "bg-emerald-100", text: "text-emerald-700", dot: "bg-emerald-500" },
  };

  const resolvedPct = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  const navItems = [
    { key: "report", icon: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z", label: "Report" },
    { key: "route", icon: "M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7", label: "Routes" },
    { key: "history", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", label: "History" },
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100">
      {/* ─── Left Sidebar ─── */}
      <aside className={`${sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'} bg-white border-r border-gray-200/80 flex flex-col shrink-0
                         transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] z-30 relative`}
             style={{ boxShadow: "2px 0 8px rgba(0,0,0,0.03)" }}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shrink-0
                          transition-all duration-300 hover:scale-110 hover:rotate-6 cursor-pointer">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div className="ml-3 overflow-hidden">
              <h1 className="text-base font-extrabold gradient-text tracking-tight">MapZy</h1>
              <p className="text-[9px] text-gray-400 font-semibold -mt-0.5">Citizen Portal</p>
            </div>
          )}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(item => (
            <button key={item.key}
              onClick={() => { setActiveView(item.key === "history" ? "report" : item.key); if (item.key === "history") setShowComplaints(true); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold
                          transition-all duration-200
                          ${(activeView === item.key || (item.key === "history" && showComplaints))
                            ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                            : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                          }`}>
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={item.icon} />
              </svg>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Stats Summary (sidebar) */}
        {!sidebarCollapsed && (
          <div className="px-4 py-4 border-t border-gray-100 space-y-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Overview</p>
            <div className="space-y-2">
              {[
                { label: "Total", value: stats.total, color: "bg-indigo-500" },
                { label: "Pending", value: stats.pending, color: "bg-amber-500" },
                { label: "Progress", value: stats.inProgress, color: "bg-blue-500" },
                { label: "Resolved", value: stats.resolved, color: "bg-emerald-500" },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${s.color}`} />
                    <span className="text-xs text-gray-500 font-medium">{s.label}</span>
                  </div>
                  <span className="text-xs font-extrabold text-gray-800">{loading ? "..." : s.value}</span>
                </div>
              ))}
            </div>
            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-gray-400 font-semibold">Resolution</span>
                <span className="font-extrabold text-emerald-600">{resolvedPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all duration-1000"
                     style={{ width: `${resolvedPct}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* Collapse toggle */}
        <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="h-10 border-t border-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
          <svg className={`w-4 h-4 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>

        {/* Logout */}
        <div className="px-3 py-3 border-t border-gray-100">
          <button onClick={() => { localStorage.clear(); window.location.href = "/auth"; }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-gray-400
                       hover:text-red-600 hover:bg-red-50 transition-all duration-200 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* ─── Main Area ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 bg-white/90 backdrop-blur-xl border-b border-gray-200/60 px-5 flex items-center justify-between shrink-0 z-20"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.03)" }}>
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-extrabold text-gray-800">
              {activeView === "report" ? "🚨 Report Issues" : "🧭 Safe Route Planner"}
            </h2>
            {activeView === "report" && (
              <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg hidden sm:inline">
                Click map to report
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveView(activeView === "report" ? "route" : "report")}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold
                         bg-indigo-50 text-indigo-600 hover:bg-indigo-100
                         transition-all duration-200 active:scale-95 hover:-translate-y-0.5">
              {activeView === "report" ? "🧭 Plan Route" : "🚨 Report Issue"}
            </button>
            <button onClick={fetchStats}
              className="w-9 h-9 rounded-xl bg-gray-50 hover:bg-gray-100 flex items-center justify-center
                         transition-all duration-200 active:scale-90 text-gray-400 hover:text-gray-600">
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 relative overflow-hidden">
          {activeView === "report" ? (
            <>
              {/* Full-bleed Map */}
              <div className="absolute inset-0">
                <MapContainer center={[28.61, 77.20]} zoom={13} style={{ height: "100%", width: "100%" }} scrollWheelZoom={true} zoomControl={false}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <ClickHandler onSelect={setPoint} />
                </MapContainer>
              </div>

              {/* Floating Stat Pills - top */}
              <div className="absolute top-4 left-4 right-4 z-[500] flex gap-2 flex-wrap">
                {[
                  { label: "Total", value: stats.total, color: "from-indigo-500 to-violet-600" },
                  { label: "Pending", value: stats.pending, color: "from-amber-400 to-orange-500" },
                  { label: "In Progress", value: stats.inProgress, color: "from-blue-400 to-blue-600" },
                  { label: "Resolved", value: stats.resolved, color: "from-emerald-400 to-emerald-600" },
                ].map(s => (
                  <div key={s.label}
                       className="bg-white/95 backdrop-blur-md rounded-2xl px-4 py-2.5 flex items-center gap-3
                                  border border-white/50 transition-all duration-200 hover:-translate-y-0.5 cursor-default"
                       style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center shadow-sm`}>
                      <span className="text-white text-xs font-extrabold">{loading ? "•" : s.value}</span>
                    </div>
                    <span className="text-[11px] font-bold text-gray-600 hidden sm:inline">{s.label}</span>
                  </div>
                ))}
              </div>

              {/* Floating Report Panel - right */}
              <div className="absolute top-20 right-4 z-[500] w-[280px] hidden lg:block">
                <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-5 border border-white/50 space-y-4"
                     style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.10)" }}>
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">Report an Issue</h3>
                    <p className="text-[10px] text-gray-400 mt-0.5">Click anywhere on the map</p>
                  </div>
                  <div className="space-y-1.5">
                    {[
                      { icon: "🕳️", label: "Potholes", bg: "bg-red-50" },
                      { icon: "🗑️", label: "Garbage", bg: "bg-amber-50" },
                      { icon: "💧", label: "Water Logging", bg: "bg-blue-50" },
                      { icon: "💡", label: "Street Lights", bg: "bg-violet-50" },
                      { icon: "🏙️", label: "Other Issues", bg: "bg-emerald-50" },
                    ].map(item => (
                      <div key={item.label} className={`flex items-center gap-2.5 px-3 py-2 rounded-xl ${item.bg}
                                                        transition-all duration-200 hover:translate-x-1 cursor-default group`}>
                        <span className="text-base group-hover:scale-125 transition-transform duration-300">{item.icon}</span>
                        <span className="text-xs font-semibold text-gray-700">{item.label}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setPoint({ lat: 28.61, lng: 77.20 })}
                    className="w-full py-3 rounded-xl text-sm font-bold text-white
                               transition-all duration-300 hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 4px 16px rgba(79,70,229,0.3)" }}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                    </svg>
                    Quick Report
                  </button>
                </div>
              </div>

              {/* Floating Complaints Panel - bottom */}
              <div className={`absolute bottom-0 left-0 right-0 z-[500] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                              ${showComplaints ? 'translate-y-0' : 'translate-y-[calc(100%-52px)]'}`}>
                <div className="bg-white/98 backdrop-blur-xl rounded-t-3xl border-t border-gray-200/80 max-h-[60vh] flex flex-col"
                     style={{ boxShadow: "0 -8px 32px rgba(0,0,0,0.08)" }}>
                  {/* Handle */}
                  <button onClick={() => setShowComplaints(!showComplaints)}
                    className="w-full pt-3 pb-2 px-5 flex items-center justify-between cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-1 bg-gray-300 rounded-full group-hover:bg-gray-400 transition-colors mx-auto" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-gray-700">My Reports</span>
                      <span className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-lg">{complaints.length}</span>
                    </div>
                    <svg className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${showComplaints ? 'rotate-180' : ''}`}
                         fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>

                  {/* Complaints list */}
                  <div className="overflow-y-auto px-4 pb-4 divide-y divide-gray-100/80">
                    {complaints.slice(0, 15).map(c => {
                      const sc = statusColor[c.status] || statusColor.PENDING;
                      return (
                        <div key={c.id} className="py-3 flex items-center gap-3 group cursor-default hover:bg-gray-50/50 -mx-2 px-2 rounded-xl transition-all">
                          <div className={`w-2 h-2 rounded-full ${sc.dot} shrink-0`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">{c.description || "No description"}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${sc.bg} ${sc.text}`}>
                                {c.status?.replace("_"," ")}
                              </span>
                              <span className="text-[9px] text-gray-400">{timeAgo(c.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {complaints.length === 0 && !loading && (
                      <div className="py-8 text-center text-xs text-gray-400">No reports yet</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile FAB */}
              <button onClick={() => setPoint({ lat: 28.61, lng: 77.20 })}
                className="absolute bottom-16 right-4 z-[500] lg:hidden w-14 h-14 rounded-2xl text-white
                           flex items-center justify-center group
                           transition-all duration-300 hover:scale-110 active:scale-95"
                style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 8px 24px rgba(79,70,229,0.4)" }}>
                <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                </svg>
              </button>

              {point && <ComplaintModal lat={point.lat} lng={point.lng} onClose={handleComplaintSubmitted} />}
            </>
          ) : (
            /* ─── Route Planner ─── */
            <div className="h-full flex flex-col">
              {/* Route hero banner */}
              <div className="px-5 py-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100/80 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md
                                  transition-all duration-300 hover:scale-110 hover:rotate-6">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">AI Safe Route Planning</h3>
                    <p className="text-[10px] text-gray-500">Avoids hazards using real-time complaint data</p>
                  </div>
                  <div className="ml-auto flex gap-2 hidden sm:flex">
                    {["Avoids hazards", "Real-time", "AI-powered"].map(t => (
                      <span key={t} className="text-[9px] font-bold bg-white/80 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-200/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {/* Route map */}
              <div className="flex-1"><OsrmRoutePlanner /></div>
            </div>
          )}
        </div>
      </div>

      <AiChatbot />
    </div>
  );
}
