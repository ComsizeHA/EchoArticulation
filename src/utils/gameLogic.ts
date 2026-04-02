export type GameState = "TITLE" | "ENEMY_TURN" | "PLAYER_TURN" | "EVALUATION" | "RESULT";

// Replaced 12 notes with C Major 8-note scale
export const NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];

export interface NoteEvent {
  note: string;
  timeOffset: number; // offset in seconds from start of sequence
}

export interface TimingFeedback {
  index: number;
  diff: number; // in seconds (negative means early, positive means late)
  msg: string;
}

export const generateSequence = (turn: number, bpm: number = 120, isEnraged: boolean = false): NoteEvent[] => {
  const sequence: NoteEvent[] = [];
  const beatDuration = 60 / bpm; 
  const eighthDuration = beatDuration / 2;
  
  // Starts at 3 notes, cap at 16 notes (Standard)
  // Enraged starts at 6 notes, cap at 20 notes
  const baseCount = isEnraged ? 6 : 2;
  const maxCount = isEnraged ? 20 : 16;
  const noteCount = Math.min(maxCount, baseCount + turn);
  
  let currentTime = 0;
  let currentIndex = 0; 

  for (let i = 0; i < noteCount; i++) {
    // Music theory generation
    if (i === 0) {
      // Start on any scale degree, but weight tonic (0), mediant (2), and dominant (4) slightly more
      const weights = [4, 2, 4, 1, 4, 2, 1, 3]; // Weights for C4, D4, E4, F4, G4, A4, B4, C5
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * totalWeight;
      for (let j = 0; j < weights.length; j++) {
        if (r < weights[j]) {
          currentIndex = j;
          break;
        }
        r -= weights[j];
      }
    } else if (i === noteCount - 1) {
      // Last note should resolve to C4 or C5 or G4
      const resolveOptions = [0, 4, 7];
      currentIndex = resolveOptions[Math.floor(Math.random() * resolveOptions.length)];
    } else {
      // Stepwise motion or small leaps
      const motion = Math.random();
      // Enraged mode has more leaps and complexity
      const leapThreshold = isEnraged ? 0.5 : 0.7; 
      const largeLeapThreshold = isEnraged ? 0.8 : 0.95;

      if (motion < leapThreshold) {
        // Step +/- 1
        currentIndex += Math.random() > 0.5 ? 1 : -1;
      } else if (motion < largeLeapThreshold) {
        // Third or fourth leap
        currentIndex += (Math.floor(Math.random() * 2) + 2) * (Math.random() > 0.5 ? 1 : -1);
      } else {
        // Large arpeggio leap to Tonic or Dominant
        const anchorPoints = [0, 4, 7];
        currentIndex = anchorPoints[Math.floor(Math.random() * anchorPoints.length)];
      }
      // Bound index to 0-7
      currentIndex = Math.max(0, Math.min(7, currentIndex));
    }

    const assignedNote = NOTES[currentIndex];
    sequence.push({ note: assignedNote, timeOffset: currentTime });
    
    if (turn <= 2 && !isEnraged) {
      currentTime += beatDuration; 
    } else {
      // Higher density in Enraged mode
      const eighthChance = isEnraged ? 0.6 : 0.4;
      currentTime += Math.random() > eighthChance ? beatDuration : eighthDuration;
    }
  }
  
  return sequence;
};

export const evaluateSingleInput = (
  expected: NoteEvent,
  actual: NoteEvent,
  tolerance: number = 0.25
): { isCorrectNote: boolean; msg: string; damage: number; score: number } => {
  if (expected.note !== actual.note) {
    return { isCorrectNote: false, msg: "Miss!", damage: 10, score: 0 };
  }
  
  const rawDiff = actual.timeOffset - expected.timeOffset;
  const absDiff = Math.abs(rawDiff);
  const msDiff = Math.round(absDiff * 1000);
  
  // Tighten windows for high-difficulty/Enraged modes (passed via tolerance)
  const perfectThreshold = tolerance * 0.4; // Usually 0.1s for 0.25s tolerance
  
  if (absDiff <= perfectThreshold) {
    return { isCorrectNote: true, msg: "Perfect!", damage: 0, score: 100 };
  } else if (absDiff <= tolerance) {
    const timeStr = rawDiff < 0 ? `Early ${msDiff}ms` : `Late ${msDiff}ms`;
    return { isCorrectNote: true, msg: timeStr, damage: 0, score: 50 };
  } else {
    const timeStr = rawDiff < 0 ? `Too Early (${msDiff}ms)` : `Too Late (${msDiff}ms)`;
    return { isCorrectNote: true, msg: timeStr, damage: 10, score: 0 };
  }
};

export const evaluateInput = (
  expected: NoteEvent[],
  actual: NoteEvent[],
  tolerance: number = 0.25
): { score: number; damageToEnemy: number; damageToPlayer: number; resultText: string; timing: TimingFeedback[]; misses: number } => {
  if (actual.length !== expected.length) {
    return { score: 0, damageToEnemy: 0, damageToPlayer: 20, resultText: "Miss (Wrong Count)", timing: [], misses: 1 };
  }
  
  let perfects = 0;
  let goods = 0;
  let misses = 0;
  const timing: TimingFeedback[] = [];
  
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i];
    const a = actual[i];
    
    if (e.note !== a.note) {
      misses++;
      timing.push({ index: i, diff: 0, msg: "Wrong Note!" });
      continue;
    }
    
    // a.timeOffset - e.timeOffset
    // negative value = a happened before e (Early)
    // positive value = a happened after e (Late)
    const rawDiff = a.timeOffset - e.timeOffset;
    const absDiff = Math.abs(rawDiff);
    const msDiff = Math.round(absDiff * 1000);
    
    let msg = "";
    if (absDiff <= 0.1) {
      perfects++;
      msg = "Perfect";
    } else if (absDiff <= tolerance) {
      goods++;
      msg = rawDiff < 0 ? `Early ${msDiff}ms` : `Late ${msDiff}ms`;
    } else {
      misses++;
      msg = rawDiff < 0 ? `Too Early (${msDiff}ms)` : `Too Late (${msDiff}ms)`;
    }
    timing.push({ index: i, diff: rawDiff, msg });
  }
  
  if (misses > 0) {
    return { score: goods * 50, damageToEnemy: 0, damageToPlayer: misses * 10, resultText: "Miss!", timing, misses };
  } else if (perfects === expected.length) {
    return { score: perfects * 100, damageToEnemy: perfects * 20, damageToPlayer: 0, resultText: "Perfect!", timing, misses };
  } else {
    return { score: perfects * 100 + goods * 50, damageToEnemy: (perfects * 20) + (goods * 10), damageToPlayer: 0, resultText: "Good!", timing, misses };
  }
};
