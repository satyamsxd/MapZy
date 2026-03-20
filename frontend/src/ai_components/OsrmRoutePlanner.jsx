import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import axios from 'axios';

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom icons
const startIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const endIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

export default function OsrmRoutePlanner() {
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const startMarkerRef = useRef(null);
  const endMarkerRef = useRef(null);
  const routingControlRef = useRef(null);
  
  // Use refs for real-time state in event handlers
  const startPointRef = useRef(null);
  const endPointRef = useRef(null);
  
  // State for UI updates
  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [riskAnalysis, setRiskAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [instructions, setInstructions] = useState('Click to set START point');

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    console.log("=== INITIALIZING MAP ===");
    
    // Create map
    mapRef.current = L.map(mapContainerRef.current, { zoomControl: false }).setView([28.61, 77.20], 13);

    // Add zoom control (top-right)
    L.control.zoom({ position: 'topright' }).addTo(mapRef.current);
    
    // CartoDB Voyager — modern, clean style ideal for route visualization
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
    }).addTo(mapRef.current);

    // Add click handler
    mapRef.current.on('click', handleMapClick);

    console.log("Map initialized successfully");

    return () => {
      if (mapRef.current) {
        mapRef.current.off('click', handleMapClick);
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Sync refs with state
  useEffect(() => {
    startPointRef.current = startPoint;
  }, [startPoint]);

  useEffect(() => {
    endPointRef.current = endPoint;
  }, [endPoint]);

  // Handle map clicks
  const handleMapClick = (e) => {
    const clickedPoint = { lat: e.latlng.lat, lng: e.latlng.lng };
    
    console.log("=== MAP CLICK ===");
    console.log("Clicked at:", clickedPoint);
    console.log("Current startPoint:", startPointRef.current);
    console.log("Current endPoint:", endPointRef.current);
    
    // Check using refs for real-time values
    if (!startPointRef.current) {
      console.log("Setting START point");
      setStartPoint(clickedPoint);
      addMarker(clickedPoint, 'start');
      setInstructions('Now click to set END point');
    } 
    else if (!endPointRef.current) {
      console.log("Setting END point");
      setEndPoint(clickedPoint);
      addMarker(clickedPoint, 'end');
      setInstructions('Route will calculate automatically...');
      
      // Calculate route after a short delay
      setTimeout(() => {
        calculateRoute();
      }, 500);
    }
    else {
      console.log("Both points already set");
      setInstructions('Clear points first or drag markers to adjust');
    }
  };

  // Add marker to map
  const addMarker = (latlng, type) => {
    if (!mapRef.current) return;
    
    console.log(`Adding ${type} marker at:`, latlng);
    
    // Remove old marker of same type if exists
    if (type === 'start' && startMarkerRef.current) {
      mapRef.current.removeLayer(startMarkerRef.current);
    }
    if (type === 'end' && endMarkerRef.current) {
      mapRef.current.removeLayer(endMarkerRef.current);
    }
    
    // Create new marker
    const icon = type === 'start' ? startIcon : endIcon;
    const marker = L.marker(latlng, { 
      icon, 
      draggable: true,
      autoPan: true
    });
    
    marker.addTo(mapRef.current);
    marker.bindPopup(`${type === 'start' ? '🚦 Start' : '🏁 End'} Point`).openPopup();
    
    // Handle marker drag
    marker.on('dragend', (e) => {
      const newPos = e.target.getLatLng();
      console.log(`${type} marker dragged to:`, newPos);
      
      if (type === 'start') {
        setStartPoint({ lat: newPos.lat, lng: newPos.lng });
      } else {
        setEndPoint({ lat: newPos.lat, lng: newPos.lng });
      }
      
      // Recalculate route if both points exist
      if (startPointRef.current && endPointRef.current) {
        setTimeout(() => {
          calculateRoute();
        }, 300);
      }
    });
    
    // Save reference
    if (type === 'start') {
      startMarkerRef.current = marker;
    } else {
      endMarkerRef.current = marker;
    }
    
    console.log(`${type} marker added successfully`);
  };

  // Calculate route using OSRM
  const calculateRoute = async () => {
    if (!startPointRef.current || !endPointRef.current) {
      setError('Please set both start and end points');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setInstructions('Calculating optimal route...');
      
      console.log("Calculating route from:", startPointRef.current, "to:", endPointRef.current);

      // Remove existing route
      if (routingControlRef.current) {
        mapRef.current.removeControl(routingControlRef.current);
        routingControlRef.current = null;
      }

      // Clear previous risk layers
      if (window.riskLayers) {
        window.riskLayers.forEach(layer => {
          if (layer && layer.remove) {
            mapRef.current.removeLayer(layer);
          }
        });
        window.riskLayers = [];
      }

      // Create OSRM routing control
      routingControlRef.current = L.Routing.control({
        waypoints: [
          L.latLng(startPointRef.current.lat, startPointRef.current.lng),
          L.latLng(endPointRef.current.lat, endPointRef.current.lng)
        ],
        router: L.Routing.osrmv1({
          serviceUrl: 'https://router.project-osrm.org/route/v1',
          profile: 'driving'
        }),
        routeWhileDragging: true,
        showAlternatives: false,
        lineOptions: {
          styles: [
            { color: '#4f46e5', opacity: 0.9, weight: 6 },
            { color: '#818cf8', opacity: 0.4, weight: 12 }
          ]
        },
        createMarker: () => null, // We create our own markers
        show: false, // Don't show instructions panel
        addWaypoints: false,
        draggableWaypoints: true
      }).addTo(mapRef.current);

      // Listen for route calculation
      routingControlRef.current.on('routesfound', async (e) => {
        console.log("Route found:", e.routes);
        if (e.routes && e.routes.length > 0) {
          const route = e.routes[0];
          const routeData = {
            distance: route.summary.totalDistance,
            time: route.summary.totalTime,
            coordinates: route.coordinates
          };
          
          setRouteInfo(routeData);
          setInstructions('Analyzing route safety with AI...');
          
          // Analyze route for safety
          await analyzeRouteSafety(route.coordinates, routeData);
        }
      });

      routingControlRef.current.on('routingerror', (err) => {
        console.error('Routing error:', err);
        setError('Failed to calculate route. Please try different points.');
        setInstructions('Route calculation failed');
      });

      // Force route calculation
      routingControlRef.current.route();

    } catch (err) {
      console.error('Route calculation error:', err);
      setError('Route service unavailable. Please try again.');
      setInstructions('Service error');
    } finally {
      setLoading(false);
    }
  };

  // Analyze route safety with AI
  const analyzeRouteSafety = async (coordinates, routeData) => {
    try {
      const token = localStorage.getItem('mapzy_token');
      if (!token) {
        throw new Error('Authentication required');
      }

      // Prepare coordinates for analysis
      const coordArray = coordinates.map(coord => [coord.lat, coord.lng]);
      
      // Try real AI endpoint
      try {
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/ai/analyze-route`,
          {
            start_lat: startPointRef.current.lat,
            start_lng: startPointRef.current.lng,
            end_lat: endPointRef.current.lat,
            end_lng: endPointRef.current.lng
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );

        console.log("AI Analysis Response:", response.data);
        
        const aiData = response.data;
        const analysis = {
          overallRisk: aiData.overallRisk || aiData.safe_route?.avg_risk || 50,
          segments: aiData.segments || [],
          recommendation: aiData.recommendation || aiData.comparison?.recommendation || "Route analyzed",
          highRiskSegments: aiData.highRiskSegments || aiData.safe_route?.high_risk_segments || 0,
          dataSource: "real_ai",
          isFallback: false,
          complaintsCount: aiData.complaints_count || 0
        };
        
        setRiskAnalysis(analysis);
        setInstructions('AI analysis complete!');
        
        // Visualize risk on map
        visualizeRiskOnMap(coordinates, analysis);
        
      } catch (aiError) {
        console.log("Real AI failed, trying demo:", aiError.message);
        
        // Fallback to demo endpoint
        const demoResponse = await axios.post(
          `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/ai/analyze-route-demo`,
          {
            coordinates: coordArray,
            distance: routeData.distance || 0
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        setRiskAnalysis({
          ...demoResponse.data,
          dataSource: "demo",
          isFallback: true
        });
        
        setInstructions('Using demo analysis');
        visualizeRiskOnMap(coordinates, demoResponse.data);
      }

    } catch (err) {
      console.error('Safety analysis error:', err);
      
      // Create basic demo data
      const demoData = {
        overallRisk: 35,
        recommendation: "Basic analysis complete. Route looks relatively safe.",
        segments: Array(5).fill(0).map((_, i) => ({
          index: i,
          risk: Math.floor(Math.random() * 100),
          distance: (routeData?.distance || 10000) / 5,
          issueCount: Math.floor(Math.random() * 5)
        })),
        highRiskSegments: 1,
        dataSource: "offline",
        isFallback: true
      };
      
      setRiskAnalysis(demoData);
      setInstructions('Using offline analysis');
      setError('AI service unavailable. Using basic analysis.');
      
      visualizeRiskOnMap(coordinates, demoData);
    }
  };

  // Visualize risk on map
  const visualizeRiskOnMap = (coordinates, analysis) => {
    if (!mapRef.current || !coordinates || coordinates.length < 2) return;

    // Clear previous risk layers
    if (window.riskLayers) {
      window.riskLayers.forEach(layer => {
        if (layer && layer.remove) {
          mapRef.current.removeLayer(layer);
        }
      });
    }
    
    window.riskLayers = [];

    // Create segments
    const segmentCount = Math.min(coordinates.length - 1, 10);
    const segmentSize = Math.floor((coordinates.length - 1) / segmentCount);
    
    for (let i = 0; i < segmentCount; i++) {
      const startIdx = Math.min(i * segmentSize, coordinates.length - 2);
      const endIdx = Math.min(startIdx + segmentSize, coordinates.length - 1);
      
      if (startIdx >= endIdx) continue;
      
      const start = coordinates[startIdx];
      const end = coordinates[endIdx];
      
      // Get risk from analysis or use random
      const segmentRisk = analysis.segments && analysis.segments[i] 
        ? analysis.segments[i].risk 
        : Math.random() * 100;
      
      const color = getRiskColor(segmentRisk);
      
      const polyline = L.polyline([start, end], {
        color: color,
        weight: 8,
        opacity: 0.7,
        className: 'risk-layer'
      }).addTo(mapRef.current);
      
      polyline.bindPopup(`
        <div style="padding: 8px; min-width: 180px;">
          <strong>Segment ${i + 1}</strong><br>
          Risk Level: ${Math.round(segmentRisk)}/100<br>
          Status: ${segmentRisk > 70 ? '⚠️ High Risk' : segmentRisk > 40 ? '🟡 Medium Risk' : '🟢 Low Risk'}
        </div>
      `);
      
      window.riskLayers.push(polyline);
    }
  };

  // Get color based on risk
  const getRiskColor = (risk) => {
    if (risk >= 70) return '#ff4444';
    if (risk >= 40) return '#ffaa00';
    return '#44ff44';
  };

  // Format distance
  const formatDistance = (meters) => {
    if (!meters) return '--';
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  };

  // Format time
  const formatTime = (seconds) => {
    if (!seconds) return '--';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes} min`;
  };

  // Reset everything
  const resetAll = () => {
    console.log("Resetting all...");
    
    setStartPoint(null);
    setEndPoint(null);
    setRouteInfo(null);
    setRiskAnalysis(null);
    setInstructions('Click to set START point');
    setError('');
    
    startPointRef.current = null;
    endPointRef.current = null;
    
    // Remove markers
    if (startMarkerRef.current) {
      mapRef.current.removeLayer(startMarkerRef.current);
      startMarkerRef.current = null;
    }
    if (endMarkerRef.current) {
      mapRef.current.removeLayer(endMarkerRef.current);
      endMarkerRef.current = null;
    }
    
    // Remove route
    if (routingControlRef.current) {
      mapRef.current.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }
    
    // Clear risk layers
    if (window.riskLayers) {
      window.riskLayers.forEach(layer => {
        if (layer && layer.remove) {
          mapRef.current.removeLayer(layer);
        }
      });
      window.riskLayers = [];
    }
  };

  // Set test points
  const setTestPoints = () => {
    resetAll();
    
    const testStart = { lat: 28.6139, lng: 77.2090 }; // Delhi
    const testEnd = { lat: 28.5355, lng: 77.3910 };   // Noida
    
    // Set start point
    setTimeout(() => {
      setStartPoint(testStart);
      addMarker(testStart, 'start');
      
      // Set end point after delay
      setTimeout(() => {
        setEndPoint(testEnd);
        addMarker(testEnd, 'end');
        
        // Calculate route
        setTimeout(() => {
          calculateRoute();
        }, 500);
      }, 500);
    }, 100);
  };

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-emerald-50/80 to-brand-50/80">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              Safe Route Planner
            </h2>
            <p className="text-xs text-gray-500 mt-0.5 ml-9">{instructions}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={setTestPoints}
              className="text-xs bg-violet-100 text-violet-700 hover:bg-violet-200 px-3 py-2 rounded-xl font-semibold transition-colors"
              title="Set test points (Delhi to Noida)"
            >
              🧪 Test
            </button>
            <button
              onClick={resetAll}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-2 rounded-xl font-semibold transition-colors"
            >
              ↻ Reset
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 border-b">
          <div className="flex items-center text-red-700">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/80">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1">Start</label>
            <div className="text-xs p-2.5 bg-white border border-gray-200 rounded-xl font-mono text-gray-700">
              {startPoint
                ? <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>{startPoint.lat.toFixed(6)}, {startPoint.lng.toFixed(6)}</span>
                : <span className="text-gray-400">Click map to set</span>}
            </div>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1">End</label>
            <div className="text-xs p-2.5 bg-white border border-gray-200 rounded-xl font-mono text-gray-700">
              {endPoint
                ? <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span>{endPoint.lat.toFixed(6)}, {endPoint.lng.toFixed(6)}</span>
                : <span className="text-gray-400">Click map to set</span>}
            </div>
          </div>
          <button
            onClick={calculateRoute}
            disabled={!startPoint || !endPoint || loading}
            className={`text-xs px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 ${
              (!startPoint || !endPoint || loading)
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'btn-primary'
            }`}
          >
            {loading ? 'Calculating...' : '🗺️ Calculate Route'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Map - 70% */}
        <div className="flex-1 min-h-[400px] md:min-h-0 relative">
          <div 
            ref={mapContainerRef} 
            className="absolute inset-0 rounded-lg"
          />
          
          {loading && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white/95 backdrop-blur-xl rounded-2xl px-6 py-5 shadow-elevated flex flex-col items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 border-[3px] border-emerald-200 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-10 h-10 border-[3px] border-transparent border-t-emerald-600 rounded-full animate-spin"></div>
                </div>
                <p className="text-sm font-semibold text-gray-700">{instructions}</p>
              </div>
            </div>
          )}
          
          {/* Instructions Overlay */}
          {!startPoint && !loading && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-xl px-6 py-4 rounded-2xl shadow-elevated z-40 max-w-sm border border-white/30 animate-slide-down">
              <div className="text-center">
                <div className="text-sm font-bold text-brand-700 mb-2">How to Use</div>
                <div className="text-xs text-gray-600 text-left space-y-1.5">
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] font-bold">1</span> Click map to set <span className="font-semibold text-emerald-600">START</span></div>
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-lg bg-red-100 text-red-600 flex items-center justify-center text-[10px] font-bold">2</span> Click again to set <span className="font-semibold text-red-600">END</span></div>
                  <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-lg bg-brand-100 text-brand-600 flex items-center justify-center text-[10px] font-bold">3</span> Route calculates automatically</div>
                </div>
                <p className="mt-2.5 text-[10px] text-gray-400">Or use the 🧪 Test button</p>
              </div>
            </div>
          )}
          
          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-xl px-4 py-3 rounded-2xl shadow-elevated z-40 border border-white/30">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-2">Legend</div>
            <div className="space-y-1.5 text-[11px]">
              {[
                { color: "bg-emerald-500", label: "Start Point" },
                { color: "bg-red-500", label: "End Point" },
                { color: "bg-emerald-400", label: "Low Risk" },
                { color: "bg-amber-400", label: "Med Risk" },
                { color: "bg-red-400", label: "High Risk" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                  <span className="text-gray-600 font-medium">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Side Panel - 30% */}
        <div className="md:w-1/3 border-t md:border-t-0 md:border-l flex flex-col min-h-[300px] md:min-h-0">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-sm text-gray-500 mt-2">{instructions}</p>
              </div>
            </div>
          ) : routeInfo ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Data Source Indicator */}
              {riskAnalysis?.dataSource && (
                <div className={`text-xs px-3 py-1.5 rounded-full text-center ${
                  riskAnalysis.dataSource === "real_ai" ? "bg-green-100 text-green-800 border border-green-200" :
                  riskAnalysis.dataSource === "demo" ? "bg-yellow-100 text-yellow-800 border border-yellow-200" :
                  "bg-gray-100 text-gray-800 border border-gray-200"
                }`}>
                  {riskAnalysis.dataSource === "real_ai" ? "✅ Real AI Analysis" :
                   riskAnalysis.dataSource === "demo" ? "🟡 Demo Analysis" :
                   "⚪ Basic Analysis"}
                  {riskAnalysis.isFallback && " (Fallback Mode)"}
                </div>
              )}

              {/* Route Summary */}
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatDistance(routeInfo.distance)}
                  </div>
                  <div className="text-xs text-gray-600 mt-1">Total Distance</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {formatTime(routeInfo.time)}
                  </div>
                  <div className="text-xs text-gray-600 mt-1">Estimated Time</div>
                </div>
              </div>

              {/* Safety Score */}
              {riskAnalysis && (
                <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border">
                  <div className="text-sm text-gray-600 mb-1">Overall Safety Score</div>
                  <div className="text-4xl font-bold mb-2" style={{ color: getRiskColor(riskAnalysis.overallRisk) }}>
                    {Math.round(riskAnalysis.overallRisk)}/100
                  </div>
                  <div className="text-sm text-gray-700">
                    {riskAnalysis.overallRisk > 70 ? '⚠️ High Risk Area' :
                     riskAnalysis.overallRisk > 40 ? '🟡 Moderate Risk' :
                     '🟢 Generally Safe'}
                  </div>
                </div>
              )}

              {/* Recommendation */}
              {riskAnalysis?.recommendation && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <div>
                      <div className="text-sm font-medium text-blue-800 mb-1">AI Recommendation</div>
                      <div className="text-sm text-blue-700">{riskAnalysis.recommendation}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Risk Segments */}
              {riskAnalysis?.segments && riskAnalysis.segments.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Route Risk Breakdown
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {riskAnalysis.segments.map((segment, idx) => (
                      <div key={idx} className="text-xs p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">Segment {segment.index + 1}</span>
                          <span className="font-bold" style={{ color: getRiskColor(segment.risk) }}>
                            {Math.round(segment.risk)}/100
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-600 mt-1">
                          <span>{formatDistance((segment.distance || 0) * 1000)}</span>
                          <span>{segment.issueCount || 0} issues</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                          <div 
                            className="h-1.5 rounded-full"
                            style={{ 
                              width: `${Math.min(segment.risk, 100)}%`,
                              backgroundColor: getRiskColor(segment.risk)
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tips */}
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="text-xs font-medium text-green-800 mb-1">Tips:</div>
                <ul className="text-xs text-green-700 space-y-1">
                  <li className="flex items-start">
                    <span className="mr-1">•</span>
                    <span>Drag green/red markers to adjust route</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-1">•</span>
                    <span>Click on colored route segments for details</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-1">•</span>
                    <span>Red segments indicate high-risk areas</span>
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Plan Your Safe Route</h3>
              <p className="text-sm text-gray-500 mb-4">
                Click on the map to set start and end points
              </p>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="text-left p-2 bg-gray-50 rounded">
                  <div className="font-medium text-green-600">Green Marker</div>
                  <div className="text-gray-600">Start point</div>
                </div>
                <div className="text-left p-2 bg-gray-50 rounded">
                  <div className="font-medium text-red-600">Red Marker</div>
                  <div className="text-gray-600">End point</div>
                </div>
              </div>
              <button
                onClick={setTestPoints}
                className="mt-6 text-sm bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >
                Try with Test Points
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-t bg-gray-50">
        <div className="text-xs text-gray-600 flex justify-between items-center">
          <span>OSRM Routing • AI Safety Analysis • Real-time Urban Data</span>
          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
            {startPoint && endPoint ? 'Route Active' : 'Ready'}
          </span>
        </div>
      </div>
    </div>
  );
}