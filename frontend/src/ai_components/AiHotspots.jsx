import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Circle, Popup } from "react-leaflet";
import axios from "axios";
import "leaflet/dist/leaflet.css";

export default function AiHotspots() {
  const [clusters, setClusters] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);

  // Fetch AI clusters
  const fetchClusters = async () => {
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("mapzy_token");
      if (!token) {
        throw new Error("Not authenticated");
      }

      // First get complaints
      const complaintsRes = await axios.get(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/complaints`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { limit: 1000 }
        }
      );

      const complaints = complaintsRes.data;
      
      if (complaints.length === 0) {
        setClusters([]);
        setHotspots([]);
        setStats({ total_complaints: 0, cluster_count: 0, hotspot_count: 0 });
        return;
      }

      // Prepare data for AI clustering
      const complaintData = complaints.map(c => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        severity: c.severity,
        description: c.description,
        status: c.status
      }));

      // Call Python AI service
      const aiResponse = await axios.post(
        `${import.meta.env.VITE_AI_URL || "http://localhost:8000"}/api/ai/cluster`,
        {
          complaints: complaintData,
          eps_km: 0.5,  // Cluster radius in km
          min_samples: 3  // Minimum complaints to form cluster
        }
      );

      setClusters(aiResponse.data.clusters);
      setHotspots(aiResponse.data.hotspots);
      setStats(aiResponse.data.statistics);
      
    } catch (err) {
      console.error("AI Clustering Error:", err);
      setError("Failed to load AI clusters. Using fallback analysis.");
      
      // Fallback: Simple clustering
      const fallbackResult = simpleFallbackClustering();
      setClusters(fallbackResult.clusters);
      setHotspots(fallbackResult.hotspots);
      setStats(fallbackResult.statistics);
    } finally {
      setLoading(false);
    }
  };

  // Simple fallback clustering (if AI service is down)
  const simpleFallbackClustering = () => {
    // This would use the existing complaints data
    // For now, return empty with message
    return {
      clusters: [],
      hotspots: [],
      statistics: {
        total_complaints: 0,
        cluster_count: 0,
        hotspot_count: 0,
        message: "AI service unavailable"
      }
    };
  };

  useEffect(() => {
    fetchClusters();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchClusters, 30000);
    return () => clearInterval(interval);
  }, []);

  // Get color based on priority level
  const getClusterColor = (priority) => {
    if (priority >= 80) return "#ff0000"; // Red - Critical
    if (priority >= 60) return "#ff6600"; // Orange - High
    if (priority >= 40) return "#ffcc00"; // Yellow - Medium
    return "#00cc00"; // Green - Low
  };

  // Get hotspot severity label
  const getHotspotLabel = (hotspot) => {
    if (hotspot.priority_level >= 80) return "🔥 Critical Hotspot";
    if (hotspot.priority_level >= 60) return "⚠️ High Priority";
    if (hotspot.priority_level >= 40) return "🔶 Medium Priority";
    return "🟢 Low Priority";
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              🧠 AI-Powered Hotspot Detection
            </h2>
            <p className="text-xs text-gray-600">
              Machine learning identifies urban issue clusters automatically
            </p>
          </div>
          <button
            onClick={fetchClusters}
            disabled={loading}
            className="text-sm bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg flex items-center gap-2 transition"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
                Refresh AI Analysis
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="px-4 py-3 bg-gray-50 border-b">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-xs text-gray-500">Total Complaints</div>
              <div className="text-lg font-bold text-gray-800">{stats.total_complaints}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Clusters Found</div>
              <div className="text-lg font-bold text-blue-600">{stats.cluster_count}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Hotspots</div>
              <div className="text-lg font-bold text-red-600">{stats.hotspot_count}</div>
            </div>
          </div>
          {stats.clustering_percentage && (
            <div className="mt-2">
              <div className="text-xs text-gray-500 mb-1">
                Clustered: {stats.clustering_percentage}% of complaints
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full" 
                  style={{ width: `${stats.clustering_percentage}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center text-red-700">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className="flex-1 p-4">
        <div className="h-[400px] rounded-lg overflow-hidden border border-gray-200">
          <MapContainer
            center={[28.61, 77.20]}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Draw clusters on map */}
            {clusters.map((cluster) => (
              <Circle
                key={cluster.cluster_id}
                center={[cluster.center.lat, cluster.center.lng]}
                radius={cluster.radius_km * 1000} // Convert km to meters
                pathOptions={{
                  fillColor: getClusterColor(cluster.priority_level),
                  color: getClusterColor(cluster.priority_level),
                  fillOpacity: cluster.is_hotspot ? 0.3 : 0.2,
                  weight: cluster.is_hotspot ? 3 : 2,
                  opacity: 0.8
                }}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold text-gray-800">
                      {cluster.is_hotspot ? "🔥 Hotspot" : "📊 Cluster"} #{cluster.cluster_id}
                    </h3>
                    <div className="text-sm space-y-1 mt-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Complaints:</span>
                        <span className="font-medium">{cluster.total_complaints}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Avg Severity:</span>
                        <span className="font-medium">{cluster.avg_severity.toFixed(1)}/5</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Priority:</span>
                        <span className="font-medium">{cluster.priority_level.toFixed(0)}/100</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Radius:</span>
                        <span className="font-medium">{cluster.radius_km.toFixed(1)} km</span>
                      </div>
                    </div>
                    {cluster.is_hotspot && (
                      <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700">
                        ⚠️ High priority area requiring immediate attention
                      </div>
                    )}
                  </div>
                </Popup>
              </Circle>
            ))}
          </MapContainer>
        </div>

        {/* Hotspot List */}
        {hotspots.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2">
              🔥 Identified Hotspots ({hotspots.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {hotspots.map((hotspot) => (
                <div
                  key={hotspot.cluster_id}
                  className="p-3 border rounded-lg hover:bg-gray-50 transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-800">
                          Hotspot #{hotspot.cluster_id}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          hotspot.priority_level >= 80 ? "bg-red-100 text-red-700" :
                          hotspot.priority_level >= 60 ? "bg-orange-100 text-orange-700" :
                          "bg-yellow-100 text-yellow-700"
                        }`}>
                          {getHotspotLabel(hotspot)}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {hotspot.total_complaints} complaints • 
                        Avg severity: {hotspot.avg_severity.toFixed(1)} • 
                        Radius: {hotspot.radius_km.toFixed(1)}km
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold" style={{ color: getClusterColor(hotspot.priority_level) }}>
                        {hotspot.priority_level.toFixed(0)}
                      </div>
                      <div className="text-xs text-gray-500">Priority</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info Panel */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start">
            <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div className="text-sm text-blue-800">
              <span className="font-medium">How AI Clustering Works:</span> 
              <span className="ml-1">ML algorithm groups nearby complaints, calculates severity density, and identifies high-priority hotspots automatically.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}