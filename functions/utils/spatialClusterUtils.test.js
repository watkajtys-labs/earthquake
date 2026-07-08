import { describe, it, expect } from 'vitest';
import { 
  EarthquakeSpatialIndex, 
  buildEarthquakeSpatialIndex, 
  findActiveClustersOptimized, 
  benchmarkClusteringComparison 
} from './spatialClusterUtils.js';

describe('EarthquakeSpatialIndex', () => {
  it('should build a KD-tree and find points within radius', () => {
    const points = [
      { id: '1', lat: 34.0, lng: -118.0, earthquake: { id: '1' } },
      { id: '2', lat: 34.1, lng: -118.1, earthquake: { id: '2' } },
      { id: '3', lat: 40.0, lng: -74.0, earthquake: { id: '3' } }
    ];
    
    const index = new EarthquakeSpatialIndex();
    index.build(points);
    
    const results = index.findWithinRadius(34.05, -118.05, 50);
    expect(results.length).toBe(2);
    expect(results.map(r => r.id).sort()).toEqual(['1', '2']);
  });
});

describe('buildEarthquakeSpatialIndex', () => {
  it('should build spatial index from earthquake array', () => {
    const earthquakes = [
      { id: '1', geometry: { coordinates: [-118.0, 34.0, 10] } }
    ];
    const index = buildEarthquakeSpatialIndex(earthquakes);
    expect(index).toBeDefined();
    expect(index.getAllEarthquakes().length).toBe(1);
  });
  
  it('should filter out invalid earthquakes', () => {
    const earthquakes = [
      { id: '1', geometry: { coordinates: [null, 34.0, 10] } }
    ];
    const index = buildEarthquakeSpatialIndex(earthquakes);
    expect(index).toBeNull();
  });
});

describe('findActiveClustersOptimized', () => {
  it('should find clusters using spatial optimization', () => {
    const earthquakes = [
      { id: '1', properties: { mag: 5 }, geometry: { coordinates: [-118.0, 34.0, 10] } },
      { id: '2', properties: { mag: 4 }, geometry: { coordinates: [-118.01, 34.01, 10] } },
      { id: '3', properties: { mag: 3 }, geometry: { coordinates: [-118.02, 34.02, 10] } },
      { id: '4', properties: { mag: 2 }, geometry: { coordinates: [-120.0, 36.0, 10] } }
    ];
    
    const clusters = findActiveClustersOptimized(earthquakes, 50, 3);
    expect(clusters.length).toBe(1);
    expect(clusters[0].length).toBe(3);
  });
});
