import React, { useState, useEffect } from "react";
import axios from "axios";
import AdminHeatmap from "../components/AdminHeatmap";
import ComplaintList from "../components/ComplaintList";
import StatCard from "../components/StatCard";

export default function AdminDashboard() {
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [highPriority, setHighPriority] = useState(0);
  const [slaBreached, setSlaBreached] = useState(0);
  const [avgResolutionTime, setAvgResolutionTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Filter states
  const [filters, setFilters] = useState({
    severity: "",
    status: "",
    dateRange: "7d" // 7d, 30d, 90d, custom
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
        "http://localhost:5000/api/complaints",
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

  // Handle new complaint from socket (already in AdminHeatmap)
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
          <h2 className="text-lg font-semibold text-gray-800">Complaint Dashboard</h2>
          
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
            
            {/* Date Range Filter */}
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Period</label>
              <select 
                value={filters.dateRange}
                onChange={(e) => handleFilterChange("dateRange", e.target.value)}
                className="text-sm border rounded px-3 py-1.5 min-w-[120px]"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="all">All Time</option>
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

        {/* MAP + COMPLAINT LIST */}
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
            <button className="text-sm bg-purple-50 text-purple-600 hover:bg-purple-100 px-4 py-3 rounded-lg flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              View Analytics
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}