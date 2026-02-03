import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Leaderboard() {
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [timeRange, setTimeRange] = useState('monthly');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [timeRange]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('mapzy_token');
      
      // This would be a real API endpoint
      // For now, using mock data
      const mockData = [
        { rank: 1, area: "South Delhi", admin: "Rajesh Kumar", 
          resolved: 245, pending: 12, avgTime: "2.3 days", score: 98 },
        { rank: 2, area: "Central Delhi", admin: "Priya Sharma", 
          resolved: 198, pending: 18, avgTime: "3.1 days", score: 92 },
        { rank: 3, area: "West Delhi", admin: "Amit Patel", 
          resolved: 176, pending: 24, avgTime: "4.2 days", score: 85 },
        { rank: 4, area: "North Delhi", admin: "Sneha Gupta", 
          resolved: 154, pending: 31, avgTime: "5.1 days", score: 78 },
        { rank: 5, area: "East Delhi", admin: "Vikram Singh", 
          resolved: 132, pending: 28, avgTime: "4.8 days", score: 75 },
      ];
      
      setLeaderboardData(mockData);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">🏆 Municipal Performance Leaderboard</h2>
          <p className="text-gray-600 text-sm">Top performing administrative areas</p>
        </div>
        <select 
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="border rounded px-3 py-2 text-sm"
        >
          <option value="weekly">This Week</option>
          <option value="monthly">This Month</option>
          <option value="quarterly">This Quarter</option>
          <option value="yearly">This Year</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-2">Loading leaderboard...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Rank</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Area</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Admin</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Resolved</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Pending</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Avg. Time</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-700">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {leaderboardData.map((item) => (
                <tr key={item.rank} className="hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      item.rank === 1 ? 'bg-yellow-100 text-yellow-800' :
                      item.rank === 2 ? 'bg-gray-100 text-gray-800' :
                      item.rank === 3 ? 'bg-orange-100 text-orange-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {item.rank}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium">{item.area}</td>
                  <td className="py-3 px-4">{item.admin}</td>
                  <td className="py-3 px-4">
                    <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                      {item.resolved}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">
                      {item.pending}
                    </span>
                  </td>
                  <td className="py-3 px-4">{item.avgTime}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center">
                      <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full" 
                          style={{ width: `${item.score}%` }}
                        ></div>
                      </div>
                      <span className="font-bold">{item.score}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <div className="text-sm text-blue-800">
            <span className="font-medium">Scoring Methodology:</span> 
            <span className="ml-1">Based on resolution rate, average resolution time, citizen satisfaction, and complaint severity handling.</span>
          </div>
        </div>
      </div>
    </div>
  );
}