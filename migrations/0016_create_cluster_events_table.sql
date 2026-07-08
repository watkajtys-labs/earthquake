CREATE TABLE ClusterEvents (
    cluster_id TEXT NOT NULL,
    earthquake_id TEXT NOT NULL,
    PRIMARY KEY (cluster_id, earthquake_id),
    FOREIGN KEY (cluster_id) REFERENCES ClusterDefinitions(id) ON DELETE CASCADE,
    FOREIGN KEY (earthquake_id) REFERENCES EarthquakeEvents(id) ON DELETE CASCADE
);

CREATE INDEX idx_ClusterEvents_cluster_id ON ClusterEvents(cluster_id);
CREATE INDEX idx_ClusterEvents_earthquake_id ON ClusterEvents(earthquake_id);

INSERT INTO ClusterEvents (cluster_id, earthquake_id)
SELECT id, value
FROM ClusterDefinitions, json_each(earthquakeIds)
WHERE earthquakeIds IS NOT NULL AND earthquakeIds != '';

ALTER TABLE ClusterDefinitions DROP COLUMN earthquakeIds;
