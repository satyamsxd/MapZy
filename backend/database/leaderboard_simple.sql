-- Simple leaderboard tables for quick setup

-- 1. Create admin_areas table if not exists
CREATE TABLE IF NOT EXISTS admin_areas (
    id SERIAL PRIMARY KEY,
    area_name VARCHAR(100) NOT NULL,
    area_type VARCHAR(50) NOT NULL,
    population INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Add admin_area_id to users table if not exists
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'admin_area_id'
    ) THEN
        ALTER TABLE users ADD COLUMN admin_area_id INTEGER;
    END IF;
END $$;

-- 3. Create a simple view for leaderboard
CREATE OR REPLACE VIEW leaderboard_view AS
SELECT 
    a.id as area_id,
    a.area_name,
    a.area_type,
    a.population,
    COUNT(c.id) as total_complaints,
    COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
    COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending_complaints,
    COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority_complaints,
    ROUND(
        CASE 
            WHEN COUNT(c.id) > 0 
            THEN COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / COUNT(c.id)
            ELSE 0 
        END, 1
    ) as resolution_rate,
    ROUND(
        COALESCE(
            AVG(
                CASE WHEN c.status = 'RESOLVED' 
                THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                END
            ), 0
        ), 1
    ) as avg_resolution_hours
FROM admin_areas a
LEFT JOIN users u ON a.id = u.admin_area_id
LEFT JOIN complaints c ON u.id = c.user_id
    AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)
WHERE a.area_type IN ('city', 'ward')
GROUP BY a.id, a.area_name, a.area_type, a.population;

-- 4. Insert sample data for testing
INSERT INTO admin_areas (area_name, area_type, population) VALUES
('South Delhi', 'city', 5000000),
('Central Delhi', 'city', 3000000),
('North Delhi', 'city', 4000000),
('West Delhi', 'city', 3500000),
('East Delhi', 'city', 3200000),
('New Delhi', 'city', 250000),
('Dwarka', 'ward', 500000)
ON CONFLICT (area_name, area_type) DO NOTHING;

-- 5. Update some admin users with area IDs
UPDATE users 
SET admin_area_id = CASE 
    WHEN id % 7 = 0 THEN (SELECT id FROM admin_areas WHERE area_name = 'South Delhi')
    WHEN id % 7 = 1 THEN (SELECT id FROM admin_areas WHERE area_name = 'Central Delhi')
    WHEN id % 7 = 2 THEN (SELECT id FROM admin_areas WHERE area_name = 'North Delhi')
    WHEN id % 7 = 3 THEN (SELECT id FROM admin_areas WHERE area_name = 'West Delhi')
    WHEN id % 7 = 4 THEN (SELECT id FROM admin_areas WHERE area_name = 'East Delhi')
    WHEN id % 7 = 5 THEN (SELECT id FROM admin_areas WHERE area_name = 'New Delhi')
    ELSE (SELECT id FROM admin_areas WHERE area_name = 'Dwarka')
END
WHERE role = 'ADMIN' AND admin_area_id IS NULL;

-- 6. Create a simple function to get leaderboard
CREATE OR REPLACE FUNCTION get_simple_leaderboard(
    period_type VARCHAR DEFAULT 'monthly',
    area_type_filter VARCHAR DEFAULT 'city',
    result_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    area_id INTEGER,
    area_name VARCHAR,
    area_type VARCHAR,
    population INTEGER,
    total_complaints BIGINT,
    resolved_complaints BIGINT,
    pending_complaints BIGINT,
    high_priority_complaints BIGINT,
    resolution_rate DECIMAL,
    avg_resolution_hours DECIMAL,
    performance_score DECIMAL,
    rank_position BIGINT
) AS $$
BEGIN
    RETURN QUERY
    WITH area_stats AS (
        SELECT 
            a.id,
            a.area_name,
            a.area_type,
            a.population,
            COUNT(c.id) as total,
            COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved,
            COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending,
            COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority,
            CASE 
                WHEN COUNT(c.id) > 0 
                THEN COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / COUNT(c.id)
                ELSE 0 
            END as resolution_rate,
            COALESCE(
                AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                ), 0
            ) as avg_hours
        FROM admin_areas a
        LEFT JOIN users u ON a.id = u.admin_area_id
        LEFT JOIN complaints c ON u.id = c.user_id
        WHERE a.area_type = area_type_filter
        GROUP BY a.id, a.area_name, a.area_type, a.population
    )
    SELECT 
        id::INTEGER,
        area_name,
        area_type,
        population,
        total::BIGINT,
        resolved::BIGINT,
        pending::BIGINT,
        high_priority::BIGINT,
        ROUND(resolution_rate::DECIMAL, 1),
        ROUND(avg_hours::DECIMAL, 1),
        ROUND(
            (resolution_rate * 0.4) + 
            (CASE 
                WHEN avg_hours <= 24 THEN 30
                WHEN avg_hours <= 168 THEN (30 * (168 - avg_hours) / 144)
                ELSE 5
            END) +
            (CASE WHEN high_priority > 0 THEN 10 ELSE 0 END),
            1
        ) as performance_score,
        ROW_NUMBER() OVER (ORDER BY 
            (resolution_rate * 0.4) + 
            (CASE 
                WHEN avg_hours <= 24 THEN 30
                WHEN avg_hours <= 168 THEN (30 * (168 - avg_hours) / 144)
                ELSE 5
            END) +
            (CASE WHEN high_priority > 0 THEN 10 ELSE 0 END)
        DESC)::BIGINT
    FROM area_stats
    ORDER BY performance_score DESC
    LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;