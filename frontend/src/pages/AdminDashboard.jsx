import React, { useState, useEffect } from "react";
import axios from "axios";
import AdminHeatmap from "../components/AdminHeatmap";
import ClusterHeatmap from "../ai_components/ClusterHeatmap";
import ComplaintList from "../components/ComplaintList";
import AiHotspots from "../ai_components/AiHotspots";
import HotspotPanel from "../ai_components/HotspotPanel";
import Leaderboard from "../components/Leaderboard";
import AiChatbot from "../components/AiChatbot";

export default function AdminDashboard() {
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [highPriority, setHighPriority] = useState(0);
  const [slaBreached, setSlaBreached] = useState(0);
  const [avgResolutionTime, setAvgResolutionTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [filters, setFilters] = useState({ severity: "", status: "" });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
    } catch (err) { setError("Failed to load data."); } finally { setLoading(false); }
  };

  useEffect(() => { fetchAdminStats(); }, [filters]);

  const handleExportCSV = async () => {
    try {
      const token = localStorage.getItem("mapzy_token");
      const res = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints/export/csv`, {
        headers: { Authorization: `Bearer ${token}` }, responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a"); link.href = url;
      link.setAttribute("download", `mapzy_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link); link.click(); link.remove();
    } catch { alert("Export failed."); }
  };

  const handleBulkUpdate = async () => {
    if (!window.confirm("Move ALL Pending → In Progress?")) return;
    try {
      const token = localStorage.getItem("mapzy_token");
      const res = await axios.patch(`${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints/bulk-update`,
        { fromStatus: "PENDING", toStatus: "IN_PROGRESS" },
        { headers: { Authorization: `Bearer ${token}` } });
      alert(`✅ ${res.data.count} updated`);
      fetchAdminStats();
    } catch (err) { alert("Failed: " + (err.response?.data?.message || err.message)); }
  };

  const navItems = [
    { key: "overview", icon: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z", label: "Overview" },
    { key: "heatmap", icon: "M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z", label: "Heatmap" },
    { key: "ai", icon: "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z", label: "AI Analysis" },
    { key: "leaderboard", icon: "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z", label: "Leaderboard" },
    { key: "complaints", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", label: "Complaints" },
  ];

  const stats = [
    { label: "Total", value: totalComplaints, icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", gradient: "from-indigo-500 to-violet-600", bg: "bg-indigo-50", text: "text-indigo-700" },
    { label: "High Priority", value: highPriority, icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.998-.833-2.732 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z", gradient: "from-red-500 to-rose-600", bg: "bg-rose-50", text: "text-rose-700" },
    { label: "SLA Breached", value: slaBreached, icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", gradient: "from-amber-500 to-orange-600", bg: "bg-amber-50", text: "text-amber-700" },
    { label: "Avg Resolve (hrs)", value: avgResolutionTime, icon: "M13 10V3L4 14h7v7l9-11h-7z", gradient: "from-emerald-500 to-green-600", bg: "bg-emerald-50", text: "text-emerald-700" },
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50">
      {/* ─── Sidebar ─── */}
      <aside className={`${sidebarCollapsed ? 'w-[68px]' : 'w-[220px]'} bg-white border-r border-gray-200/80 flex flex-col shrink-0
                         transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] z-30`}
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
            <div className="ml-3">
              <h1 className="text-base font-extrabold gradient-text tracking-tight">MapZy</h1>
              <p className="text-[9px] text-gray-400 font-semibold -mt-0.5">Admin Portal</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(item => (
            <button key={item.key} onClick={() => setActiveSection(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold
                          transition-all duration-200
                          ${activeSection === item.key
                            ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                            : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'}`}>
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={item.icon} />
              </svg>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}

          {!sidebarCollapsed && (
            <div className="pt-3 mt-3 border-t border-gray-100 space-y-1">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-3 pb-1">Actions</p>
              <button onClick={handleExportCSV}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-blue-50 hover:text-blue-600 transition-all">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export CSV
              </button>
              <button onClick={handleBulkUpdate}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:bg-emerald-50 hover:text-emerald-600 transition-all">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Bulk Update
              </button>
            </div>
          )}
        </nav>

        {/* Collapse + Logout */}
        <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="h-10 border-t border-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
          <svg className={`w-4 h-4 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
        <div className="px-3 py-3 border-t border-gray-100">
          <button onClick={() => { localStorage.clear(); window.location.href = "/auth"; }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-gray-400
                       hover:text-red-600 hover:bg-red-50 transition-all ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* ─── Main Panel ─── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white/90 backdrop-blur-xl border-b border-gray-200/60 px-5 flex items-center justify-between shrink-0 z-20"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.03)" }}>
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-extrabold text-gray-800 capitalize">{activeSection === "ai" ? "🧠 AI Analysis" : `📊 ${activeSection}`}</h2>
            {loading && (
              <div className="flex items-center gap-1.5 text-[10px] text-gray-400 animate-pulse">
                <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Syncing
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Filters */}
            <select value={filters.severity} onChange={e => setFilters(p => ({...p, severity: e.target.value}))}
              className="text-[11px] font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white outline-none
                        focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 min-w-[90px] cursor-pointer">
              <option value="">All Sev</option>
              <option value="1">Low</option><option value="2">Med</option><option value="3">Med+</option>
              <option value="4">High</option><option value="5">Critical</option>
            </select>
            <select value={filters.status} onChange={e => setFilters(p => ({...p, status: e.target.value}))}
              className="text-[11px] font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white outline-none
                        focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 min-w-[90px] cursor-pointer">
              <option value="">All Status</option>
              <option value="PENDING">Pending</option><option value="IN_PROGRESS">In Progress</option><option value="RESOLVED">Resolved</option>
            </select>
            <button onClick={fetchAdminStats}
              className="w-8 h-8 rounded-lg bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 active:scale-90 transition-all">
              <svg className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-xs font-semibold">
              <span>⚠️</span> {error}
            </div>
          )}

          {/* ─── OVERVIEW ─── */}
          {activeSection === "overview" && (
            <div className="space-y-5 animate-fade-in">
              {/* Stats grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {stats.map(s => (
                  <div key={s.label}
                       className={`${s.bg} rounded-2xl p-4 border border-transparent group cursor-default
                                  transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${s.text} opacity-60`}>{s.label}</p>
                        {loading ? (
                          <div className="h-8 w-14 bg-white/50 animate-pulse rounded-lg mt-1" />
                        ) : (
                          <p className={`text-3xl font-extrabold ${s.text} tracking-tight mt-0.5`}>{s.value}</p>
                        )}
                      </div>
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center text-white shadow-md
                                      group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={s.icon} />
                        </svg>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Heatmap + Complaints side by side */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white rounded-2xl overflow-hidden"
                     style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)" }}>
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-400 to-orange-500 flex items-center justify-center">
                        <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /></svg>
                      </div>
                      <h3 className="text-sm font-extrabold text-gray-800">Heatmap</h3>
                    </div>
                    <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
                    </span>
                  </div>
                  <div className="h-[420px]"><AdminHeatmap onNew={fetchAdminStats} filters={filters} /></div>
                </div>
                <div className="bg-white rounded-2xl overflow-hidden"
                     style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)" }}>
                  <div className="h-[490px]"><ComplaintList filters={filters} /></div>
                </div>
              </div>
            </div>
          )}

          {/* ─── HEATMAP ─── */}
          {activeSection === "heatmap" && (
            <div className="animate-fade-in bg-white rounded-2xl overflow-hidden"
                 style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)" }}>
              <div className="h-[calc(100vh-140px)]">
                <AdminHeatmap onNew={fetchAdminStats} filters={filters} />
              </div>
            </div>
          )}

          {/* ─── AI ─── */}
          {activeSection === "ai" && (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-white rounded-2xl overflow-hidden"
                   style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)" }}>
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
                      <span className="text-xs">🧠</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-gray-800">AI Cluster Heatmap</h3>
                  </div>
                  <div className="flex gap-3">
                    {[{ c: "bg-red-500", l: "Hotspots" },{ c: "bg-amber-500", l: "Clusters" },{ c: "bg-blue-500", l: "Heat" }].map(x => (
                      <div key={x.l} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${x.c}`} /><span className="text-[10px] text-gray-500 font-semibold">{x.l}</span></div>
                    ))}
                  </div>
                </div>
                <div className="h-[450px]"><ClusterHeatmap /></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="h-[380px]"><AiHotspots /></div>
                <div className="h-[380px]"><HotspotPanel /></div>
              </div>
              {/* Insight cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { title: "AI Clustering", color: "blue", items: ["DBSCAN grouping","Location + severity","Auto density detection","0-100 scoring"] },
                  { title: "Benefits", color: "emerald", items: ["Pattern detection","Smart allocation","Faster response","Prediction"] },
                  { title: "Priority", color: "violet", items: ["80-100 Critical","60-79 High","40-59 Medium","0-39 Monitor"] },
                  { title: "Coming Soon", color: "amber", items: ["Predictive AI","Auto-assign","Dashboards","Trends"] },
                ].map(c => (
                  <div key={c.title} className={`bg-${c.color}-50/50 rounded-2xl p-4 border border-${c.color}-200/30
                                                 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-default group`}>
                    <h4 className="text-xs font-extrabold text-gray-800 mb-3 flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full bg-${c.color}-500`} />
                      {c.title}
                    </h4>
                    <ul className="space-y-1.5">
                      {c.items.map(i => <li key={i} className="text-[11px] text-gray-600 font-medium">• {i}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── LEADERBOARD ─── */}
          {activeSection === "leaderboard" && (
            <div className="animate-fade-in"><Leaderboard /></div>
          )}

          {/* ─── COMPLAINTS ─── */}
          {activeSection === "complaints" && (
            <div className="animate-fade-in bg-white rounded-2xl overflow-hidden"
                 style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)" }}>
              <div className="h-[calc(100vh-140px)]"><ComplaintList filters={filters} /></div>
            </div>
          )}
        </div>
      </div>

      <AiChatbot />
    </div>
  );
}