CREATE VIRTUAL TABLE IF NOT EXISTS EarthquakeSpatialIndex USING rtree(
    id,              -- Integer primary key for rtree
    minX, maxX,      -- Longitude
    minY, maxY       -- Latitude
);

-- Populate the index with existing data
INSERT INTO EarthquakeSpatialIndex (id, minX, maxX, minY, maxY)
SELECT 
    rowid, 
    longitude, longitude, 
    latitude, latitude
FROM EarthquakeEvents
WHERE longitude IS NOT NULL AND latitude IS NOT NULL;

-- Create triggers to keep the index synced
CREATE TRIGGER IF NOT EXISTS eq_spatial_insert AFTER INSERT ON EarthquakeEvents
FOR EACH ROW WHEN NEW.longitude IS NOT NULL AND NEW.latitude IS NOT NULL
BEGIN
    INSERT INTO EarthquakeSpatialIndex (id, minX, maxX, minY, maxY)
    VALUES (NEW.rowid, NEW.longitude, NEW.longitude, NEW.latitude, NEW.latitude);
END;

CREATE TRIGGER IF NOT EXISTS eq_spatial_update AFTER UPDATE ON EarthquakeEvents
FOR EACH ROW WHEN (NEW.longitude IS NOT NULL AND NEW.latitude IS NOT NULL)
BEGIN
    INSERT OR REPLACE INTO EarthquakeSpatialIndex (id, minX, maxX, minY, maxY)
    VALUES (NEW.rowid, NEW.longitude, NEW.longitude, NEW.latitude, NEW.latitude);
END;

CREATE TRIGGER IF NOT EXISTS eq_spatial_delete AFTER DELETE ON EarthquakeEvents
FOR EACH ROW
BEGIN
    DELETE FROM EarthquakeSpatialIndex WHERE id = OLD.rowid;
END;
