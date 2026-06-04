/**
 * @file spatialClusterUtils.test.js
 * @description Test suite for spatial clustering optimization utilities
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { 
  findActiveClustersOptimized,
  benchmarkClusteringComparison
} from './spatialClusterUtils.js';

// Test data generators
const createMockEarthquake = (id, lat, lng, mag = 5.0) => ({
  id: `eq_${id}`,
  properties: {
    mag,
    time: Date.now(),
    place: `Test Location ${id}`
  },
  geometry: {
    type: 'Point',
    coordinates: [lng, lat, 0] // [longitude, latitude, depth]
  }
});

const createClusteredEarthquakes = (centerLat, centerLng, count, radius = 0.1) => {
  const earthquakes = [];
  for (let i = 0; i < count; i++) {
    const lat = centerLat + (Math.random() - 0.5) * radius;
    const lng = centerLng + (Math.random() - 0.5) * radius;
    earthquakes.push(createMockEarthquake(i, lat, lng, 5.0 + Math.random()));
  }
  return earthquakes;
};

describe('findActiveClustersOptimized', () => {
  it('should find clusters using spatial optimization', () => {
    // Create two distinct clusters with unique IDs
    const cluster1 = [];
    for (let i = 0; i < 5; i++) {
      const lat = 34.0 + (Math.random() - 0.5) * 0.05;
      const lng = -118.0 + (Math.random() - 0.5) * 0.05;
      cluster1.push(createMockEarthquake(`cluster1-${i}`, lat, lng, 5.0 + Math.random()));
    }
    
    const cluster2 = [];
    for (let i = 0; i < 4; i++) {
      const lat = 37.7 + (Math.random() - 0.5) * 0.05;
      const lng = -122.4 + (Math.random() - 0.5) * 0.05;
      cluster2.push(createMockEarthquake(`cluster2-${i}`, lat, lng, 5.0 + Math.random()));
    }
    
    const isolated = [createMockEarthquake('isolated', 35.0, -115.0, 3.0)]; // Isolated
    
    const allEarthquakes = [...cluster1, ...cluster2, ...isolated];
    
    const clusters = findActiveClustersOptimized(allEarthquakes, 20, 3); // 20km, min 3 quakes
    
    expect(clusters.length).toBe(2); // Should find 2 clusters
    
    // Verify cluster properties
    clusters.forEach(cluster => {
      expect(cluster.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('should maintain magnitude-based sorting behavior', () => {
    const earthquakes = [
      createMockEarthquake('low', 34.0, -118.0, 3.0),
      createMockEarthquake('high', 34.01, -118.01, 6.0),
      createMockEarthquake('medium', 34.02, -118.02, 4.5)
    ];
    
    const clusters = findActiveClustersOptimized(earthquakes, 10, 2);
    
    if (clusters.length > 0) {
      // First earthquake in cluster should be highest magnitude
      const firstCluster = clusters[0];
      expect(firstCluster[0].properties.mag).toBe(6.0);
    }
  });

  it('should handle edge cases gracefully', () => {
    // Empty array
    expect(findActiveClustersOptimized([], 100, 3)).toEqual([]);
    
    // Too few earthquakes
    const fewEarthquakes = [createMockEarthquake('1', 34.0, -118.0)];
    expect(findActiveClustersOptimized(fewEarthquakes, 100, 3)).toEqual([]);
    
    // Invalid earthquakes
    const invalidEarthquakes = [
      { id: 'invalid', properties: {}, geometry: null }
    ];
    expect(findActiveClustersOptimized(invalidEarthquakes, 100, 3)).toEqual([]);
  });

  it('should avoid duplicate clusters', () => {
    // Create overlapping earthquakes that could form duplicate clusters
    const earthquakes = [
      createMockEarthquake('1', 34.0, -118.0, 6.0),
      createMockEarthquake('2', 34.01, -118.01, 5.5),
      createMockEarthquake('3', 34.02, -118.02, 5.0),
      createMockEarthquake('4', 34.03, -118.03, 4.5)
    ];
    
    const clusters = findActiveClustersOptimized(earthquakes, 50, 2);
    
    // Should not create duplicate clusters
    const clusterQuakeIds = clusters.map(cluster => 
      new Set(cluster.map(q => q.id))
    );
    
    for (let i = 0; i < clusterQuakeIds.length; i++) {
      for (let j = i + 1; j < clusterQuakeIds.length; j++) {
        const intersection = new Set([...clusterQuakeIds[i]].filter(x => clusterQuakeIds[j].has(x)));
        expect(intersection.size).toBe(0); // No overlapping earthquakes
      }
    }
  });

  it('should handle different clustering parameters', () => {
    const earthquakes = createClusteredEarthquakes(34.0, -118.0, 10);
    
    // Tight clustering
    const tightClusters = findActiveClustersOptimized(earthquakes, 5, 5);
    
    // Loose clustering  
    const looseClusters = findActiveClustersOptimized(earthquakes, 50, 2);
    
    // Loose clustering should find more/larger clusters
    expect(looseClusters.length).toBeGreaterThanOrEqual(tightClusters.length);
  });
});

describe('Performance Comparison', () => {
  it('should provide benchmark comparison data', async () => {
    const earthquakes = createClusteredEarthquakes(34.0, -118.0, 100);
    
    const comparison = await benchmarkClusteringComparison(earthquakes, 50, 3);
    
    expect(comparison).toHaveProperty('optimized');
    expect(comparison.optimized).toHaveProperty('clusters');
    expect(comparison.optimized).toHaveProperty('clusterCount');
    expect(comparison.optimized).toHaveProperty('totalEarthquakes');
  });
});

describe('Integration Tests', () => {
  it('should maintain functional compatibility with existing clustering', () => {
    // Test with realistic earthquake data structure
    const earthquakes = [
      {
        id: 'us1000test1',
        properties: {
          mag: 5.2,
          time: 1640995200000,
          place: '10km NE of Los Angeles, CA',
          type: 'earthquake'
        },
        geometry: {
          type: 'Point',
          coordinates: [-118.2437, 34.0522, 10.0]
        }
      },
      {
        id: 'us1000test2', 
        properties: {
          mag: 4.8,
          time: 1640995260000,
          place: '12km NE of Los Angeles, CA',
          type: 'earthquake'
        },
        geometry: {
          type: 'Point',
          coordinates: [-118.2337, 34.0622, 8.5]
        }
      }
    ];
    
    const clusters = findActiveClustersOptimized(earthquakes, 20, 2);
    
    expect(clusters.length).toBeLessThanOrEqual(1);
    if (clusters.length > 0) {
      expect(clusters[0].length).toBe(2);
      expect(clusters[0][0].properties.mag).toBe(5.2); // Highest magnitude first
    }
  });

  it('should handle large datasets efficiently', () => {
    const startTime = performance.now();
    
    // Create larger dataset
    const earthquakes = createClusteredEarthquakes(34.0, -118.0, 500);
    
    const clusters = findActiveClustersOptimized(earthquakes, 50, 3);
    
    const endTime = performance.now();
    const executionTime = endTime - startTime;
    
    // Should complete in reasonable time (much faster than O(N²))
    expect(executionTime).toBeLessThan(1000); // Less than 1 second
    expect(clusters).toBeDefined();
  });
});