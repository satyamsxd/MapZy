import React, { useState, useEffect } from "react";
import axios from "axios";
import AdminHeatmap from "../components/AdminHeatmap";
import ClusterHeatmap from "../ai_components/ClusterHeatmap";
import ComplaintList from "../components/ComplaintList";
import AiHotspots from "../ai_components/AiHotspots";
import HotspotPanel from "../ai_components/HotspotPanel";
import StatCard from "../components/StatCard";
import Leaderboard from "../components/Leaderboard";


// Add in the AdminDashboard JSX (after the main content):

export default function AdminDashboard() {
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [highPriority, setHighPriority] = useState(0);
  const [slaBreached, setSlaBreached] = useState(0);
  const [avgResolutionTime, setAvgResolutionTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("heatmap"); // "heatmap" or "ai"
  
  // Filter states
  const [filters, setFilters] = useState({
    severity: "",
    status: "",
    dateRange: "7d"
  });

  // Fetch admin statistics
  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("mapzy_token");
      if (!token) {
        throw new Error("Not authenticated");
      }

      // Fetch all complaints for admin
      const response = await axios.get(
        "http://localhost:5001/api/complaints",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            limit: 1000,
            ...(filters.severity && { severity: filters.severity }),
            ...(filters.status && { status: filters.status })
          }
        }
      );

      const complaints = response.data;
      
      // Calculate statistics
      const total = complaints.length;
      const highPriorityCount = complaints.filter(c => c.severity >= 4).length;
      
      // Calculate SLA breaches (complaints older than 7 days and still pending)
      const now = new Date();
      const slaBreachedCount = complaints.filter(c => {
        if (c.status !== 'PENDING') return false;
        const created = new Date(c.created_at);
        const daysOld = (now - created) / (1000 * 60 * 60 * 24);
        return daysOld > 7;
      }).length;
      
      // Calculate average resolution time for resolved complaints
      const resolvedComplaints = complaints.filter(c => c.status === 'RESOLVED');
      let totalResolutionTime = 0;
      resolvedComplaints.forEach(c => {
        const created = new Date(c.created_at);
        const resolved = new Date(c.updated_at || c.created_at);
        const hours = (resolved - created) / (1000 * 60 * 60);
        totalResolutionTime += hours;
      });
      const avgTime = resolvedComplaints.length > 0 
        ? Math.round(totalResolutionTime / resolvedComplaints.length) 
        : 0;
      
      setTotalComplaints(total);
      setHighPriority(highPriorityCount);
      setSlaBreached(slaBreachedCount);
      setAvgResolutionTime(avgTime);
      
    } catch (err) {
      console.error("Failed to fetch admin stats:", err);
      setError("Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats on component mount and when filters change
  useEffect(() => {
    fetchAdminStats();
  }, [filters]);

  // Handle filter changes
  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  // Handle new complaint from socket
  const handleNewComplaint = () => {
    fetchAdminStats(); // Refresh stats
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">

      {/* HEADER */}
      <header className="h-14 bg-white border-b px-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-indigo-600">MapZy Admin Portal</h1>
          <div className="h-6 w-px bg-gray-300"></div>
          <div className="text-sm text-gray-600">
            {localStorage.getItem("mapzy_user") 
              ? JSON.parse(localStorage.getItem("mapzy_user")).role 
              : "Admin"}
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {loading && (
            <div className="text-sm text-gray-500 flex items-center">
              <svg className="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Loading...
            </div>
          )}
          
          <button
            onClick={() => {
              localStorage.removeItem("mapzy_token");
              localStorage.removeItem("mapzy_user");
              window.location.href = "/auth";
            }}
            className="text-sm text-gray-600 hover:text-gray-800 px-3 py-1 rounded hover:bg-gray-100"
          >
            Logout
          </button>
        </div>
      </header>

      {/* FILTER BAR */}
      <div className="bg-white border-b px-6 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Tab Navigation */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab("heatmap")}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                  activeTab === "heatmap" 
                    ? "bg-white text-indigo-600 shadow" 
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                📊 Traditional View
              </button>
              <button
                onClick={() => setActiveTab("ai")}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                  activeTab === "ai" 
                    ? "bg-white text-indigo-600 shadow" 
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                🧠 AI Analysis
              </button>
            </div>
            
            <div className="text-sm text-gray-500">
              {activeTab === "heatmap" ? "Traditional heatmap view" : "AI-powered insights"}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Severity Filter */}
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Severity</label>
              <select 
                value={filters.severity}
                onChange={(e) => handleFilterChange("severity", e.target.value)}
                className="text-sm border rounded px-3 py-1.5 min-w-[120px]"
              >
                <option value="">All</option>
                <option value="1">Low (1)</option>
                <option value="2">Medium-Low (2)</option>
                <option value="3">Medium (3)</option>
                <option value="4">High (4)</option>
                <option value="5">Critical (5)</option>
              </select>
            </div>
            
            {/* Status Filter */}
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Status</label>
              <select 
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="text-sm border rounded px-3 py-1.5 min-w-[120px]"
              >
                <option value="">All</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
            
            {/* Refresh Button */}
            <button
              onClick={fetchAdminStats}
              className="mt-5 text-sm bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 p-6 space-y-6">
        
        {/* STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Complaints" 
            value={loading ? "..." : totalComplaints.toString()} 
            color="blue" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
              </svg>
            }
          />
          <StatCard 
            title="High Priority" 
            value={loading ? "..." : highPriority.toString()} 
            color="red" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.998-.833-2.732 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
              </svg>
            }
          />
          <StatCard 
            title="SLA Breached" 
            value={loading ? "..." : slaBreached.toString()} 
            color="yellow" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            }
          />
          <StatCard 
            title="Avg. Resolution (hrs)" 
            value={loading ? "..." : avgResolutionTime.toString()} 
            color="green" 
            loading={loading}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
              </svg>
            }
          />
        </div>
        <div className="mt-6">
            <Leaderboard />
        </div>

        {/* TRADITIONAL VIEW */}
        {activeTab === "heatmap" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* HEATMAP - 2/3 width */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-gray-800">Complaint Heatmap</h2>
                <p className="text-xs text-gray-500">
                  Red zones indicate high complaint density and severity
                </p>
              </div>
              <div className="h-[500px]">
                <AdminHeatmap onNew={handleNewComplaint} filters={filters} />
              </div>
            </div>

            {/* COMPLAINT LIST - 1/3 width */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4 border-b">
                <div className="flex justify-between items-center">
                  <h2 className="font-semibold text-gray-800">Recent Complaints</h2>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    {loading ? "..." : totalComplaints} total
                  </span>
                </div>
              </div>
              <div className="h-[500px] overflow-y-auto">
                <ComplaintList filters={filters} />
              </div>
            </div>

          </div>
        )}

        {/* AI ANALYSIS VIEW */}
        {activeTab === "ai" && (
          <>
            {/* AI-ENHANCED HEATMAP */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4 border-b">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="font-semibold text-gray-800">🧠 AI-Enhanced Heatmap</h2>
                    <p className="text-xs text-gray-500">
                      Machine learning identifies clusters and hotspots automatically
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-xs">Hotspots</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-xs">Clusters</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="text-xs">Heatmap</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="h-[500px]">
                <ClusterHeatmap />
              </div>
            </div>

            {/* AI ANALYSIS PANELS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-[400px]">
                <AiHotspots />
              </div>
              <div className="h-[400px]">
                <HotspotPanel />
              </div>
            </div>

            {/* AI INSIGHTS */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="font-semibold text-gray-800 mb-4">🤖 AI Insights & Recommendations</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-800">How AI Clustering Works</h3>
                    </div>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li className="flex items-start">
                        <span className="text-blue-500 mr-2">•</span>
                        <span>Uses DBSCAN algorithm to group nearby complaints</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-blue-500 mr-2">•</span>
                        <span>Considers both location proximity and severity</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-blue-500 mr-2">•</span>
                        <span>Automatically identifies high-density areas</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-blue-500 mr-2">•</span>
                        <span>Calculates priority scores (0-100) for each cluster</span>
                      </li>
                    </ul>
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-800">Benefits</h3>
                    </div>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li className="flex items-start">
                        <span className="text-green-500 mr-2">✓</span>
                        <span>Identifies hidden patterns in complaint data</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-500 mr-2">✓</span>
                        <span>Prioritizes resource allocation efficiently</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-500 mr-2">✓</span>
                        <span>Reduces response time for critical areas</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-500 mr-2">✓</span>
                        <span>Predictive analysis for future problem areas</span>
                      </li>
                    </ul>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"></path>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"></path>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-800">Priority Scoring (0-100)</h3>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">80-100:</span>
                        <span className="text-sm font-medium text-red-600">Critical - Immediate Action</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">60-79:</span>
                        <span className="text-sm font-medium text-orange-600">High - Today</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">40-59:</span>
                        <span className="text-sm font-medium text-yellow-600">Medium - This Week</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">0-39:</span>
                        <span className="text-sm font-medium text-green-600">Low - Monitor</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-800">Next AI Features</h3>
                    </div>
                    <div className="text-sm text-gray-600 space-y-2">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                        <span>Route Planning (Avoid problem areas)</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                        <span>Predictive Analytics (Future hotspots)</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                        <span>Automated Task Assignment</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                        <span>Performance Leaderboards</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              {error}
            </div>
          </div>
        )}

        {/* QUICK ACTIONS */}
        <div className="bg-white rounded-2xl shadow-lg p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button className="text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 px-4 py-3 rounded-lg flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
              Generate Report
            </button>
            <button className="text-sm bg-green-50 text-green-600 hover:bg-green-100 px-4 py-3 rounded-lg flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
              </svg>
              Bulk Update Status
            </button>
            <button 
              onClick={() => setActiveTab("ai")}
              className="text-sm bg-purple-50 text-purple-600 hover:bg-purple-100 px-4 py-3 rounded-lg flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              View AI Analytics
            </button>
          </div>
        </div>
      </div>
    </div>

  );
      // After the existing content, add:
<div className="mt-6">
  <Leaderboard />
</div>

}