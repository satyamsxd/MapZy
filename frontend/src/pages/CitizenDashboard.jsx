import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useState, useEffect } from "react";
import axios from "axios";
import ComplaintModal from "../components/ComplaintModal";
import StatCard from "../components/StatCard";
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
  const [activeTab, setActiveTab] = useState("report");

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
      console.error("Failed to fetch stats:", err);
      setError("Failed to load statistics.");
      setStats({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); }, []);
  const handleComplaintSubmitted = () => { fetchStats(); setPoint(null); };

  const tabs = [
    { key: "report", label: "Report Issues", emoji: "🚨", color: "brand" },
    { key: "plan", label: "Plan Safe Route", emoji: "🧭", color: "emerald" },
  ];

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const statusColors = {
    PENDING:     { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500", ring: "ring-amber-200" },
    IN_PROGRESS: { bg: "bg-blue-50",  text: "text-blue-700",  dot: "bg-blue-500",  ring: "ring-blue-200" },
    RESOLVED:    { bg: "bg-emerald-50",text: "text-emerald-700",dot: "bg-emerald-500",ring: "ring-emerald-200" },
  };
  const sevColors = ["bg-gray-400","bg-emerald-500","bg-amber-500","bg-orange-500","bg-red-500","bg-red-700"];

  return (
    <div className="min-h-screen bg-gray-50/80 flex flex-col">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200/60"
              style={{ boxShadow: "0 1px 0 rgba(0,0,0,0.03)" }}>
        <div className="h-16 px-6 flex items-center justify-between max-w-[1400px] mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-md
                            transition-transform duration-300 hover:scale-105 hover:rotate-3 cursor-pointer">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="text-lg font-bold gradient-text tracking-tight">MapZy</h1>
            <div className="h-5 w-px bg-gray-200 hidden sm:block" />
            <span className="text-xs text-gray-400 font-medium hidden sm:block">
              Citizen Dashboard
            </span>
          </div>

          <div className="flex items-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-gray-400 animate-pulse">
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Syncing...
              </div>
            )}
            {error && <span className="text-xs text-red-500 font-medium">{error}</span>}
            <button
              onClick={() => { localStorage.clear(); window.location.href = "/auth"; }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500
                         hover:text-red-600 hover:bg-red-50 transition-all duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ─── Tab Navigation ─── */}
      <div className="bg-white border-b border-gray-200/60 px-6">
        <div className="max-w-[1400px] mx-auto py-3">
          <div className="relative flex bg-gray-100/80 rounded-2xl p-1.5 max-w-xs border border-gray-200/40">
            {/* Sliding pill */}
            <div
              className="absolute top-1.5 bottom-1.5 rounded-xl transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{
                width: "calc(50% - 6px)",
                left: activeTab === "report" ? "6px" : "calc(50%)",
                background: activeTab === "report"
                  ? "linear-gradient(135deg, #4f46e5, #6366f1)"
                  : "linear-gradient(135deg, #059669, #0d9488)",
                boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
              }}
            />
            {tabs.map(t => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`relative z-10 flex-1 py-2.5 rounded-xl text-sm font-semibold
                           transition-all duration-200 flex items-center justify-center gap-1.5
                           ${activeTab === t.key ? "text-white" : "text-gray-500 hover:text-gray-700"}`}
              >
                <span>{t.emoji}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <main className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full">
        {activeTab === "report" ? (
          <div className="space-y-6 animate-fade-in">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 stagger-children">
              <StatCard title="Total Issues" value={loading ? "..." : stats.total.toString()} color="blue" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>} />
              <StatCard title="Pending" value={loading ? "..." : stats.pending.toString()} color="yellow" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
              <StatCard title="In Progress" value={loading ? "..." : stats.inProgress.toString()} color="violet" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>} />
              <StatCard title="Resolved" value={loading ? "..." : stats.resolved.toString()} color="green" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
            </div>

            {/* Map + Side Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 relative rounded-2xl overflow-hidden border border-gray-200/60 bg-white"
                   style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
                <div className="h-[440px]">
                  <MapContainer center={[28.61, 77.20]} zoom={13} style={{ height: "100%", width: "100%" }} scrollWheelZoom={true}>
                    <TileLayer
                      attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    />
                    <ClickHandler onSelect={setPoint} />
                  </MapContainer>
                </div>
                <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm px-4 py-2.5 rounded-xl shadow-md text-xs z-[1000] border border-gray-200/50
                               flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                  <span><span className="font-bold text-brand-600">Tip:</span> Click on the map to report an issue</span>
                </div>
              </div>

              {/* Side panel */}
              <div className="rounded-2xl bg-white border border-gray-200/60 p-6 space-y-5"
                   style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 tracking-tight">Report an Issue</h2>
                  <p className="text-sm text-gray-500 mt-1">Click anywhere on the map to report:</p>
                </div>
                <ul className="space-y-3">
                  {[
                    { color: "bg-red-500", label: "Potholes & Road Damage", icon: "🕳️" },
                    { color: "bg-amber-500", label: "Garbage Overflow", icon: "🗑️" },
                    { color: "bg-blue-500", label: "Water Logging & Leakage", icon: "💧" },
                    { color: "bg-violet-500", label: "Street Light Issues", icon: "💡" },
                    { color: "bg-emerald-500", label: "Other Civic Issues", icon: "🏙️" },
                  ].map(item => (
                    <li key={item.label}
                        className="flex items-center gap-3 p-2.5 -mx-2 rounded-xl
                                   transition-all duration-200 hover:bg-gray-50 cursor-default group">
                      <div className={`w-8 h-8 rounded-lg ${item.color} bg-opacity-10 flex items-center justify-center text-sm
                                      group-hover:scale-110 transition-transform duration-300`}>
                        {item.icon}
                      </div>
                      <span className="text-sm text-gray-700 font-medium">{item.label}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-gray-100">
                  <div className="space-y-2.5">
                    {[
                      "Severity helps authorities prioritize faster",
                      "Image upload improves resolution speed by 60%",
                      "Average resolution time: 3-7 days",
                    ].map(tip => (
                      <div key={tip} className="flex items-start gap-2 text-xs text-gray-400">
                        <span className="text-brand-400 mt-px shrink-0">💡</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Reports */}
            {complaints.length > 0 && !loading && (
              <div className="rounded-2xl bg-white border border-gray-200/60 overflow-hidden"
                   style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-gray-900 tracking-tight">My Recent Reports</h2>
                    <span className="text-[11px] font-semibold bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full">
                      {complaints.length}
                    </span>
                  </div>
                  <button onClick={fetchStats}
                    className="text-xs text-brand-600 hover:text-brand-800 font-semibold transition-all duration-200
                               flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-brand-50 active:scale-95">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                  </button>
                </div>
                <div className="divide-y divide-gray-100/80 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {complaints.slice(0, 20).map(c => {
                    const sc = statusColors[c.status] || statusColors.PENDING;
                    return (
                      <div key={c.id}
                           className="px-6 py-4 hover:bg-gray-50/60 transition-all duration-200 flex items-start gap-3.5 group cursor-default">
                        <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${sevColors[c.severity] || sevColors[1]}
                                       ring-4 ring-opacity-20 ${sc.ring} transition-all duration-200`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-800 font-medium truncate group-hover:text-gray-900 transition-colors">
                            {c.description || "No description"}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                              {c.status?.replace("_", " ")}
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">Severity {c.severity}/5</span>
                            <span className="text-[10px] text-gray-400">{timeAgo(c.created_at)}</span>
                          </div>
                        </div>
                        <svg className="w-4 h-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                        </svg>
                      </div>
                    );
                  })}
                </div>
                {complaints.length > 20 && (
                  <div className="px-6 py-3 bg-gray-50/80 border-t border-gray-100 text-center">
                    <span className="text-[11px] text-gray-400 font-medium">Showing 20 of {complaints.length} reports</span>
                  </div>
                )}
              </div>
            )}

            {/* FAB */}
            <button
              onClick={() => setPoint({ lat: 28.61, lng: 77.20 })}
              className="fixed bottom-6 right-6 z-50 text-white px-6 py-3.5 rounded-2xl
                         flex items-center gap-2.5
                         transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                         hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(79,70,229,0.4)]
                         active:translate-y-0 active:scale-95
                         group"
              style={{
                background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)",
                boxShadow: "0 8px 24px rgba(79,70,229,0.35), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            >
              <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
              </svg>
              <span className="font-bold text-sm">Report Issue</span>
            </button>

            {point && <ComplaintModal lat={point.lat} lng={point.lng} onClose={handleComplaintSubmitted} />}
          </div>
        ) : (
          /* ─── PLAN SAFE ROUTE TAB ─── */
          <div className="space-y-6 animate-fade-in">
            {/* Hero */}
            <div className="rounded-2xl p-6 border border-emerald-200/60 overflow-hidden relative"
                 style={{ background: "linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 50%, #f0f9ff 100%)" }}>
              <div className="flex items-start gap-4 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shrink-0
                                transition-transform duration-300 hover:scale-110 hover:rotate-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">AI-Powered Safe Route Planning</h2>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    Find the safest route that avoids potholes, garbage, water logging, and other urban issues.
                    Our AI analyzes real-time complaint data to keep your journey smooth.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    {[
                      { dot: "bg-emerald-500", text: "Avoids high-risk areas" },
                      { dot: "bg-blue-500", text: "Uses real-time data" },
                      { dot: "bg-violet-500", text: "Prioritizes safety" },
                    ].map(f => (
                      <span key={f.text} className="inline-flex items-center gap-1.5 text-xs text-gray-500 font-medium
                                                     bg-white/60 px-3 py-1 rounded-full border border-gray-200/40">
                        <span className={`w-1.5 h-1.5 rounded-full ${f.dot}`} />
                        {f.text}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Route Planner */}
            <div className="rounded-2xl overflow-hidden border border-gray-200/60 bg-white"
                 style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
              <div className="h-[600px]">
                <OsrmRoutePlanner />
              </div>
            </div>

            {/* How It Works + Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-gray-200/60 p-6"
                   style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <h3 className="text-lg font-bold text-gray-900 tracking-tight mb-5">How AI Route Planning Works</h3>
                <div className="space-y-4">
                  {[
                    { num: "1", color: "blue", title: "Select Points", desc: "Click on map to choose start and end" },
                    { num: "2", color: "emerald", title: "AI Analysis", desc: "ML algorithm finds safest path" },
                    { num: "3", color: "violet", title: "Route Comparison", desc: "Safe vs fastest with risk scores" },
                  ].map(s => (
                    <div key={s.num} className="flex items-start gap-3 group">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br from-${s.color}-400 to-${s.color}-600
                                      flex items-center justify-center text-white text-sm font-bold shadow-sm shrink-0
                                      transition-transform duration-300 group-hover:scale-110`}>
                        {s.num}
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-gray-800">{s.title}</div>
                        <div className="text-xs text-gray-500">{s.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-gray-200/60 p-6"
                   style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <h3 className="text-lg font-bold text-gray-900 tracking-tight mb-5">Benefits of Safe Routes</h3>
                <div className="space-y-3">
                  {[
                    { color: "emerald", title: "Vehicle Safety", desc: "Reduces wear from potholes", icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" },
                    { color: "blue", title: "Personal Safety", desc: "Avoids flooded & garbage zones", icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" },
                    { color: "violet", title: "Time Efficiency", desc: "Avoids road repair traffic", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
                  ].map(b => (
                    <div key={b.title}
                         className={`flex items-center p-3.5 bg-${b.color}-50/60 rounded-xl
                                    transition-all duration-200 hover:bg-${b.color}-50 hover:-translate-x-0.5 group cursor-default`}>
                      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br from-${b.color}-400 to-${b.color}-600
                                      flex items-center justify-center text-white shadow-sm mr-3.5 shrink-0
                                      group-hover:scale-110 transition-transform duration-300`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={b.icon} />
                        </svg>
                      </div>
                      <div>
                        <div className={`font-semibold text-sm text-${b.color}-800`}>{b.title}</div>
                        <div className={`text-xs text-${b.color}-600`}>{b.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Back */}
            <div className="text-center">
              <button onClick={() => setActiveTab("report")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold
                           text-brand-600 hover:text-brand-800 hover:bg-brand-50
                           transition-all duration-200 active:scale-95">
                <svg className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Issue Reporting
              </button>
            </div>
          </div>
        )}
      </main>

      <AiChatbot />
    </div>
  );
}
