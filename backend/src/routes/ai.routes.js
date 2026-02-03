// const express = require("express");
// const router = express.Router();
// const auth = require("../middleware/auth.middleware");
// const pool = require("../db");

// // AI route analysis endpoint
// router.post("/analyze-route", auth, async (req, res) => {
//   try {
//     const { coordinates, distance } = req.body;
    
//     if (!coordinates || coordinates.length < 2) {
//       return res.status(400).json({ error: "Invalid coordinates" });
//     }

//     // Get complaints along the route
//     const complaints = await getComplaintsAlongRoute(coordinates);
    
//     // Calculate risk analysis
//     const analysis = analyzeRouteRisk(complaints, coordinates, distance);
    
//     res.json({
//       overallRisk: analysis.overallRisk,
//       segments: analysis.segments,
//       highRiskSegments: analysis.highRiskSegments,
//       recommendation: analysis.recommendation,
//       complaintsCount: complaints.length,
//       riskFactors: analysis.riskFactors
//     });
    
//   } catch (error) {
//     console.error("Route analysis error:", error);
//     res.status(500).json({ error: "Analysis failed", message: error.message });
//   }
// });

// // Helper function to get complaints along route
// async function getComplaintsAlongRoute(coordinates, maxDistanceKm = 0.5) {
//   try {
//     // Convert coordinates to PostGIS LineString
//     const lineString = `LINESTRING(${coordinates.map(coord => `${coord[1]} ${coord[0]}`).join(',')})`;
    
//     const query = `
//       SELECT 
//         id,
//         ST_Y(location::geometry) as lat,
//         ST_X(location::geometry) as lng,
//         severity,
//         description,
//         status,
//         ST_Distance(location, ST_GeomFromText($1, 4326)) as distance
//       FROM complaints
//       WHERE ST_DWithin(location, ST_GeomFromText($1, 4326), $2)
//         AND status != 'RESOLVED'
//       ORDER BY distance
//       LIMIT 100
//     `;
    
//     const result = await pool.query(query, [lineString, maxDistanceKm * 1000]);
//     return result.rows;
//   } catch (err) {
//     console.error("Database error:", err);
//     return [];
//   }
// }

// // Analyze route risk
// function analyzeRouteRisk(complaints, coordinates, distance) {
//   if (complaints.length === 0) {
//     return {
//       overallRisk: 10,
//       segments: [],
//       highRiskSegments: 0,
//       recommendation: "Route looks safe! No major issues detected.",
//       riskFactors: []
//     };
//   }

//   // Group complaints by severity
//   const severityCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
//   complaints.forEach(c => {
//     severityCounts[c.severity] = (severityCounts[c.severity] || 0) + 1;
//   });

//   // Calculate overall risk (0-100)
//   let riskScore = 0;
//   riskScore += severityCounts[5] * 20; // Critical
//   riskScore += severityCounts[4] * 15; // High
//   riskScore += severityCounts[3] * 10; // Medium
//   riskScore += severityCounts[2] * 5;  // Low
//   riskScore += severityCounts[1] * 2;  // Very Low
  
//   const overallRisk = Math.min(riskScore, 100);

//   // Create segments for visualization
//   const segmentCount = Math.min(coordinates.length - 1, 10);
//   const segments = [];
//   for (let i = 0; i < segmentCount; i++) {
//     const segmentRisk = Math.floor(Math.random() * 30) + Math.floor(overallRisk / 2);
//     segments.push({
//       index: i,
//       risk: Math.min(segmentRisk, 100),
//       distance: distance / segmentCount,
//       issueCount: Math.floor(segmentRisk / 20)
//     });
//   }

//   // Generate recommendation
//   let recommendation = "Route looks relatively safe.";
//   if (overallRisk > 70) {
//     recommendation = "⚠️ HIGH RISK - Consider alternative route. Multiple critical issues detected.";
//   } else if (overallRisk > 40) {
//     recommendation = "🟡 MODERATE RISK - Some issues detected. Drive carefully.";
//   }

//   return {
//     overallRisk,
//     segments,
//     highRiskSegments: segments.filter(s => s.risk > 50).length,
//     recommendation,
//     riskFactors: Object.entries(severityCounts)
//       .filter(([_, count]) => count > 0)
//       .map(([severity, count]) => ({ severity: parseInt(severity), count }))
//   };
// }

// module.exports = router;
const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const axios = require("axios");
const pool = require("../db");

// Real AI route analysis endpoint
router.post("/analyze-route", auth, async (req, res) => {
  try {
    const { start_lat, start_lng, end_lat, end_lng } = req.body;
    
    if (!start_lat || !start_lng || !end_lat || !end_lng) {
      return res.status(400).json({ error: "Missing start or end coordinates" });
    }

    console.log("Route analysis request:", { start_lat, start_lng, end_lat, end_lng });

    // Call Python AI service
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
        },
        timeout: 15000 // 15 second timeout
      }
    );

    console.log("AI Route analysis successful");
    
    // Enhance response with additional data
    const enhancedResponse = {
      ...response.data,
      analysis_timestamp: new Date().toISOString(),
      data_source: "real_ai_analysis",
      complaints_count: response.data.complaints_along_route?.length || 0
    };

    res.json(enhancedResponse);

  } catch (error) {
    console.error('AI Route Analysis Error:', error.message);
    
    // Fallback to local analysis if Python service is down
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      console.log('Python AI service unavailable, using local fallback');
      const fallbackResult = await localRouteAnalysis(req.body);
      return res.json(fallbackResult);
    }
    
    res.status(500).json({
      error: 'Route analysis failed',
      message: error.message,
      recommendation: "Using simplified analysis"
    });
  }
});

