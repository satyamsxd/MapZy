import { MapContainer, TileLayer, useMapEvents, useMap } from "react-leaflet";
import { useEffect, useState, useCallback, useRef, memo } from "react";
import axios from "axios";
import { debounce } from "lodash";
import L from "leaflet";

// Memoized heat layer to prevent unnecessary re-renders
const HeatLayer = memo(({ points, intensityMap }) => {
    const map = useMap();
    const heatLayerRef = useRef(null);
    
    useEffect(() => {
        if (!map || points.length === 0) return;
        
        if (heatLayerRef.current) {
            heatLayerRef.current.remove();
        }
        
        // Prepare heat points with intensity mapping
        const heatPoints = points.map(point => {
            const intensity = intensityMap 
                ? intensityMap(point.intensity || point.severity)
                : point.severity / 5;
            return [point.lat, point.lng, Math.min(intensity, 1.0)];
        });
        
        heatLayerRef.current = L.heatLayer(heatPoints, {
            radius: calculateRadius(map.getZoom()),
            blur: 15,
            maxZoom: 18,
            minOpacity: 0.3,
            gradient: {
                0.1: 'blue',
                0.3: 'cyan',
                0.5: 'lime',
                0.7: 'yellow',
                1.0: 'red'
            }
        }).addTo(map);
        
        return () => {
            if (heatLayerRef.current) {
                heatLayerRef.current.remove();
            }
        };
    }, [points, map, intensityMap]);
    
    return null;
});

// Grid layer for large datasets
const GridLayer = memo(({ gridData, onGridClick }) => {
    const map = useMap();
    const gridLayersRef = useRef([]);
    
    useEffect(() => {
        if (!map || !gridData || gridData.length === 0) return;
        
        // Clear previous layers
        gridLayersRef.current.forEach(layer => layer.remove());
        gridLayersRef.current = [];
        
        // Create grid cells
        gridData.forEach(grid => {
            const color = getColorForDensity(grid.count, grid.avg_severity);
            const opacity = Math.min(grid.count / 50, 0.7);
            
            const bounds = [
                [grid.grid_lat - grid.gridSize?.lat/2 || 0.005, grid.grid_lng - grid.gridSize?.lng/2 || 0.005],
                [grid.grid_lat + grid.gridSize?.lat/2 || 0.005, grid.grid_lng + grid.gridSize?.lng/2 || 0.005]
            ];
            
            const rectangle = L.rectangle(bounds, {
                color: color,
                fillColor: color,
                fillOpacity: opacity,
                weight: 1,
                opacity: 0.8
            }).addTo(map);
            
            // Add popup with grid info
            rectangle.bindPopup(`
                <div style="padding: 8px; min-width: 200px;">
                    <h4 style="margin: 0 0 8px 0; font-weight: bold;">
                        Area: ${grid.count} complaints
                    </h4>
                    <p style="margin: 4px 0; font-size: 12px;">
                        <b>Avg Severity:</b> ${grid.avg_severity?.toFixed(1) || 'N/A'}/5<br>
                        <b>Pending:</b> ${grid.pending || 0}<br>
                        <b>Recent (24h):</b> ${grid.recent_24h || 0}<br>
                        <b>Sample Complaints:</b> ${grid.sample_complaints?.length || 0}
                    </p>
                </div>
            `);
            
            // Add click handler
            rectangle.on('click', () => {
                if (onGridClick) {
                    onGridClick(grid);
                }
                map.setView([grid.grid_lat, grid.grid_lng], map.getZoom() + 2);
            });
            
            gridLayersRef.current.push(rectangle);
        });
        
        return () => {
            gridLayersRef.current.forEach(layer => layer.remove());
        };
    }, [gridData, map, onGridClick]);
    
    return null;
});

// Cluster layer for AI clustering
const ClusterLayer = memo(({ clusters, onClusterClick }) => {
    const map = useMap();
    const clusterLayersRef = useRef([]);
    
    useEffect(() => {
        if (!map || !clusters || clusters.length === 0) return;
        
        // Clear previous layers
        clusterLayersRef.current.forEach(layer => layer.remove());
        clusterLayersRef.current = [];
        
        clusters.forEach(cluster => {
            const color = getClusterColor(cluster.priority_level);
            const radius = cluster.radius_km * 1000; // Convert to meters
            
            const circle = L.circle([cluster.center.lat, cluster.center.lng], {
                radius: radius,
                color: color,
                fillColor: color,
                fillOpacity: cluster.is_hotspot ? 0.3 : 0.2,
                weight: cluster.is_hotspot ? 3 : 2,
                opacity: 0.8
            }).addTo(map);
            
            // Add popup
            circle.bindPopup(`
                <div style="padding: 8px; min-width: 220px;">
                    <h4 style="margin: 0 0 8px 0; font-weight: bold;">
                        ${cluster.is_hotspot ? '🔥 Hotspot' : '📊 Cluster'} #${cluster.cluster_id}
                    </h4>
                    <p style="margin: 4px 0; font-size: 12px;">
                        <b>Complaints:</b> ${cluster.total_complaints}<br>
                        <b>Avg Severity:</b> ${cluster.avg_severity.toFixed(1)}/5<br>
                        <b>Priority:</b> ${cluster.priority_level.toFixed(0)}/100<br>
                        <b>Radius:</b> ${cluster.radius_km.toFixed(1)} km
                    </p>
                    ${cluster.is_hotspot ? 
                        '<div style="margin-top: 8px; padding: 4px; background: #fee; border-radius: 4px; font-size: 11px; color: #c00;">⚠️ High priority area</div>' : 
                        ''
                    }
                </div>
            `);
            
            // Add click handler
            circle.on('click', () => {
                if (onClusterClick) {
                    onClusterClick(cluster);
                }
            });
            
            clusterLayersRef.current.push(circle);
        });
        
        return () => {
            clusterLayersRef.current.forEach(layer => layer.remove());
        };
    }, [clusters, map, onClusterClick]);
    
    return null;
});

