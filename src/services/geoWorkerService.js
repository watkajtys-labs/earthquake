import activeFaultsUrl from '../assets/gem_active_faults_harmonized.json?url';
import tectonicPlatesUrl from '../assets/TectonicPlateBoundaries.json?url';
import coastlineUrl from '../assets/ne_110m_coastline.json?url';

let worker = null;
let initPromise = null;
let messageIdCounter = 0;
const callbacks = new Map();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('../workers/geoWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const { type, messageId, payload, error } = e.data;
      
      if (messageId !== undefined && callbacks.has(messageId)) {
        const { resolve, reject } = callbacks.get(messageId);
        callbacks.delete(messageId);
        if (error) {
          reject(new Error(error));
        } else {
          resolve(payload);
        }
      }
    };
  }
  return worker;
}

function sendMessage(type, payload) {
  const w = getWorker();
  const messageId = messageIdCounter++;
  
  return new Promise((resolve, reject) => {
    callbacks.set(messageId, { resolve, reject });
    w.postMessage({ type, messageId, payload });
  });
}

export function initGeoWorker() {
  if (!initPromise) {
    initPromise = sendMessage('INIT', {
      activeFaultsUrl,
      tectonicPlatesUrl,
      coastlineUrl
    });
  }
  return initPromise;
}

export function filterActiveFaults(points, bufferKm = 100) {
  return sendMessage('FILTER_FAULTS', { points, bufferKm });
}

export function getTectonicPlates() {
  return sendMessage('GET_PLATES');
}

export function getCoastline() {
  return sendMessage('GET_COASTLINE');
}