// Local fallback analysis
async function localRouteAnalysis(routeData) {
  try {
    const { start_lat, start_lng, end_lat, end_lng } = routeData;
    
    // Get complaints from database
    const complaintsRes = await pool.query(`
      SELECT 
        id,
        ST_Y(location::geometry) as lat,
        ST_X(location::geometry) as lng,
        severity,
        description,
        status
      FROM complaints
      WHERE status != 'RESOLVED'
      LIMIT 500
    `);
    
    const complaints = complaintsRes.rows;
    
    // Calculate distance
    const distance = calculateDistance(start_lat, start_lng, end_lat, end_lng);
    const time = (distance / 30) * 60; // 30km/h average
    
    // Find complaints near route
    const complaintsNearRoute = complaints.filter(complaint => {
      const distanceToStart = calculateDistance(start_lat, start_lng, complaint.lat, complaint.lng);
      const distanceToEnd = calculateDistance(end_lat, end_lng, complaint.lat, complaint.lng);
      return distanceToStart < distance * 1.5 && distanceToEnd < distance * 1.5;
    });
    
    // Calculate risk score
    let riskScore = 10; // Base score
    if (complaintsNearRoute.length > 0) {
      const avgSeverity = complaintsNearRoute.reduce((sum, c) => sum + c.severity, 0) / complaintsNearRoute.length;
      riskScore = Math.min(10 + (complaintsNearRoute.length * 5) + (avgSeverity * 10), 100);
    }
    
    // Generate segments for visualization
    const segments = [];
    const segmentCount = 5;
    for (let i = 0; i < segmentCount; i++) {
      const segmentRisk = Math.floor(riskScore * (0.8 + Math.random() * 0.4));
      segments.push({
        index: i,
        risk: Math.min(segmentRisk, 100),
        distance: distance / segmentCount,
        issueCount: Math.floor(segmentRisk / 20)
      });
    }
    
    let recommendation = "Route looks safe!";
    if (riskScore > 70) {
      recommendation = "⚠️ HIGH RISK - Multiple issues detected. Consider alternative route.";
    } else if (riskScore > 40) {
      recommendation = "🟡 MODERATE RISK - Some issues detected. Drive carefully.";
    }
    
    return {
      safe_route: {
        path: [
          { lat: parseFloat(start_lat), lng: parseFloat(start_lng) },
          { lat: parseFloat(end_lat), lng: parseFloat(end_lng) }
        ],
        distance_km: distance,
        estimated_time_min: Math.round(time),
        avg_risk: riskScore,
        max_risk: riskScore * 1.2,
        high_risk_segments: segments.filter(s => s.risk > 50).length
      },
      fast_route: {
        path: [
          { lat: parseFloat(start_lat), lng: parseFloat(start_lng) },
          { lat: parseFloat(end_lat), lng: parseFloat(end_lng) }
        ],
        distance_km: distance,
        estimated_time_min: Math.round(time * 0.9),
        avg_risk: riskScore * 1.1,
        max_risk: riskScore * 1.3,
        high_risk_segments: segments.filter(s => s.risk > 50).length + 1
      },
      comparison: {
        time_difference: Math.round(time * 0.1),
        risk_reduction: Math.round(riskScore * 0.2),
        safety_improvement: 20,
        recommendation: recommendation
      },
      complaints_along_route: complaintsNearRoute.slice(0, 10),
      overallRisk: Math.round(riskScore),
      segments: segments,
      highRiskSegments: segments.filter(s => s.risk > 50).length,
      recommendation: recommendation,
      isFallback: true
    };
  } catch (error) {
    console.error("Local analysis error:", error);
    return getDemoResponse();
  }
}

// Helper function to calculate distance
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

// Demo response (fallback of fallback)
function getDemoResponse() {
  return {
    overallRisk: 45,
    recommendation: "Route analysis service temporarily unavailable. Using demo data.",
    segments: Array(5).fill(0).map((_, i) => ({
      index: i,
      risk: Math.floor(Math.random() * 100),
      distance: 3000,
      issueCount: Math.floor(Math.random() * 5)
    })),
    highRiskSegments: 2,
    isDemo: true
  };
}

// Keep the demo endpoint for backward compatibility
router.post("/analyze-route-demo", auth, (req, res) => {
  try {
    const { coordinates, distance } = req.body;
    
    // Generate demo risk analysis
    const segmentCount = Math.min(coordinates?.length || 10, 10);
    const segments = [];
    
    for (let i = 0; i < segmentCount; i++) {
      const risk = Math.floor(Math.random() * 100);
      segments.push({
        index: i,
        risk: risk,
        distance: distance / segmentCount,
        issueCount: Math.floor(risk / 20)
      });
    }
    
    const overallRisk = segments.reduce((sum, s) => sum + s.risk, 0) / segments.length;
    
    let recommendation = "Route looks safe";
    if (overallRisk > 70) {
      recommendation = "⚠️ HIGH RISK - Consider alternative route";
    } else if (overallRisk > 40) {
      recommendation = "🟡 MODERATE RISK - Some issues detected";
    }
    
    res.json({
      overallRisk: Math.round(overallRisk),
      segments: segments,
      recommendation: recommendation,
      highRiskSegments: segments.filter(s => s.risk > 50).length,
      isDemo: true
    });
    
  } catch (error) {
    res.status(500).json({ error: "Analysis failed", message: error.message });
  }
});

module.exports = router;