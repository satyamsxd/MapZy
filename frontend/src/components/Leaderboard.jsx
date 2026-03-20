
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Leaderboard() {
  const [leaderboardData, setLeaderboardData] = useState(null);
  const [timeRange, setTimeRange] = useState('monthly');
  const [areaType, setAreaType] = useState('city');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myAreaPerformance, setMyAreaPerformance] = useState(null);
  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('mapzy_token');
      if (!token) {
        throw new Error('Authentication required');
      }
  
      console.log("Fetching leaderboard with params:", {
        period: timeRange,
        area_type: areaType,
        limit: 20
      });
  
      // Fetch leaderboard
      const leaderboardResponse = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/leaderboard`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            period: timeRange,
            area_type: areaType,
            limit: 20
          }
        }
      );
  
      console.log("Leaderboard API Response:", leaderboardResponse.data);
      setLeaderboardData(leaderboardResponse.data);
  
      // Try to fetch admin's area performance
      try {
        const myAreaResponse = await axios.get(
          `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/leaderboard/my-area`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            }
          }
        );
        console.log("My Area Response:", myAreaResponse.data);
        setMyAreaPerformance(myAreaResponse.data);
      } catch (areaError) {
        console.log('Could not fetch area performance:', areaError.message);
        console.log('Area error details:', areaError.response?.data);
      }
  
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.details || 
                          err.message || 
                          'Failed to load leaderboard';
      setError(errorMessage);
      
      // Load mock data for demo
      loadMockData();
    } finally {
      setLoading(false);
    }
  };
  // Mock data for demo
  const loadMockData = () => {
    const mockData = {
      period: timeRange,
      statistics: {
        total_areas: 7,
        total_complaints: 1245,
        total_resolved: 987,
        avg_score: 72.5
      },
      leaderboard: [
        { rank: 1, area_name: "South Delhi", performance_score: 94.5, total_complaints: 245, resolved_complaints: 235, pending_complaints: 10, resolution_rate: 95.9, avg_resolution_hours: 18.5, performance_category: "🏆 Excellent" },
        { rank: 2, area_name: "Central Delhi", performance_score: 88.2, total_complaints: 198, resolved_complaints: 184, pending_complaints: 14, resolution_rate: 92.9, avg_resolution_hours: 22.3, performance_category: "👍 Good" },
        { rank: 3, area_name: "West Delhi", performance_score: 82.7, total_complaints: 176, resolved_complaints: 162, pending_complaints: 14, resolution_rate: 92.0, avg_resolution_hours: 26.8, performance_category: "👍 Good" },
        { rank: 4, area_name: "North Delhi", performance_score: 76.4, total_complaints: 154, resolved_complaints: 138, pending_complaints: 16, resolution_rate: 89.6, avg_resolution_hours: 31.2, performance_category: "👍 Good" },
        { rank: 5, area_name: "East Delhi", performance_score: 71.8, total_complaints: 132, resolved_complaints: 116, pending_complaints: 16, resolution_rate: 87.9, avg_resolution_hours: 35.7, performance_category: "⚠️ Needs Improvement" },
        { rank: 6, area_name: "New Delhi", performance_score: 65.3, total_complaints: 98, resolved_complaints: 82, pending_complaints: 16, resolution_rate: 83.7, avg_resolution_hours: 42.1, performance_category: "⚠️ Needs Improvement" },
        { rank: 7, area_name: "Dwarka", performance_score: 58.9, total_complaints: 76, resolved_complaints: 60, pending_complaints: 16, resolution_rate: 78.9, avg_resolution_hours: 48.5, performance_category: "🚨 Critical Attention Needed" },
      ]
    };
    
    setLeaderboardData(mockData);
  };

  // Fetch data on component mount and when filters change
  useEffect(() => {
    fetchLeaderboard();
  }, [timeRange, areaType]);

  // Get rank badge color
  const getRankColor = (rank) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-500 to-yellow-300 text-white';
    if (rank === 2) return 'bg-gradient-to-r from-gray-400 to-gray-300 text-white';
    if (rank === 3) return 'bg-gradient-to-r from-amber-700 to-amber-500 text-white';
    return 'bg-gradient-to-r from-blue-500 to-blue-300 text-white';
  };

  // Get performance category color
  const getCategoryColor = (category) => {
    if (category.includes('Excellent')) return 'bg-green-100 text-green-800';
    if (category.includes('Good')) return 'bg-blue-100 text-blue-800';
    if (category.includes('Improvement')) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">🏆 Municipal Performance Leaderboard</h2>
          <p className="text-gray-600">
            Ranking based on resolution rate, response time, and citizen satisfaction
          </p>
        </div>
        
        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Period</label>
            <select 
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="text-sm border rounded-lg px-3 py-2 min-w-[120px]"
            >
              <option value="daily">Today</option>
              <option value="weekly">This Week</option>
              <option value="monthly">This Month</option>
              <option value="yearly">This Year</option>
            </select>
          </div>
          
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Area Type</label>
            <select 
              value={areaType}
              onChange={(e) => setAreaType(e.target.value)}
              className="text-sm border rounded-lg px-3 py-2 min-w-[120px]"
            >
              <option value="ward">Wards</option>
              <option value="city">Cities</option>
              <option value="state">States</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={fetchLeaderboard}
              className="text-sm bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Summary */}
      {leaderboardData?.statistics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-xl">
            <div className="text-2xl font-bold text-blue-600">{leaderboardData.statistics.total_areas}</div>
            <div className="text-sm text-blue-800">Areas Ranked</div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl">
            <div className="text-2xl font-bold text-green-600">{leaderboardData.statistics.total_complaints}</div>
            <div className="text-sm text-green-800">Total Complaints</div>
          </div>
          <div className="bg-purple-50 p-4 rounded-xl">
            <div className="text-2xl font-bold text-purple-600">{leaderboardData.statistics.total_resolved}</div>
            <div className="text-sm text-purple-800">Total Resolved</div>
          </div>
          <div className="bg-orange-50 p-4 rounded-xl">
            <div className="text-2xl font-bold text-orange-600">{Number(leaderboardData.statistics.avg_score || 0).toFixed(1)}%</div>
            <div className="text-sm text-orange-800">Avg Performance</div>
          </div>
        </div>
      )}

      {/* Admin's Area Performance */}
      {myAreaPerformance && (
        <div className="mb-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-800">🏛️ Your Area Performance</h3>
            {myAreaPerformance.rank && (
              <span className={`px-3 py-1 rounded-full ${getRankColor(myAreaPerformance.rank.rank)}`}>
                Rank #{myAreaPerformance.rank.rank} of {myAreaPerformance.rank.total_areas}
              </span>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-gray-500">Area</div>
              <div className="font-semibold">{myAreaPerformance.area?.area_name}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Performance Score</div>
              <div className="font-semibold text-2xl" style={{
                color: myAreaPerformance.rank?.performance_score >= 90 ? '#059669' :
                       myAreaPerformance.rank?.performance_score >= 75 ? '#2563eb' :
                       myAreaPerformance.rank?.performance_score >= 60 ? '#d97706' : '#dc2626'
              }}>
                {myAreaPerformance.rank?.performance_score || '0'}%
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Resolution Rate</div>
              <div className="font-semibold">{myAreaPerformance.performance?.resolution_rate || '0'}%</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Avg Resolution Time</div>
              <div className="font-semibold">{myAreaPerformance.performance?.avg_resolution_hours || '0'} hrs</div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-4">Loading leaderboard data...</p>
        </div>
      ) : error ? (
        <div className="text-center py-8 text-red-600">
          <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <p className="font-medium">{error}</p>
          <p className="text-sm text-gray-600 mt-2">Showing demo data</p>
        </div>
      ) : leaderboardData?.leaderboard?.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <p>No data available for selected period</p>
        </div>
      ) : (
        <>
          {/* Leaderboard Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Rank</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Area</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Performance</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Complaints</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Resolution</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Avg Time</th>
                  <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {leaderboardData?.leaderboard?.map((item) => (
                  <tr key={item.rank} className="hover:bg-gray-50 transition">
                    <td className="py-4 px-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getRankColor(item.rank)}`}>
                        {item.rank}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-gray-800">{item.area_name}</div>
                      <div className="text-xs text-gray-500">
                        {item.population ? `${(item.population / 1000000).toFixed(1)}M population` : ''}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center">
                        <div className="w-24 bg-gray-200 rounded-full h-2 mr-3">
                          <div 
                            className="h-2 rounded-full bg-gradient-to-r from-green-500 to-blue-500"
                            style={{ width: `${item.performance_score}%` }}
                          ></div>
                        </div>
                        <span className="font-bold">{item.performance_score}%</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm">{item.resolved_complaints} resolved</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className="text-sm">{item.pending_complaints} pending</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-lg font-bold">{item.resolution_rate}%</div>
                      <div className="text-xs text-gray-500">Success rate</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{item.avg_resolution_hours} hrs</div>
                      <div className="text-xs text-gray-500">Average</div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(item.performance_category)}`}>
                        {item.performance_category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Period Info */}
          
{leaderboardData?.note && (
  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
    <div className="flex items-center text-yellow-800">
      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>
      <span className="text-sm">{leaderboardData.note}</span>
    </div>
  </div>
)}
        </>
      )}


      {/* Legend */}
      <div className="mt-6 p-4 bg-gray-50 rounded-xl">
        <div className="text-sm font-medium text-gray-700 mb-2">📊 Scoring Methodology:</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div>
            <div className="font-medium mb-1">Performance Score Calculation (0-100):</div>
            <ul className="space-y-1">
              <li className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span>Resolution Rate: 40 points</span>
              </li>
              <li className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                <span>Avg Resolution Time: 30 points</span>
              </li>
              <li className="flex items-center">
                <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
                <span>SLA Adherence: 20 points</span>
              </li>
              <li className="flex items-center">
                <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
                <span>High Priority Handling: 10 points</span>
              </li>
            </ul>
          </div>
          <div>
            <div className="font-medium mb-1">Performance Categories:</div>
            <ul className="space-y-1">
              <li className="flex items-center">
                <span className="w-4 h-4 bg-green-100 text-green-800 rounded text-xs flex items-center justify-center mr-2">A</span>
                <span>90-100%: 🏆 Excellent</span>
              </li>
              <li className="flex items-center">
                <span className="w-4 h-4 bg-blue-100 text-blue-800 rounded text-xs flex items-center justify-center mr-2">B</span>
                <span>75-89%: 👍 Good</span>
              </li>
              <li className="flex items-center">
                <span className="w-4 h-4 bg-yellow-100 text-yellow-800 rounded text-xs flex items-center justify-center mr-2">C</span>
                <span>60-74%: ⚠️ Needs Improvement</span>
              </li>
              <li className="flex items-center">
                <span className="w-4 h-4 bg-red-100 text-red-800 rounded text-xs flex items-center justify-center mr-2">D</span>
                <span>Below 60%: 🚨 Critical Attention Needed</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}