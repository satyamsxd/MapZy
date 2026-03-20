const axios = require('axios');

exports.clusterComplaints = async (req, res) => {
  try {
    // Fetch complaints from database
    const pool = require("../db");
    const complaintsResult = await pool.query(`
      SELECT 
        id,
        ST_Y(location::geometry) as lat,
        ST_X(location::geometry) as lng,
        severity,
        description,
        status
      FROM complaints
      WHERE status != 'RESOLVED'
      ORDER BY created_at DESC
      LIMIT 1000
    `);

    const complaints = complaintsResult.rows;
    
    if (complaints.length === 0) {
      return res.json({
        clusters: [],
        hotspots: [],
        statistics: {
          total_complaints: 0,
          cluster_count: 0,
          hotspot_count: 0
        }
      });
    }

    // Call Python AI service
    const pythonServiceURL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
    
    const response = await axios.post(
      `${pythonServiceURL}/api/ai/cluster`,
      {
        complaints: complaints,
        eps_km: req.body.eps_km || 0.5,
        min_samples: req.body.min_samples || 3
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    res.json(response.data);

  } catch (error) {
    console.error('AI Clustering Error:', error);
    
    // Fallback to simple grouping if AI service fails
    if (error.code === 'ECONNREFUSED') {
      console.log('Python AI service not available, using fallback clustering');
      
      // Simple fallback: group by rounded coordinates
      const complaints = await getComplaintsFromDB();
      const fallbackResult = simpleFallbackClustering(complaints);
      
      return res.json(fallbackResult);
    }
    
    res.status(500).json({
      error: 'Clustering failed',
      message: error.message
    });
  }
};

// Helper: fetch complaints from database
async function getComplaintsFromDB() {
  const pool = require("../db");
  const result = await pool.query(`
    SELECT 
      id,
      ST_Y(location::geometry) as lat,
      ST_X(location::geometry) as lng,
      severity,
      description,
      status
    FROM complaints
    WHERE status != 'RESOLVED'
    ORDER BY created_at DESC
    LIMIT 1000
  `);
  return result.rows;
}

// Simple fallback clustering function
function simpleFallbackClustering(complaints) {
  const clusters = {};
  
  complaints.forEach(complaint => {
    // Round coordinates to 2 decimal places (~1.1 km grid)
    const gridLat = Math.round(complaint.lat * 100) / 100;
    const gridLng = Math.round(complaint.lng * 100) / 100;
    const gridKey = `${gridLat},${gridLng}`;
    
    if (!clusters[gridKey]) {
      clusters[gridKey] = {
        complaint_ids: [],
        total_severity: 0,
        lat_sum: 0,
        lng_sum: 0
      };
    }
    
    clusters[gridKey].complaint_ids.push(complaint.id);
    clusters[gridKey].total_severity += complaint.severity;
    clusters[gridKey].lat_sum += complaint.lat;
    clusters[gridKey].lng_sum += complaint.lng;
  });
  
  // Convert to response format
  const resultClusters = Object.entries(clusters).map(([key, data], index) => {
    const total_complaints = data.complaint_ids.length;
    const avg_severity = data.total_severity / total_complaints;
    const center_lat = data.lat_sum / total_complaints;
    const center_lng = data.lng_sum / total_complaints;
    
    const is_hotspot = total_complaints >= 3;
    
    return {
      cluster_id: index,
      center: { lat: center_lat, lng: center_lng },
      radius_km: 0.5,
      total_complaints,
      avg_severity: parseFloat(avg_severity.toFixed(2)),
      complaint_ids: data.complaint_ids,
      is_hotspot,
      priority_level: Math.min(total_complaints * 10 + avg_severity * 10, 100)
    };
  });
  
  const hotspots = resultClusters.filter(c => c.is_hotspot);
  
  return {
    clusters: resultClusters,
    hotspots,
    noise_points: 0,
    statistics: {
      total_complaints: complaints.length,
      cluster_count: resultClusters.length,
      hotspot_count: hotspots.length,
      noise_count: 0,
      clustering_percentage: 100
    }
  };
}
exports.planRoute = async (req, res) => {
  try {
    const { start_lat, start_lng, end_lat, end_lng } = req.body;
    
    if (!start_lat || !start_lng || !end_lat || !end_lng) {
      return res.status(400).json({ message: "Missing start or end coordinates" });
    }

    // Fetch all complaints for route planning
    const pool = require("../db");
    const complaintsResult = await pool.query(`
      SELECT 
        id,
        ST_Y(location::geometry) as lat,
        ST_X(location::geometry) as lng,
        severity,
        status
      FROM complaints
      WHERE status != 'RESOLVED'
      ORDER BY created_at DESC
    `);

    const complaints = complaintsResult.rows;
    
    // Call Python AI service for route planning
    const pythonServiceURL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
    
    const response = await axios.post(
      `${pythonServiceURL}/api/ai/route`,
      {
        start_lat: parseFloat(start_lat),
        start_lng: parseFloat(start_lng),
        end_lat: parseFloat(end_lat),
        end_lng: parseFloat(end_lng),
        avoid_high_risk: true
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    // Add complaint data along the route
    const routeWithComplaints = {
      ...response.data,
      complaints_along_route: findComplaintsAlongRoute(
        complaints,
        response.data.safe_route.path
      )
    };

    res.json(routeWithComplaints);

  } catch (error) {
    console.error('Route Planning Error:', error);
    
    // Fallback: straight line route
    const fallbackRoute = createFallbackRoute(
      req.body.start_lat, req.body.start_lng,
      req.body.end_lat, req.body.end_lng
    );
    
    res.json(fallbackRoute);
  }
};

// Helper: Find complaints near the route
function findComplaintsAlongRoute(complaints, routePath, maxDistanceKm = 0.5) {
  const nearbyComplaints = [];
  
  complaints.forEach(complaint => {
    // Find minimum distance from complaint to route
    let minDistance = Infinity;
    
    for (let i = 0; i < routePath.length - 1; i++) {
      const distance = distanceToSegment(
        complaint.lat, complaint.lng,
        routePath[i].lat, routePath[i].lng,
        routePath[i+1].lat, routePath[i+1].lng
      );
      
      minDistance = Math.min(minDistance, distance);
    }
    
    if (minDistance <= maxDistanceKm) {
      nearbyComplaints.push({
        ...complaint,
        distance_to_route_km: minDistance
      });
    }
  });
  
  return nearbyComplaints;
}

// Helper: Distance from point to line segment
function distanceToSegment(px, py, x1, y1, x2, y2) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const len_sq = C * C + D * D;
  let param = -1;
  
  if (len_sq !== 0) {
    param = dot / len_sq;
  }

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  
  // Convert to km (approximate)
  return Math.sqrt(dx * dx + dy * dy) * 111;
}

// Helper: Create fallback route
function createFallbackRoute(start_lat, start_lng, end_lat, end_lng) {
  const distance = calculateDistance(start_lat, start_lng, end_lat, end_lng);
  const time = (distance / 30) * 60; // 30km/h average
  
  return {
    safe_route: {
      path: [
        { lat: parseFloat(start_lat), lng: parseFloat(start_lng) },
        { lat: parseFloat(end_lat), lng: parseFloat(end_lng) }
      ],
      distance_km: distance,
      estimated_time_min: Math.round(time * 10) / 10,
      avg_risk: 50,
      max_risk: 50,
      high_risk_segments: 1
    },
    fast_route: {
      path: [
        { lat: parseFloat(start_lat), lng: parseFloat(start_lng) },
        { lat: parseFloat(end_lat), lng: parseFloat(end_lng) }
      ],
      distance_km: distance,
      estimated_time_min: Math.round(time * 10) / 10,
      avg_risk: 50,
      max_risk: 50,
      high_risk_segments: 1
    },
    comparison: {
      time_difference: 0,
      risk_reduction: 0,
      safety_improvement: 0,
      recommendation: "Using direct route (AI service unavailable)"
    }
  };
}

// Helper: Calculate distance between two points
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}