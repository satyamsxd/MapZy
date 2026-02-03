-- Leaderboard Tables for MapZy

-- 1. Administrative Areas Table
CREATE TABLE IF NOT EXISTS admin_areas (
    id SERIAL PRIMARY KEY,
    area_name VARCHAR(100) NOT NULL,
    area_type VARCHAR(50) NOT NULL, -- 'ward', 'city', 'state'
    parent_area_id INTEGER REFERENCES admin_areas(id),
    population INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(area_name, area_type)
);

-- 2. Admin Users (linked to areas)
ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_area_id INTEGER REFERENCES admin_areas(id);

-- 3. Performance Metrics Table
CREATE TABLE IF NOT EXISTS performance_metrics (
    id SERIAL PRIMARY KEY,
    admin_area_id INTEGER NOT NULL REFERENCES admin_areas(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    period_type VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly'
    
    -- Complaint Metrics
    total_complaints INTEGER DEFAULT 0,
    pending_complaints INTEGER DEFAULT 0,
    resolved_complaints INTEGER DEFAULT 0,
    high_priority_complaints INTEGER DEFAULT 0,
    
    -- Time Metrics (in hours)
    avg_resolution_time DECIMAL(10,2) DEFAULT 0,
    sla_breached_count INTEGER DEFAULT 0,
    
    -- Quality Metrics
    citizen_satisfaction_score DECIMAL(5,2) DEFAULT 0, -- 0-100
    rework_complaints INTEGER DEFAULT 0, -- Complaints reopened
    
    -- Calculated Score
    performance_score DECIMAL(5,2) DEFAULT 0, -- 0-100
    rank_position INTEGER,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(admin_area_id, period_start, period_type)
);

-- 4. Daily Performance Snapshot (for real-time updates)
CREATE TABLE IF NOT EXISTS daily_snapshots (
    id SERIAL PRIMARY KEY,
    admin_area_id INTEGER NOT NULL REFERENCES admin_areas(id),
    snapshot_date DATE DEFAULT CURRENT_DATE,
    
    -- Daily counts
    complaints_today INTEGER DEFAULT 0,
    resolved_today INTEGER DEFAULT 0,
    high_priority_today INTEGER DEFAULT 0,
    
    -- Running totals
    total_resolved INTEGER DEFAULT 0,
    total_pending INTEGER DEFAULT 0,
    
    -- Efficiency metrics
    resolution_rate DECIMAL(5,2) DEFAULT 0, -- percentage
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Leaderboard History (for tracking rank changes)
CREATE TABLE IF NOT EXISTS leaderboard_history (
    id SERIAL PRIMARY KEY,
    admin_area_id INTEGER NOT NULL REFERENCES admin_areas(id),
    period_type VARCHAR(20) NOT NULL,
    period_date DATE NOT NULL,
    rank_position INTEGER NOT NULL,
    performance_score DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_performance_metrics_area ON performance_metrics(admin_area_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_period ON performance_metrics(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_daily_snapshots_date ON daily_snapshots(snapshot_date);
CREATE INDEX IF NOT EXISTS idx_daily_snapshots_area ON daily_snapshots(admin_area_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_history ON leaderboard_history(period_date, period_type);

-- Insert sample administrative areas (Delhi example)
INSERT INTO admin_areas (area_name, area_type, parent_area_id, population) VALUES
('Delhi', 'state', NULL, 20000000),
('South Delhi', 'city', 1, 5000000),
('Central Delhi', 'city', 1, 3000000),
('North Delhi', 'city', 1, 4000000),
('West Delhi', 'city', 1, 3500000),
('East Delhi', 'city', 1, 3200000),
('New Delhi', 'city', 1, 250000),
('Dwarka', 'ward', 2, 500000),
('Vasant Kunj', 'ward', 2, 300000),
('Hauz Khas', 'ward', 2, 200000),
('Connaught Place', 'ward', 3, 100000),
('Karol Bagh', 'ward', 3, 150000),
('Rohini', 'ward', 4, 400000),
('Pitampura', 'ward', 4, 350000),
('Rajouri Garden', 'ward', 5, 300000),
('Janakpuri', 'ward', 5, 250000),
('Mayur Vihar', 'ward', 6, 200000),
('Preet Vihar', 'ward', 6, 180000),
('Lutyens Delhi', 'ward', 7, 50000);

-- Function to update performance metrics
CREATE OR REPLACE FUNCTION update_performance_metrics()
RETURNS TRIGGER AS $$
BEGIN
    -- Update daily snapshot when complaint status changes
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status AND NEW.status = 'RESOLVED' THEN
        -- Update daily snapshot for the admin area
        INSERT INTO daily_snapshots (admin_area_id, resolved_today)
        VALUES (
            (SELECT admin_area_id FROM users WHERE id = NEW.user_id),
            1
        )
        ON CONFLICT (admin_area_id, snapshot_date) 
        DO UPDATE SET 
            resolved_today = daily_snapshots.resolved_today + 1,
            total_resolved = daily_snapshots.total_resolved + 1,
            total_pending = GREATEST(daily_snapshots.total_pending - 1, 0),
            resolution_rate = CASE 
                WHEN daily_snapshots.complaints_today > 0 
                THEN ((daily_snapshots.resolved_today + 1) * 100.0 / daily_snapshots.complaints_today)
                ELSE 100.0 
            END;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update performance metrics when complaint status changes
DROP TRIGGER IF EXISTS update_metrics_on_complaint ON complaints;
CREATE TRIGGER update_metrics_on_complaint
AFTER UPDATE ON complaints
FOR EACH ROW
EXECUTE FUNCTION update_performance_metrics();

-- Function to calculate performance score
CREATE OR REPLACE FUNCTION calculate_performance_score(
    p_admin_area_id INTEGER,
    p_period_start DATE,
    p_period_end DATE
)
RETURNS DECIMAL AS $$
DECLARE
    v_total_complaints INTEGER;
    v_resolved_complaints INTEGER;
    v_avg_resolution_time DECIMAL;
    v_sla_breached INTEGER;
    v_high_priority INTEGER;
    v_score DECIMAL;
BEGIN
    -- Get complaint statistics for the period
    SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'RESOLVED' THEN 1 END) as resolved,
        AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/3600) as avg_time,
        COUNT(CASE WHEN status = 'PENDING' AND created_at < NOW() - INTERVAL '7 days' THEN 1 END) as sla_breached,
        COUNT(CASE WHEN severity >= 4 THEN 1 END) as high_priority
    INTO v_total_complaints, v_resolved_complaints, v_avg_resolution_time, v_sla_breached, v_high_priority
    FROM complaints c
    JOIN users u ON c.user_id = u.id
    WHERE u.admin_area_id = p_admin_area_id
    AND c.created_at BETWEEN p_period_start AND p_period_end;
    
    -- Calculate performance score (0-100)
    -- Weighting: Resolution Rate (40%), Avg Resolution Time (30%), SLA Adherence (20%), High Priority Handling (10%)
    v_score := 0;
    
    -- Resolution Rate (40 points max)
    IF v_total_complaints > 0 THEN
        v_score := v_score + (v_resolved_complaints * 40.0 / v_total_complaints);
    END IF;
    
    -- Average Resolution Time (30 points max)
    -- Faster resolution = higher score
    IF v_avg_resolution_time IS NOT NULL THEN
        IF v_avg_resolution_time <= 24 THEN -- Within 1 day = full points
            v_score := v_score + 30;
        ELSIF v_avg_resolution_time <= 168 THEN -- Within 7 days = proportional points
            v_score := v_score + (30 * (168 - v_avg_resolution_time) / 144);
        ELSE
            v_score := v_score + 5; -- Minimum points
        END IF;
    END IF;
    
    -- SLA Adherence (20 points max)
    IF v_total_complaints > 0 THEN
        v_score := v_score + (20 * (1.0 - v_sla_breached::DECIMAL / v_total_complaints));
    END IF;
    
    -- High Priority Handling (10 points max)
    IF v_high_priority > 0 THEN
        v_score := v_score + 10; -- Bonus for having high priority complaints (shows they're reporting serious issues)
    END IF;
    
    -- Cap at 100
    v_score := LEAST(v_score, 100);
    
    RETURN v_score;
END;
$$ LANGUAGE plpgsql;

-- Procedure to update monthly leaderboard
CREATE OR REPLACE PROCEDURE update_monthly_leaderboard()
LANGUAGE plpgsql
AS $$
DECLARE
    v_month_start DATE := DATE_TRUNC('month', CURRENT_DATE);
    v_month_end DATE := v_month_start + INTERVAL '1 month' - INTERVAL '1 day';
    v_area RECORD;
    v_score DECIMAL;
    v_rank INTEGER := 1;
BEGIN
    -- Calculate scores for all areas
    FOR v_area IN SELECT id FROM admin_areas WHERE area_type IN ('city', 'ward') ORDER BY id
    LOOP
        v_score := calculate_performance_score(v_area.id, v_month_start, v_month_end);
        
        -- Insert or update performance metrics
        INSERT INTO performance_metrics (
            admin_area_id, period_start, period_end, period_type,
            performance_score, rank_position
        ) VALUES (
            v_area.id, v_month_start, v_month_end, 'monthly',
            v_score, v_rank
        )
        ON CONFLICT (admin_area_id, period_start, period_type) 
        DO UPDATE SET 
            performance_score = EXCLUDED.performance_score,
            rank_position = v_rank,
            updated_at = CURRENT_TIMESTAMP;
            
        -- Record in history
        INSERT INTO leaderboard_history (
            admin_area_id, period_type, period_date, rank_position, performance_score
        ) VALUES (
            v_area.id, 'monthly', v_month_start, v_rank, v_score
        );
        
        v_rank := v_rank + 1;
    END LOOP;
    
    RAISE NOTICE 'Monthly leaderboard updated for %', v_month_start;
END;
$$;