import { calculateBoundingBox, isPointInBoundingBox } from '../../src/utils/geoSpatialUtils.js';
import { calculateDistance } from './mathUtils.js';
import { infrastructureData } from './infrastructureData.js';

class InfrastructureSpatialIndex {
  constructor(cellSize = 5.0) {
    this.cellSize = cellSize;
    this.grid = new Map();
    this.buildIndex();
  }

  _getCellKey(lat, lng) {
    const row = Math.floor(lat / this.cellSize);
    const col = Math.floor(lng / this.cellSize);
    return `${row},${col}`;
  }

  buildIndex() {
    for (const item of infrastructureData) {
      if (!item.geometry || !item.geometry.coordinates) continue;
      const [lng, lat] = item.geometry.coordinates;
      const cellKey = this._getCellKey(lat, lng);
      if (!this.grid.has(cellKey)) {
        this.grid.set(cellKey, []);
      }
      this.grid.get(cellKey).push(item);
    }
  }

  _getCandidatesInBounds(bbox) {
    const candidates = [];
    const startRow = Math.floor(bbox.south / this.cellSize);
    const endRow = Math.floor(bbox.north / this.cellSize);
    const startCol = Math.floor(bbox.west / this.cellSize);
    const endCol = Math.floor(bbox.east / this.cellSize);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const cellKey = `${row},${col}`;
        const items = this.grid.get(cellKey);
        if (items) {
          candidates.push(...items);
        }
      }
    }
    return candidates;
  }

  findInfrastructureNear(lat, lng) {
    // Determine maximum possible danger radius from all infrastructure. Let's assume 100km max.
    const MAX_SEARCH_RADIUS_KM = 100;
    const bbox = calculateBoundingBox(lat, lng, MAX_SEARCH_RADIUS_KM);
    const candidates = this._getCandidatesInBounds(bbox);
    
    const atRisk = [];
    for (const candidate of candidates) {
      const [cLng, cLat] = candidate.geometry.coordinates;
      const dist = calculateDistance(lat, lng, cLat, cLng);
      if (dist <= candidate.properties.dangerRadiusKm) {
        atRisk.push({
          id: candidate.properties.id,
          name: candidate.properties.name,
          type: candidate.properties.type,
          distanceKm: dist
        });
      }
    }
    return atRisk;
  }
}

let spatialIndexInstance = null;
function getSpatialIndex() {
  if (!spatialIndexInstance) {
    spatialIndexInstance = new InfrastructureSpatialIndex();
  }
  return spatialIndexInstance;
}

export function enrichEarthquakeFeatures(features) {
  if (!features || !features.length) return;
  const index = getSpatialIndex();
  
  for (const feature of features) {
    if (!feature.geometry || !feature.geometry.coordinates) continue;
    const [lng, lat] = feature.geometry.coordinates;
    const atRisk = index.findInfrastructureNear(lat, lng);
    
    if (atRisk.length > 0) {
      feature.properties = feature.properties || {};
      feature.properties.nearInfrastructure = true;
      feature.properties.infrastructureRisk = atRisk;
    }
  }
}
