
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Leaderboard() {
  const [leaderboardData, setLeaderboardData] = useState(null);
  const [timeRange, setTimeRange] = useState('monthly');
  const [areaType, setAreaType] = useState('city');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myAreaPerformance, setMyAreaPerformance] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true); setError('');
      const token = localStorage.getItem('mapzy_token');
      if (!token) throw new Error('Authentication required');
      const leaderboardResponse = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/leaderboard`,
        { headers: { Authorization: `Bearer ${token}` }, params: { period: timeRange, area_type: areaType, limit: 20 } }
      );
      setLeaderboardData(leaderboardResponse.data);
      try {
        const myAreaResponse = await axios.get(
          `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/leaderboard/my-area`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMyAreaPerformance(myAreaResponse.data);
      } catch { }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load leaderboard');
      loadMockData();
    } finally { setLoading(false); }
  };

  const loadMockData = () => {
    setLeaderboardData({
      period: timeRange,
      statistics: { total_areas: 7, total_complaints: 1245, total_resolved: 987, avg_score: 72.5 },
      leaderboard: [
        { rank: 1, area_name: "South Delhi", performance_score: 94.5, total_complaints: 245, resolved_complaints: 235, pending_complaints: 10, resolution_rate: 95.9, avg_resolution_hours: 18.5, performance_category: "🏆 Excellent" },
        { rank: 2, area_name: "Central Delhi", performance_score: 88.2, total_complaints: 198, resolved_complaints: 184, pending_complaints: 14, resolution_rate: 92.9, avg_resolution_hours: 22.3, performance_category: "👍 Good" },
        { rank: 3, area_name: "West Delhi", performance_score: 82.7, total_complaints: 176, resolved_complaints: 162, pending_complaints: 14, resolution_rate: 92.0, avg_resolution_hours: 26.8, performance_category: "👍 Good" },
        { rank: 4, area_name: "North Delhi", performance_score: 76.4, total_complaints: 154, resolved_complaints: 138, pending_complaints: 16, resolution_rate: 89.6, avg_resolution_hours: 31.2, performance_category: "👍 Good" },
        { rank: 5, area_name: "East Delhi", performance_score: 71.8, total_complaints: 132, resolved_complaints: 116, pending_complaints: 16, resolution_rate: 87.9, avg_resolution_hours: 35.7, performance_category: "⚠️ Needs Improvement" },
        { rank: 6, area_name: "New Delhi", performance_score: 65.3, total_complaints: 98, resolved_complaints: 82, pending_complaints: 16, resolution_rate: 83.7, avg_resolution_hours: 42.1, performance_category: "⚠️ Needs Improvement" },
        { rank: 7, area_name: "Dwarka", performance_score: 58.9, total_complaints: 76, resolved_complaints: 60, pending_complaints: 16, resolution_rate: 78.9, avg_resolution_hours: 48.5, performance_category: "🚨 Critical" },
      ],
    });
  };

  useEffect(() => { fetchLeaderboard(); }, [timeRange, areaType]);

  const getRankBg = (rank) => {
    if (rank === 1) return "bg-gradient-to-br from-yellow-400 to-amber-500";
    if (rank === 2) return "bg-gradient-to-br from-gray-400 to-gray-500";
    if (rank === 3) return "bg-gradient-to-br from-amber-600 to-amber-700";
    return "bg-gradient-to-br from-brand-400 to-brand-600";
  };

  const getScoreColor = (score) => {
    if (score >= 90) return "text-emerald-600";
    if (score >= 75) return "text-blue-600";
    if (score >= 60) return "text-amber-600";
    return "text-red-600";
  };

  const getBarGradient = (score) => {
    if (score >= 90) return "from-emerald-400 to-emerald-600";
    if (score >= 75) return "from-blue-400 to-blue-600";
    if (score >= 60) return "from-amber-400 to-amber-600";
    return "from-red-400 to-red-600";
  };

  const getCategoryStyle = (cat) => {
    if (cat.includes('Excellent')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (cat.includes('Good')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (cat.includes('Improvement')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
  };

  const selectClass = `text-xs font-semibold border border-gray-200 rounded-xl px-3 py-2 bg-white
    focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none min-w-[100px]
    transition-all duration-200 hover:border-gray-300 cursor-pointer shadow-sm
    appearance-none bg-no-repeat bg-[right_8px_center]
    bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')]`;

  return (
    <div className="rounded-3xl bg-white overflow-hidden"
         style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.03)" }}>
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100/80">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-md
                            transition-all duration-300 hover:scale-110 hover:rotate-6">
              <span className="text-lg">🏆</span>
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">Performance Leaderboard</h2>
              <p className="text-[11px] text-gray-400 font-medium">Ranking by resolution rate, speed & satisfaction</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className={selectClass}>
              <option value="daily">Today</option><option value="weekly">Week</option>
              <option value="monthly">Month</option><option value="yearly">Year</option>
            </select>
            <select value={areaType} onChange={(e) => setAreaType(e.target.value)} className={selectClass}>
              <option value="ward">Wards</option><option value="city">Cities</option><option value="state">States</option>
            </select>
            <button onClick={fetchLeaderboard}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 shadow-sm transition-all duration-200 active:scale-95">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      {leaderboardData?.statistics && (
        <div className="px-6 py-4 border-b border-gray-50 bg-gradient-to-r from-gray-50/50 to-transparent">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { val: leaderboardData.statistics.total_areas, label: "Areas Ranked", color: "text-blue-600" },
              { val: leaderboardData.statistics.total_complaints, label: "Total Complaints", color: "text-emerald-600" },
              { val: leaderboardData.statistics.total_resolved, label: "Total Resolved", color: "text-violet-600" },
              { val: `${Number(leaderboardData.statistics.avg_score || 0).toFixed(1)}%`, label: "Avg Score", color: "text-amber-600" },
            ].map(s => (
              <div key={s.label} className="text-center py-2">
                <div className={`text-xl font-extrabold ${s.color}`}>{s.val}</div>
                <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Area */}
      {myAreaPerformance && (
        <div className="mx-6 mt-4 mb-2 p-4 rounded-2xl border border-brand-200/50"
             style={{ background: "linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)" }}>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-sm">🏛️</span>
              <span className="font-bold text-sm text-gray-800">Your Area: {myAreaPerformance.area?.area_name}</span>
            </div>
            {myAreaPerformance.rank && (
              <span className={`px-3 py-1 rounded-xl text-[11px] font-bold text-white ${getRankBg(myAreaPerformance.rank.rank)}`}>
                Rank #{myAreaPerformance.rank.rank}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-brand-200 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-xs text-gray-400 font-medium">Loading leaderboard...</p>
          </div>
        </div>
      ) : leaderboardData?.leaderboard?.length > 0 ? (
        <div className="px-6 py-4 space-y-2">
          {leaderboardData.leaderboard.slice(0, expanded ? 20 : 5).map((item, idx) => (
            <div key={item.rank}
                 className="flex items-center gap-4 p-3.5 rounded-2xl transition-all duration-200 hover:bg-gray-50/80 group cursor-default"
                 style={{ animationDelay: `${idx * 40}ms` }}>
              {/* Rank */}
              <div className={`w-10 h-10 rounded-xl ${getRankBg(item.rank)} flex items-center justify-center text-white
                              text-sm font-extrabold shadow-sm shrink-0
                              group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                {item.rank <= 3 ? ["🥇","🥈","🥉"][item.rank-1] : item.rank}
              </div>
              {/* Area */}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-gray-800 truncate group-hover:text-brand-700 transition-colors">{item.area_name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-gray-400 font-semibold">{item.resolved_complaints} resolved</span>
                  <span className="text-[10px] text-gray-300">•</span>
                  <span className="text-[10px] text-gray-400 font-semibold">{item.pending_complaints} pending</span>
                </div>
              </div>
              {/* Performance bar */}
              <div className="hidden sm:block w-28">
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full bg-gradient-to-r ${getBarGradient(item.performance_score)} transition-all duration-700 ease-out`}
                       style={{ width: `${item.performance_score}%` }} />
                </div>
                <p className={`text-[10px] font-extrabold mt-1 ${getScoreColor(item.performance_score)}`}>
                  {item.performance_score}% score
                </p>
              </div>
              {/* Resolution */}
              <div className="hidden md:block text-right w-20">
                <p className="text-sm font-extrabold text-gray-800">{item.resolution_rate}%</p>
                <p className="text-[10px] text-gray-400">resolved</p>
              </div>
              {/* Avg */}
              <div className="hidden md:block text-right w-16">
                <p className="text-sm font-bold text-gray-700">{item.avg_resolution_hours}h</p>
                <p className="text-[10px] text-gray-400">avg time</p>
              </div>
              {/* Badge */}
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border hidden lg:inline-flex ${getCategoryStyle(item.performance_category)}`}>
                {item.performance_category}
              </span>
            </div>
          ))}

          {leaderboardData.leaderboard.length > 5 && (
            <button onClick={() => setExpanded(!expanded)}
              className="w-full py-3 text-xs font-bold text-brand-600 hover:text-brand-800 hover:bg-brand-50
                         rounded-xl transition-all duration-200 active:scale-[0.99]">
              {expanded ? "Show Less ↑" : `Show All ${leaderboardData.leaderboard.length} Areas ↓`}
            </button>
          )}
        </div>
      ) : (
        <div className="py-16 text-center text-gray-400">
          <p className="text-sm font-medium">No leaderboard data available</p>
        </div>
      )}

      {error && (
        <div className="mx-6 mb-4 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-700 font-medium flex items-center gap-2">
          <span>⚠️</span> {error} — Showing demo data
        </div>
      )}
    </div>
  );
}