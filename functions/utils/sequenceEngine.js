/**
 * @file sequenceEngine.js
 * @description Engine to classify earthquake sequences into Aftershocks or Swarms based on temporal and magnitude decay.
 */

/**
 * Classifies an earthquake sequence.
 * 
 * Rules:
 * - Sort quakes by time.
 * - Identify the mainshock (the earthquake with the maximum magnitude).
 * - Aftershock: Large magnitude event followed by decaying activity. Usually clear mainshock.
 * - Swarm: Event magnitudes are similar and temporal density is high. No clear dominant mainshock.
 *
 * @param {Array<Object>} cluster - Array of earthquake objects (must contain properties.mag and properties.time)
 * @returns {Object} { classification: "Aftershock" | "Swarm" | "Unknown", confidenceScore: number }
 */
export function classifySequence(cluster) {
    if (!cluster || cluster.length === 0) {
        return { classification: "Unknown", confidenceScore: 0.0 };
    }
    
    // Not enough data to classify confidently
    if (cluster.length < 3) {
        return { classification: "Unknown", confidenceScore: 0.0 };
    }

    const sortedQuakes = [...cluster].sort((a, b) => a.properties.time - b.properties.time);
    
    // Find mainshock
    let mainshockIndex = 0;
    let maxMag = -Infinity;
    
    for (let i = 0; i < sortedQuakes.length; i++) {
        const mag = sortedQuakes[i].properties.mag;
        if (mag > maxMag) {
            maxMag = mag;
            mainshockIndex = i;
        }
    }

    // Find the second largest magnitude
    let secondMaxMag = -Infinity;
    for (let i = 0; i < sortedQuakes.length; i++) {
        if (i === mainshockIndex) continue;
        const mag = sortedQuakes[i].properties.mag;
        if (mag > secondMaxMag) {
            secondMaxMag = mag;
        }
    }

    const magnitudeGap = maxMag - secondMaxMag;
    
    let isSwarm = false;
    let confidenceScore = 0.5;

    // Swarm criteria: Event magnitudes are similar (small gap)
    if (magnitudeGap < 0.5) {
        isSwarm = true;
        // Confidence increases as the gap is smaller and number of quakes is higher
        confidenceScore = Math.min(1.0, 0.5 + (0.5 - magnitudeGap) + (cluster.length / 100));
    } else {
        // Aftershock criteria: Clear mainshock
        // Usually mainshock is early in the sequence. If it's the very last event, it might be a foreshock sequence or evolving swarm, but standard logic treats it as Aftershock sequence if clear gap.
        isSwarm = false;
        confidenceScore = Math.min(1.0, 0.5 + magnitudeGap / 2);
        
        // Penalize confidence if mainshock is at the very end
        if (mainshockIndex === sortedQuakes.length - 1) {
            confidenceScore -= 0.2;
        }
    }

    // Ensure confidenceScore is bounded [0, 1]
    confidenceScore = Math.max(0.0, Math.min(1.0, confidenceScore));

    return {
        classification: isSwarm ? "Swarm" : "Aftershock",
        confidenceScore: parseFloat(confidenceScore.toFixed(2))
    };
}
