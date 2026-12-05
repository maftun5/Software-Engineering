// milestones.js
// Pure functions for the page-count milestone feature.
// A milestone fires every 200 pages of finished reading.

/** Returns the milestone level for a given total page count. */
export function milestoneLevel(total) {
  return Math.floor(total / 200);
}

/**
 * Returns true when a celebration banner should be shown.
 * @param {number} currentLevel  - milestoneLevel(finishedTotal) right now
 * @param {number} celebratedLevel - highest level already celebrated (from localStorage)
 */
export function shouldCelebrate(currentLevel, celebratedLevel) {
  return currentLevel > 0 && currentLevel > celebratedLevel;
}

const MILESTONE_KEY = 'myshelf:milestone:v1';

export function loadCelebratedLevel() {
  try {
    const raw = localStorage.getItem(MILESTONE_KEY);
    if (raw === null) return 0;
    const val = parseInt(raw, 10);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function saveCelebratedLevel(level) {
  try {
    localStorage.setItem(MILESTONE_KEY, String(level));
  } catch {
    // ignore storage errors
  }
}