// Main Optimized Heatmap Component
export default function OptimizedHeatmap({ 
    filters = {}, 
    onDataLoad,
    onError,
    initialCenter = [28.61, 77.20],
    initialZoom = 12,
    showControls = true
}) {
    const mapRef = useRef(null);
    const [heatmapData, setHeatmapData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [viewType, setViewType] = useState('adaptive'); // 'points', 'grid', 'clusters', 'adaptive'
    const [bounds, setBounds] = useState(null);
    const [zoom, setZoom] = useState(initialZoom);
    const [stats, setStats] = useState(null);
    
    // Debounced data fetching
    const fetchHeatmapData = useCallback(
        debounce(async (bounds, zoom, filters, viewType) => {
            try {
                setLoading(true);
                setError(null);
                
                const token = localStorage.getItem("mapzy_token");
                if (!token) throw new Error("Not authenticated");
                
                // Determine aggregation type based on zoom and view type
                let aggregation = 'adaptive';
                if (viewType === 'grid' || zoom <= 12) {
                    aggregation = 'grid';
                } else if (viewType === 'clusters' || (zoom > 12 && zoom <= 14)) {
                    aggregation = 'cluster';
                } else {
                    aggregation = 'point';
                }
                
                const response = await axios.get(
                    `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/heatmap/data`,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                        params: {
                            bounds: bounds.join(','),
                            zoom,
                            filters: JSON.stringify(filters),
                            aggregation
                        }
                    }
                );
                
                setHeatmapData(response.data);
                if (onDataLoad) onDataLoad(response.data);
                
            } catch (err) {
                console.error("Heatmap data fetch error:", err);
                setError(err.message);
                if (onError) onError(err);
            } finally {
                setLoading(false);
            }
        }, 500), // 500ms debounce
        []
    );
    
    // Fetch stats on mount
    useEffect(() => {
        fetchStats();
    }, []);
    
    const fetchStats = async () => {
        try {
            const token = localStorage.getItem("mapzy_token");
            const response = await axios.get(
                `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/heatmap/stats`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setStats(response.data);
        } catch (err) {
            console.error("Stats fetch error:", err);
        }
    };
    
    // Handle map movement
    const handleMoveEnd = useCallback(() => {
        if (!mapRef.current) return;
        
        const map = mapRef.current;
        const bounds = map.getBounds();
        const zoom = map.getZoom();
        
        setBounds([
            bounds.getSouthWest().lng,
            bounds.getSouthWest().lat,
            bounds.getNorthEast().lng,
            bounds.getNorthEast().lat
        ]);
        setZoom(zoom);
        
        fetchHeatmapData(
            [bounds.getSouthWest().lng, bounds.getSouthWest().lat, 
             bounds.getNorthEast().lng, bounds.getNorthEast().lat],
            zoom,
            filters,
            viewType
        );
    }, [fetchHeatmapData, filters, viewType]);
    
    // Map event handler component
    function MapEventHandler() {
        const map = useMap();
        
        useEffect(() => {
            mapRef.current = map;
            
            // Initial data fetch
            const bounds = map.getBounds();
            handleMoveEnd();
            
            // Set up event listeners
            map.on('moveend', handleMoveEnd);
            map.on('zoomend', handleMoveEnd);
            
            return () => {
                map.off('moveend', handleMoveEnd);
                map.off('zoomend', handleMoveEnd);
            };
        }, [map, handleMoveEnd]);
        
        return null;
    }
    
    // Helper functions
    function calculateRadius(currentZoom) {
        if (currentZoom <= 10) return 35;
        if (currentZoom <= 12) return 25;
        if (currentZoom <= 14) return 15;
        return 10;
    }
    
    function getColorForDensity(count, severity) {
        const densityScore = Math.min(count * 2 + (severity || 3) * 10, 100);
        if (densityScore >= 80) return '#ff4444';
        if (densityScore >= 60) return '#ff8844';
        if (densityScore >= 40) return '#ffaa44';
        if (densityScore >= 20) return '#ffff44';
        return '#aaff44';
    }
    
    function getClusterColor(priority) {
        if (priority >= 80) return '#ff4444';
        if (priority >= 60) return '#ff8844';
        if (priority >= 40) return '#ffaa44';
        return '#ffff44';
    }
    
    function getIntensityMap(type) {
        switch(type) {
            case 'severity':
                return (severity) => severity / 5;
            case 'recent':
                return (severity, timestamp) => {
                    const daysOld = (Date.now() - new Date(timestamp).getTime()) / (1000 * 60 * 60 * 24);
                    return Math.max(0.1, 1 - (daysOld / 30));
                };
            default:
                return (severity) => severity / 5;
        }
    }
    
    return (
        <div className="h-full w-full relative">
            {/* Controls */}
            {showControls && (
                <div className="absolute top-4 right-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg shadow-lg p-4">
                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                View Type
                            </label>
                            <select 
                                value={viewType}
                                onChange={(e) => setViewType(e.target.value)}
                                className="text-sm border rounded px-3 py-1.5 w-full"
                            >
                                <option value="adaptive">Adaptive (Recommended)</option>
                                <option value="points">Points</option>
                                <option value="grid">Grid</option>
                                <option value="clusters">Clusters</option>
                            </select>
                        </div>
                        
                        {stats && (
                            <div className="text-xs text-gray-600 space-y-1">
                                <div className="flex justify-between">
                                    <span>Total:</span>
                                    <span className="font-medium">{stats.total_complaints}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Pending:</span>
                                    <span className="font-medium text-orange-600">{stats.pending}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>24h New:</span>
                                    <span className="font-medium text-blue-600">{stats.last_24h}</span>
                                </div>
                            </div>
                        )}
                        
                        {loading && (
                            <div className="text-xs text-blue-600 flex items-center">
                                <svg className="animate-spin h-3 w-3 mr-2" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                </svg>
                                Loading data...
                            </div>
                        )}
                    </div>
                </div>
            )}
            
            {/* Error Display */}
            {error && (
                <div className="absolute top-4 left-4 z-[1000] bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm max-w-md">
                    <div className="flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        {error}
                    </div>
                </div>
            )}
            
            {/* Loading Overlay */}
            {loading && !heatmapData && (
                <div className="absolute inset-0 bg-white/80 z-50 flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="text-sm text-gray-600 mt-3">Loading heatmap data...</p>
                        <p className="text-xs text-gray-500 mt-1">Zoom level: {zoom}</p>
                    </div>
                </div>
            )}
            
            {/* Map Container */}
            <MapContainer
                center={initialCenter}
                zoom={initialZoom}
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={true}
                preferCanvas={true} // Better performance
                maxZoom={18}
                minZoom={8}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                <MapEventHandler />
                
                {/* Render appropriate layer based on data type */}
                {heatmapData && heatmapData.type === 'grid' && (
                    <GridLayer 
                        gridData={heatmapData.data}
                        onGridClick={(grid) => console.log('Grid clicked:', grid)}
                    />
                )}
                
                {heatmapData && heatmapData.type === 'clusters' && (
                    <ClusterLayer 
                        clusters={heatmapData.clusters}
                        onClusterClick={(cluster) => console.log('Cluster clicked:', cluster)}
                    />
                )}
                
                {heatmapData && heatmapData.type === 'points' && (
                    <HeatLayer 
                        points={heatmapData.data}
                        intensityMap={getIntensityMap('severity')}
                    />
                )}
            </MapContainer>
            
            {/* Legend */}
            <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-3 rounded-lg shadow text-sm z-[1000]">
                <div className="font-medium mb-2">Heatmap Legend</div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-500 rounded opacity-70"></div>
                        <span className="text-xs">High Density/High Severity</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-yellow-500 rounded opacity-70"></div>
                        <span className="text-xs">Medium</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-500 rounded opacity-70"></div>
                        <span className="text-xs">Low Density/Low Severity</span>
                    </div>
                    {heatmapData?.type === 'grid' && (
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border border-gray-400 bg-transparent"></div>
                            <span className="text-xs">Grid Cell (click to zoom)</span>
                        </div>
                    )}
                </div>
                <div className="mt-2 text-xs text-gray-500">
                    Showing {heatmapData?.totalPoints || 0} points
                </div>
            </div>
            
            {/* Performance Stats */}
            {process.env.NODE_ENV === 'development' && heatmapData && (
                <div className="absolute top-20 right-4 bg-black/70 text-white text-xs p-2 rounded z-[1000]">
                    <div>Type: {heatmapData.type}</div>
                    <div>Points: {heatmapData.totalPoints || heatmapData.data?.length}</div>
                    <div>Zoom: {zoom}</div>
                    <div>Grid Size: {heatmapData.gridSize?.lat?.toFixed(3)}°</div>
                </div>
            )}
        </div>
    );
}

// Add these helper functions
OptimizedHeatmap.defaultProps = {
    filters: {},
    initialCenter: [28.61, 77.20],
    initialZoom: 12,
    showControls: true
};