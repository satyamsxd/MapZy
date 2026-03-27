import React, { useState, useEffect } from "react";
import axios from "axios";
import AdminHeatmap from "../components/AdminHeatmap";
import ClusterHeatmap from "../ai_components/ClusterHeatmap";
import ComplaintList from "../components/ComplaintList";
import AiHotspots from "../ai_components/AiHotspots";
import HotspotPanel from "../ai_components/HotspotPanel";
import StatCard from "../components/StatCard";
import Leaderboard from "../components/Leaderboard";
import AiChatbot from "../components/AiChatbot";

export default function AdminDashboard() {
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [highPriority, setHighPriority] = useState(0);
  const [slaBreached, setSlaBreached] = useState(0);
  const [avgResolutionTime, setAvgResolutionTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("heatmap");
  const [filters, setFilters] = useState({ severity: "", status: "", dateRange: "7d" });

  const fetchAdminStats = async () => {
    try {
      setLoading(true); setError("");
      const token = localStorage.getItem("mapzy_token");
      if (!token) throw new Error("Not authenticated");
      const response = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000, ...(filters.severity && { severity: filters.severity }), ...(filters.status && { status: filters.status }) },
      });
      const complaints = response.data;
      const now = new Date();
      setTotalComplaints(complaints.length);
      setHighPriority(complaints.filter(c => c.severity >= 4).length);
      setSlaBreached(complaints.filter(c => c.status !== "PENDING" ? false : (now - new Date(c.created_at)) / (1000*60*60*24) > 7).length);
      const resolved = complaints.filter(c => c.status === "RESOLVED");
      let totalTime = 0;
      resolved.forEach(c => { totalTime += (new Date(c.updated_at || c.created_at) - new Date(c.created_at)) / (1000*60*60); });
      setAvgResolutionTime(resolved.length > 0 ? Math.round(totalTime / resolved.length) : 0);
    } catch (err) {
      console.error("Failed to fetch admin stats:", err);
      setError("Failed to load dashboard data.");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAdminStats(); }, [filters]);
  const handleFilterChange = (type, value) => setFilters(p => ({ ...p, [type]: value }));
  const handleNewComplaint = () => fetchAdminStats();

  const tabs = [
    { key: "heatmap", label: "Traditional View", emoji: "📊" },
    { key: "ai", label: "AI Analysis", emoji: "🧠" },
  ];

  const handleExportCSV = async () => {
    try {
      const token = localStorage.getItem("mapzy_token");
      const res = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints/export/csv`, {
        headers: { Authorization: `Bearer ${token}` }, responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `mapzy_report_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) { alert("Failed to generate report. Is the backend running?"); }
  };

  const handleBulkUpdate = async () => {
    if (!window.confirm("Move ALL Pending → In Progress?")) return;
    try {
      const token = localStorage.getItem("mapzy_token");
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints/bulk-update`,
        { fromStatus: "PENDING", toStatus: "IN_PROGRESS" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`✅ ${res.data.count} complaints updated`);
      fetchAdminStats();
    } catch (err) { alert("Bulk update failed. " + (err.response?.data?.message || err.message)); }
  };

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200/60"
              style={{ boxShadow: "0 1px 0 rgba(0,0,0,0.03)" }}>
        <div className="h-16 px-6 flex items-center justify-between max-w-[1600px] mx-auto">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-md
                              transition-transform duration-300 hover:scale-105 hover:rotate-3 cursor-pointer">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h1 className="text-lg font-bold gradient-text tracking-tight">MapZy</h1>
            </div>
            <div className="h-5 w-px bg-gray-200 hidden sm:block" />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider
                             text-brand-700 bg-brand-50 px-3 py-1 rounded-lg border border-brand-200">
              🛡️ Admin Portal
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
            <button
              onClick={() => { localStorage.clear(); window.location.href = "/auth"; }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500
                         hover:text-red-600 hover:bg-red-50 transition-all duration-200
                         flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ─── Filter / Tab Bar ─── */}
      <div className="bg-white border-b border-gray-200/60 px-6">
        <div className="py-3 flex items-center justify-between max-w-[1600px] mx-auto flex-wrap gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-4">
            <div className="relative flex bg-gray-100/80 rounded-2xl p-1.5 border border-gray-200/40">
              {/* Sliding pill */}
              <div
                className="absolute top-1.5 bottom-1.5 rounded-xl transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                style={{
                  width: "calc(50% - 6px)",
                  left: activeTab === "heatmap" ? "6px" : "calc(50%)",
                  background: activeTab === "heatmap"
                    ? "linear-gradient(135deg, #4f46e5, #6366f1)"
                    : "linear-gradient(135deg, #7c3aed, #8b5cf6)",
                  boxShadow: "0 2px 10px rgba(0,0,0,0.12)",
                }}
              />
              {tabs.map(t => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`relative z-10 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200
                    ${activeTab === t.key ? "text-white" : "text-gray-500 hover:text-gray-700"}`}>
                  <span className="mr-1.5">{t.emoji}</span>
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-gray-400 hidden md:block font-medium">
              {activeTab === "heatmap" ? "Traditional heatmap view" : "AI-powered insights & clustering"}
            </span>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2.5">
            <select value={filters.severity} onChange={e => handleFilterChange("severity", e.target.value)}
              className="text-xs font-medium border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50/80
                        focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none min-w-[110px]
                        transition-all duration-200 hover:border-gray-300 cursor-pointer appearance-none
                        bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')]
                        bg-no-repeat bg-[right_10px_center]">
              <option value="">All Severity</option>
              <option value="1">Low (1)</option>
              <option value="2">Medium (2)</option>
              <option value="3">Medium (3)</option>
              <option value="4">High (4)</option>
              <option value="5">Critical (5)</option>
            </select>
            <select value={filters.status} onChange={e => handleFilterChange("status", e.target.value)}
              className="text-xs font-medium border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50/80
                        focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none min-w-[110px]
                        transition-all duration-200 hover:border-gray-300 cursor-pointer appearance-none
                        bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')]
                        bg-no-repeat bg-[right_10px_center]">
              <option value="">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
            </select>
            <button onClick={fetchAdminStats}
              className="text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100
                        px-4 py-2.5 rounded-xl flex items-center gap-1.5
                        transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <main className="px-6 py-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
          <StatCard title="Total Complaints" value={loading ? "..." : totalComplaints.toString()} color="blue" loading={loading}
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>} />
          <StatCard title="High Priority" value={loading ? "..." : highPriority.toString()} color="red" loading={loading}
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.998-.833-2.732 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>} />
          <StatCard title="SLA Breached" value={loading ? "..." : slaBreached.toString()} color="yellow" loading={loading}
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
          <StatCard title="Avg. Resolution (hrs)" value={loading ? "..." : avgResolutionTime.toString()} color="green" loading={loading}
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>} />
        </div>

        {/* Leaderboard */}
        <Leaderboard />

        {/* ─── Traditional View ─── */}
        {activeTab === "heatmap" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            <div className="lg:col-span-2 rounded-2xl bg-white border border-gray-200/60 overflow-hidden"
                 style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 tracking-tight">Complaint Heatmap</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Red zones = high complaint density & severity</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg">Live</span>
              </div>
              <div className="h-[500px]"><AdminHeatmap onNew={handleNewComplaint} filters={filters} /></div>
            </div>

            <div className="rounded-2xl bg-white border border-gray-200/60 overflow-hidden"
                 style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900 tracking-tight">Recent Complaints</h2>
                <span className="text-[11px] font-bold bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full">{loading ? "..." : totalComplaints}</span>
              </div>
              <div className="h-[500px] overflow-y-auto scrollbar-thin"><ComplaintList filters={filters} /></div>
            </div>
          </div>
        )}

        {/* ─── AI Analysis View ─── */}
        {activeTab === "ai" && (
          <div className="space-y-6 animate-fade-in">
            <div className="rounded-2xl bg-white border border-gray-200/60 overflow-hidden"
                 style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.05)" }}>
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 tracking-tight">🧠 AI-Enhanced Heatmap</h2>
                  <p className="text-xs text-gray-400 mt-0.5">ML identifies clusters & hotspots automatically</p>
                </div>
                <div className="flex items-center gap-4">
                  {[
                    { color: "bg-red-500", label: "Hotspots" },
                    { color: "bg-amber-500", label: "Clusters" },
                    { color: "bg-blue-500", label: "Heatmap" },
                  ].map(l => (
                    <div key={l.label} className="flex items-center gap-1.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${l.color}`} />
                      <span className="text-xs text-gray-500 font-medium">{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-[500px]"><ClusterHeatmap /></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-[400px]"><AiHotspots /></div>
              <div className="h-[400px]"><HotspotPanel /></div>
            </div>

            {/* AI Insights */}
            <div className="rounded-2xl bg-white border border-gray-200/60 p-6"
                 style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <h2 className="text-lg font-bold text-gray-900 tracking-tight mb-5">🤖 AI Insights & Recommendations</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 stagger-children">
                {[
                  { title: "How AI Clustering Works", color: "blue", icon: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
                    items: ["DBSCAN groups nearby complaints", "Considers location + severity", "Auto-identifies high-density areas", "Priority scores 0-100"] },
                  { title: "Benefits", color: "emerald", icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
                    items: ["Hidden patterns in data", "Efficient resource allocation", "Reduced response time", "Predictive analysis"] },
                  { title: "Priority Scoring", color: "violet", icon: "M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z",
                    items: ["80-100: Critical — Immediate", "60-79: High — Today", "40-59: Medium — This Week", "0-39: Low — Monitor"] },
                  { title: "Coming Soon", color: "amber", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
                    items: ["Predictive Analytics", "Auto Task Assignment", "Performance dashboards", "Trend analysis"] },
                ].map(card => (
                  <div key={card.title}
                       className={`p-5 bg-${card.color}-50/60 rounded-2xl border border-${card.color}-200/50
                                  transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-default group`}>
                    <div className="flex items-center gap-2.5 mb-3">
                      <div className={`w-9 h-9 bg-gradient-to-br from-${card.color}-400 to-${card.color}-600 rounded-xl
                                      flex items-center justify-center shadow-sm
                                      group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={card.icon} />
                        </svg>
                      </div>
                      <h3 className="font-bold text-sm text-gray-800">{card.title}</h3>
                    </div>
                    <ul className="space-y-1.5">
                      {card.items.map((item, i) => (
                        <li key={i} className="flex items-start text-xs text-gray-600">
                          <span className={`text-${card.color}-500 mr-2 mt-px font-bold`}>•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-5 py-3.5 rounded-2xl text-sm animate-scale-in">
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* Quick Actions */}
        <div className="rounded-2xl bg-white border border-gray-200/60 p-6"
             style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight mb-5">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Generate Report", color: "blue", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", onClick: handleExportCSV },
              { label: "Bulk Update Status", color: "emerald", icon: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z", onClick: handleBulkUpdate },
              { label: "View AI Analytics", color: "violet", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", onClick: () => setActiveTab("ai") },
            ].map(btn => (
              <button key={btn.label} onClick={btn.onClick}
                className={`text-sm bg-${btn.color}-50 text-${btn.color}-600 hover:bg-${btn.color}-100
                           px-5 py-4 rounded-2xl font-semibold flex items-center justify-center gap-2.5
                           transition-all duration-200
                           hover:-translate-y-1 hover:shadow-md
                           active:translate-y-0 active:scale-95
                           group cursor-pointer`}>
                <svg className={`w-5 h-5 transition-transform duration-300 group-hover:scale-110`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={btn.icon} />
                </svg>
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </main>

      <AiChatbot />
    </div>
  );
}