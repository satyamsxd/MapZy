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