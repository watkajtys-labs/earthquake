ALTER TABLE EarthquakeEvents ADD COLUMN near_infrastructure BOOLEAN DEFAULT FALSE;
ALTER TABLE EarthquakeEvents ADD COLUMN infrastructure_risk TEXT;
