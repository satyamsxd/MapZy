-- MapZy Database Installation Script (Designed for Supabase)
-- Execute these commands in the Supabase SQL Editor

-- 1. Enable PostGIS Extension (Required for MapZy spatial features)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Create the Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    firebase_uid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'CITIZEN',
    phone VARCHAR(20),
    pincode VARCHAR(20),
    is_verified BOOLEAN DEFAULT FALSE,
    admin_area_id INT, -- Links to admin_areas table
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create the Complaints Table
CREATE TABLE IF NOT EXISTS complaints (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    severity INT NOT NULL CHECK (severity >= 1 AND severity <= 5),
    status VARCHAR(50) DEFAULT 'PENDING', -- 'PENDING', 'IN_PROGRESS', 'RESOLVED'
    image_url TEXT,
    location geography(POINT, 4326) NOT NULL, -- PostGIS Location
    resolution_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create the Admin Areas Table (For Leaderboard & Jurisdictions)
CREATE TABLE IF NOT EXISTS admin_areas (
    id SERIAL PRIMARY KEY,
    area_name VARCHAR(100) NOT NULL UNIQUE,
    area_type VARCHAR(50) NOT NULL CHECK (area_type IN ('city', 'ward', 'zone', 'county')),
    population INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Add spatial index to complaints for fast heatmap loading
CREATE INDEX IF NOT EXISTS complaints_location_idx ON complaints USING GIST (location);
CREATE INDEX IF NOT EXISTS complaints_status_idx ON complaints(status);
CREATE INDEX IF NOT EXISTS complaints_severity_idx ON complaints(severity);
CREATE INDEX IF NOT EXISTS complaints_created_at_idx ON complaints(created_at);

-- 6. Trigger to automatically run updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_complaints_modtime
BEFORE UPDATE ON complaints
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_modtime
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
