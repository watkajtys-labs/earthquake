/**
 * @file spatialClusterUtils.js
 * @description Hierarchical spatial indexing utilities for earthquake clustering
 */

import { calculateBoundingBox } from '../../src/utils/geoSpatialUtils.js';
import { calculateDistance } from './mathUtils.js';

class KDNode {
  constructor(point, left, right, axis) {
    this.point = point;
    this.left = left;
    this.right = right;
    this.axis = axis; // 0 for lng, 1 for lat
  }
}

export class EarthquakeSpatialIndex {
  constructor() {
    this.root = null;
    this.earthquakeCount = 0;
    this.stats = { insertions: 0, queries: 0, distanceCalculationsSaved: 0 };
  }

  build(points) {
    this.earthquakeCount = points.length;
    this.root = this._buildTree(points, 0);
  }

  _buildTree(points, depth) {
    if (points.length === 0) return null;
    
    const axis = depth % 2; // 0 for lng, 1 for lat
    
    points.sort((a, b) => {
      const aVal = axis === 0 ? a.lng : a.lat;
      const bVal = axis === 0 ? b.lng : b.lat;
      return aVal - bVal;
    });

    const median = Math.floor(points.length / 2);
    
    return new KDNode(
      points[median],
      this._buildTree(points.slice(0, median), depth + 1),
      this._buildTree(points.slice(median + 1), depth + 1),
      axis
    );
  }

  findWithinRadius(centerLat, centerLng, radiusKm) {
    this.stats.queries++;
    
    // We adjust the bounding box a bit to account for spherical distance differences
    // 50km radius on sphere could be slightly outside Cartesian bounding box of 50km.
    // Adding 10% buffer to bounding box
    const bufferedRadiusKm = radiusKm * 1.1;
    const bbox = calculateBoundingBox(centerLat, centerLng, bufferedRadiusKm);
    
    const results = [];
    let exactDistanceCalculations = 0;
    
    this._rangeSearch(this.root, bbox, centerLat, centerLng, radiusKm, results, () => {
      exactDistanceCalculations++;
    });
    
    this.stats.distanceCalculationsSaved += (this.earthquakeCount - exactDistanceCalculations);
    
    return results;
  }

  _rangeSearch(node, bbox, centerLat, centerLng, radiusKm, results, distCallback) {
    if (!node) return;
    
    const p = node.point;
    
    // Bounding box check
    if (p.lng >= bbox.west && p.lng <= bbox.east && p.lat >= bbox.south && p.lat <= bbox.north) {
      distCallback();
      const distance = calculateDistance(centerLat, centerLng, p.lat, p.lng);
      if (distance <= radiusKm) {
        results.push({ ...p, distance });
      }
    }
    
    const nodeVal = node.axis === 0 ? p.lng : p.lat;
    const minVal = node.axis === 0 ? bbox.west : bbox.south;
    const maxVal = node.axis === 0 ? bbox.east : bbox.north;
    
    if (minVal <= nodeVal) {
      this._rangeSearch(node.left, bbox, centerLat, centerLng, radiusKm, results, distCallback);
    }
    if (maxVal >= nodeVal) {
      this._rangeSearch(node.right, bbox, centerLat, centerLng, radiusKm, results, distCallback);
    }
  }

  getAllEarthquakes() {
    const all = [];
    const traverse = (node) => {
        if (!node) return;
        all.push(node.point);
        traverse(node.left);
        traverse(node.right);
    };
    traverse(this.root);
    return all;
  }
}

export function buildEarthquakeSpatialIndex(earthquakes) {
  if (!earthquakes || earthquakes.length === 0) return null;
  
  const points = [];
  for (const eq of earthquakes) {
    const coords = eq?.geometry?.coordinates;
    if (coords && Array.isArray(coords) && coords.length >= 2) {
      const [lng, lat] = coords;
      if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng)) {
        points.push({ earthquake: eq, id: eq.id, lat, lng, coords });
      }
    }
  }
  
  if (points.length === 0) return null;
  
  const spatialIndex = new EarthquakeSpatialIndex();
  spatialIndex.build(points);
  return spatialIndex;
}

export function findActiveClustersOptimized(earthquakes, maxDistanceKm, minQuakes) {
  if (!earthquakes || earthquakes.length < minQuakes) return [];
  
  const spatialIndex = buildEarthquakeSpatialIndex(earthquakes);
  if (!spatialIndex) return [];
  
  const sortedEarthquakes = [...earthquakes].sort((a, b) => {
    const magA = a?.properties?.mag || 0;
    const magB = b?.properties?.mag || 0;
    return magB - magA;
  });
  
  const processedQuakeIds = new Set();
  const clusters = [];
  
  for (const baseQuake of sortedEarthquakes) {
    if (!baseQuake || !baseQuake.id || processedQuakeIds.has(baseQuake.id)) continue;
    
    const baseCoords = baseQuake.geometry?.coordinates;
    if (!Array.isArray(baseCoords) || baseCoords.length < 2) continue;
    
    const [baseLng, baseLat] = baseCoords;
    const nearbyEarthquakes = spatialIndex.findWithinRadius(baseLat, baseLng, maxDistanceKm);
    
    const newCluster = [baseQuake];
    processedQuakeIds.add(baseQuake.id);
    
    for (const nearbyItem of nearbyEarthquakes) {
      const nearbyQuake = nearbyItem.earthquake;
      if (nearbyQuake.id === baseQuake.id || processedQuakeIds.has(nearbyQuake.id)) continue;
      
      if (nearbyItem.distance <= maxDistanceKm) {
        newCluster.push(nearbyQuake);
        processedQuakeIds.add(nearbyQuake.id);
      }
    }
    
    if (newCluster.length >= minQuakes) {
      // deduplicate
      const newClusterQuakeIds = new Set(newCluster.map(q => q.id));
      let isDuplicate = false;
      
      for (const existingCluster of clusters) {
        if (newClusterQuakeIds.size === existingCluster.length && existingCluster.every(q => newClusterQuakeIds.has(q.id))) {
          isDuplicate = true;
          break;
        }
      }
      
      if (!isDuplicate) {
        clusters.push(newCluster);
      }
    }
  }
  
  return clusters;
}
