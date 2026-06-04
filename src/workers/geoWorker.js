import { 
  calculateBoundingBoxFromPoints, 
  filterGeoJSONByBoundingBox,
  initializeSpatialIndex
} from '../utils/geoSpatialUtils.js';

let activeFaultsData = null;
let tectonicPlatesData = null;
let coastlineData = null;

let initializationPromise = null;

// Ensure spatial operations are properly bound
self.onmessage = async (e) => {
  const { type, messageId, payload } = e.data;
  
  if (!type) return;

  try {
    let result = null;
    
    // If not INIT, wait for initialization to complete first
    if (type !== 'INIT') {
      if (initializationPromise) {
        await initializationPromise;
      }
    }
    
    switch (type) {
      case 'INIT':
        if (!initializationPromise) {
          initializationPromise = initialize(payload);
        }
        result = await initializationPromise;
        break;
      case 'FILTER_FAULTS':
        result = filterFaults(payload);
        break;
      case 'GET_PLATES':
        result = tectonicPlatesData;
        break;
      case 'GET_COASTLINE':
        result = coastlineData;
        break;
      default:
        throw new Error(`Unknown message type: ${type}`);
    }
    
    self.postMessage({ type: `${type}_RESULT`, messageId, payload: result });
  } catch (error) {
    self.postMessage({ type: 'ERROR', messageId, error: error.message });
  }
};

async function initialize({ activeFaultsUrl, tectonicPlatesUrl, coastlineUrl }) {
  // Fetch data only if not already loaded
  const promises = [];
  
  if (!activeFaultsData) {
    promises.push(
      fetch(activeFaultsUrl)
        .then(res => res.json())
        .then(data => {
          activeFaultsData = data;
          initializeSpatialIndex(activeFaultsData);
        })
    );
  }
  
  if (!tectonicPlatesData) {
    promises.push(
      fetch(tectonicPlatesUrl)
        .then(res => res.json())
        .then(data => {
          tectonicPlatesData = data;
        })
    );
  }

  if (!coastlineData && coastlineUrl) {
    promises.push(
      fetch(coastlineUrl)
        .then(res => res.json())
        .then(data => {
          coastlineData = data;
        })
    );
  }
  
  await Promise.all(promises);
  return true;
}

function filterFaults({ points, bufferKm = 100 }) {
  if (!activeFaultsData) {
    return null;
  }
  
  const boundingBox = calculateBoundingBoxFromPoints(points, bufferKm);
  
  if (boundingBox) {
    return filterGeoJSONByBoundingBox(activeFaultsData, boundingBox);
  }
  
  // Return the full dataset if no bounding box could be calculated
  return activeFaultsData;
}
