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
      setLoading(true);
      setError("");
      const token = localStorage.getItem("mapzy_token");
      if (!token) throw new Error("Not authenticated");

      const response = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000 },
      });

      const data = response.data;
      setComplaints(data);
      setStats({
        total: data.length,
        pending: data.filter((c) => c.status === "PENDING").length,
        inProgress: data.filter((c) => c.status === "IN_PROGRESS").length,
        resolved: data.filter((c) => c.status === "RESOLVED").length,
      });
    } catch (err) {
      console.error("Failed to fetch stats:", err);
      setError("Failed to load statistics.");
      setStats({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const handleComplaintSubmitted = () => { fetchStats(); setPoint(null); };

  const tabs = [
    { key: "report", label: "Report Issues", emoji: "🚨", activeColor: "from-brand-600 to-brand-700" },
    { key: "plan", label: "Plan Safe Route", emoji: "🧭", activeColor: "from-emerald-600 to-teal-600" },
  ];

  return (
    <div className="min-h-screen bg-gray-50/80 flex flex-col">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200/60">
        <div className="h-16 px-6 flex items-center justify-between max-w-[1400px] mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="text-lg font-bold gradient-text">MapZy</h1>
            <div className="h-5 w-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium hidden sm:block">
              {activeTab === "report" ? "Report Issues" : "Plan Safe Routes"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Loading...
              </div>
            )}
            {error && <span className="text-xs text-red-500">{error}</span>}
            <button
              onClick={() => { localStorage.clear(); window.location.href = "/auth"; }}
              className="btn-ghost text-xs text-gray-500 hover:text-red-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ─── Tab Navigation ─── */}
      <div className="bg-white border-b border-gray-200/60 shadow-sm px-6">
        <div className="max-w-[1400px] mx-auto py-3">
          <div className="flex bg-gray-100 rounded-xl p-1 max-w-xs">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-1.5
                  ${activeTab === t.key
                    ? `bg-gradient-to-r ${t.activeColor} text-white shadow-md`
                    : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                <span>{t.emoji}</span>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <main className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full animate-fade-in">
        {/* ─── REPORT TAB ─── */}
        {activeTab === "report" ? (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard title="Total Issues" value={loading ? "..." : stats.total.toString()} color="blue" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>} />
              <StatCard title="Pending" value={loading ? "..." : stats.pending.toString()} color="yellow" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
              <StatCard title="In Progress" value={loading ? "..." : stats.inProgress.toString()} color="violet" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>} />
              <StatCard title="Resolved" value={loading ? "..." : stats.resolved.toString()} color="green" loading={loading}
                icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
            </div>

            {/* Map + Side */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 relative card overflow-hidden">
                <div className="h-[420px]">
                  <MapContainer center={[28.61, 77.20]} zoom={13} style={{ height: "100%", width: "100%" }} scrollWheelZoom={true}>
                    <TileLayer
                      attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    />
                    <ClickHandler onSelect={setPoint} />
                  </MapContainer>
                </div>
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-xl shadow-sm text-xs z-[1000] border border-gray-200/50">
                  <span className="font-semibold text-brand-600">Tip:</span> Click anywhere on map to report an issue
                </div>
              </div>

              <div className="card p-5 space-y-4">
                <h2 className="section-title">Report an Issue</h2>
                <p className="text-sm text-gray-500">Click anywhere on the map to report:</p>
                <ul className="text-sm text-gray-600 space-y-2.5">
                  {[
                    { color: "bg-red-500", label: "Potholes & Road Damage" },
                    { color: "bg-amber-500", label: "Garbage Overflow" },
                    { color: "bg-blue-500", label: "Water Logging & Leakage" },
                    { color: "bg-violet-500", label: "Street Light Issues" },
                    { color: "bg-emerald-500", label: "Other Civic Issues" },
                  ].map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                      {item.label}
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-gray-100">
                  <div className="text-xs text-gray-400 space-y-2">
                    {["Severity helps authorities prioritize faster", "Image upload improves resolution speed by 60%", "Average resolution time: 3-7 days"].map((tip) => (
                      <div key={tip} className="flex items-start gap-2">
                        <span className="text-brand-400 mt-px">💡</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Reports */}
            {complaints.length > 0 && !loading && (
              <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="section-title">My Recent Reports</h2>
                  <button onClick={fetchStats} className="text-xs text-brand-600 hover:text-brand-800 font-semibold transition-colors flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                  </button>
                </div>
                <div className="divide-y divide-gray-100 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {complaints.slice(0, 20).map((c) => {
                    const statusColors = {
                      PENDING: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
                      IN_PROGRESS: { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" },
                      RESOLVED: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
                    };
                    const sevColors = ["bg-gray-400", "bg-emerald-500", "bg-amber-500", "bg-orange-500", "bg-red-500", "bg-red-700"];
                    const sc = statusColors[c.status] || statusColors.PENDING;
                    const timeAgo = (date) => {
                      const diff = Date.now() - new Date(date).getTime();
                      const mins = Math.floor(diff / 60000);
                      if (mins < 60) return `${mins}m ago`;
                      const hrs = Math.floor(mins / 60);
                      if (hrs < 24) return `${hrs}h ago`;
                      const days = Math.floor(hrs / 24);
                      return `${days}d ago`;
                    };
                    return (
                      <div key={c.id} className="px-5 py-3.5 hover:bg-gray-50/60 transition-colors flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${sevColors[c.severity] || sevColors[1]}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-800 font-medium truncate">{c.description || "No description"}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                              {c.status?.replace("_", " ")}
                            </span>
                            <span className="text-[10px] text-gray-400">Sev {c.severity}/5</span>
                            <span className="text-[10px] text-gray-400">{timeAgo(c.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {complaints.length > 20 && (
                  <div className="px-5 py-2.5 bg-gray-50 border-t border-gray-100 text-center">
                    <span className="text-[11px] text-gray-400">Showing 20 of {complaints.length} reports</span>
                  </div>
                )}
              </div>
            )}

            {/* FAB */}
            <button
              onClick={() => setPoint({ lat: 28.61, lng: 77.20 })}
              className="fixed bottom-6 right-6 bg-gradient-to-r from-brand-600 to-brand-700
                        text-white px-6 py-3.5 rounded-2xl shadow-elevated
                        hover:shadow-lg hover:scale-[1.02]
                        transition-all duration-200 flex items-center gap-2.5 z-50
                        active:scale-[0.98]"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
              </svg>
              <span className="font-bold text-sm">Report Issue</span>
            </button>

            {point && <ComplaintModal lat={point.lat} lng={point.lng} onClose={handleComplaintSubmitted} />}
          </div>
        ) : (
          /* ─── PLAN SAFE ROUTE TAB ─── */
          <div className="space-y-6">
            {/* Hero */}
            <div className="card p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200/50">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md flex-shrink-0">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-1">🧭 AI-Powered Safe Route Planning</h2>
                  <p className="text-gray-600 text-sm">
                    Find the safest route that avoids potholes, garbage, water logging, and other urban issues.
                    Our AI analyzes real-time complaint data to keep your journey smooth and safe.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">
                    {[
                      { dot: "bg-emerald-500", text: "Avoids high-risk areas" },
                      { dot: "bg-blue-500", text: "Uses real-time data" },
                      { dot: "bg-violet-500", text: "Prioritizes safety" },
                    ].map((f) => (
                      <div key={f.text} className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${f.dot}`} />
                        {f.text}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Route Planner */}
            <div className="card overflow-hidden border border-gray-100">
              <div className="h-[600px]">
                <OsrmRoutePlanner />
              </div>
            </div>

            {/* How It Works + Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card p-5">
                <h3 className="section-title mb-4">How AI Route Planning Works</h3>
                <div className="space-y-4">
                  {[
                    { num: "1", color: "blue", title: "Select Points", desc: "Click on map to choose start and end" },
                    { num: "2", color: "emerald", title: "AI Analysis", desc: "ML algorithm finds safest path" },
                    { num: "3", color: "violet", title: "Route Comparison", desc: "Safe vs fastest with risk scores" },
                  ].map((s) => (
                    <div key={s.num} className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br from-${s.color}-400 to-${s.color}-600 flex items-center justify-center text-white text-sm font-bold shadow-sm flex-shrink-0`}>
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

              <div className="card p-5">
                <h3 className="section-title mb-4">Benefits of Safe Routes</h3>
                <div className="space-y-3">
                  {[
                    { color: "emerald", title: "Vehicle Safety", desc: "Reduces wear from potholes", icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" },
                    { color: "blue", title: "Personal Safety", desc: "Avoids flooded & garbage zones", icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" },
                    { color: "violet", title: "Time Efficiency", desc: "Avoids road repair traffic", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
                  ].map((b) => (
                    <div key={b.title} className={`flex items-center p-3 bg-${b.color}-50/60 rounded-xl`}>
                      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br from-${b.color}-400 to-${b.color}-600 flex items-center justify-center text-white shadow-sm mr-3 flex-shrink-0`}>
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

            {/* Back to report */}
            <div className="text-center">
              <button
                onClick={() => setActiveTab("report")}
                className="btn-ghost text-brand-600 hover:text-brand-800 font-semibold inline-flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Issue Reporting
              </button>
            </div>
          </div>
        )}
      </main>

      {/* AI Chatbot */}
      <AiChatbot />
    </div>
  );
}
