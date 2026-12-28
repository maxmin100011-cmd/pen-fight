/**
 * heist.js
 * Last Bench Heist event logic (Step 1: Teacher cycle, noise meter, 3 strikes, Stage 1).
 * Plain IIFE module on window.PenFight.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  // Single config object for all timings, noise values, and rules
  const CONFIG = {
    // Teacher cycle durations (seconds)
    writingMin: 3.0,
    writingMax: 6.0,
    writingMinAtMaxNoise: 1.5, // Shortens WRITING time as noise climbs toward 100
    warningDuration: 0.8,
    watchingMin: 1.5,
    watchingMax: 2.5,

    // Noise meter (0..100)
    noiseMax: 100,
    noiseResetAfterMax: 40,
    noisePerFlickMin: 4,
    noisePerFlickMax: 16,
    noisePerImpactScale: 0.042, // impactSpeed * scale
    noisePerImpactMax: 42,
    noiseDrainPerSec: 9.0,      // drains while no pen is moving

    // Strikes & skips
    maxStrikes: 3,

    // CPU mistake chance (so CPU can occasionally get caught too)
    cpuMistakeChance: 0.08,
    cpuHoldPollMin: 0.08,

    // Step 1: single stage
    stages: [
      {
        id: 1,
        name: "Bench Rival",
        cpuDiff: "medium",
        noiseMult: 1.0,
        cycleMult: 1.0
      }
    ]
  };

  const TEACHER_STATES = {
    WRITING: "writing",
    WARNING: "warning",
    WATCHING: "watching"
  };

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function createState() {
    return {
      stageIndex: 0,
      teacherState: TEACHER_STATES.WRITING,
      teacherTimer: 0,
      teacherDuration: 4.5,
      noise: 0,
      strikes: [0, 0], // [player, cpu]
      skipTurns: [0, 0], // [player, cpu]
      culpritIdx: 0,
      caughtThisFlick: false,
      noiseStrikeThisTurn: false,
      timesCaughtPlayer: 0,
      timesCaughtCpu: 0,
      maxNoiseReached: 0,
      cpuMistakeArmed: false,
      outcomeReason: null // "ko" | "player_strikes" | "cpu_strikes" | null
    };
  }

  let st = createState();

  function getStage() {
    return CONFIG.stages[st.stageIndex] || CONFIG.stages[0];
  }

  function computeWritingDuration() {
    const noiseRatio = Math.max(0, Math.min(1, st.noise / CONFIG.noiseMax));
    const base = randomRange(CONFIG.writingMin, CONFIG.writingMax);
    const shortened = base - noiseRatio * (base - CONFIG.writingMinAtMaxNoise);
    const stage = getStage();
    return Math.max(1.0, shortened * (stage.cycleMult || 1));
  }

  function computeWatchingDuration() {
    const stage = getStage();
    return Math.max(0.8, randomRange(CONFIG.watchingMin, CONFIG.watchingMax) * (stage.cycleMult || 1));
  }

  function enterTeacherState(nextState) {
    st.teacherState = nextState;
    st.teacherTimer = 0;
    if (nextState === TEACHER_STATES.WRITING) {
      st.teacherDuration = computeWritingDuration();
    } else if (nextState === TEACHER_STATES.WARNING) {
      st.teacherDuration = CONFIG.warningDuration;
    } else {
      st.teacherDuration = computeWatchingDuration();
    }
  }

  function resetMatch() {
    st = createState();
    enterTeacherState(TEACHER_STATES.WRITING);
  }

  function resetRound() {
    st.noise = 0;
    st.skipTurns = [0, 0];
    st.caughtThisFlick = false;
    st.noiseStrikeThisTurn = false;
    st.cpuMistakeArmed = false;
    st.outcomeReason = null;
    enterTeacherState(TEACHER_STATES.WRITING);
  }

  /**
   * Advances the teacher state machine using game-scaled dt.
   * Returns { changed: boolean, prevState, newState }.
   */
  function tickTeacher(dt) {
    if (dt <= 0) return { changed: false, prevState: st.teacherState, newState: st.teacherState };
    st.teacherTimer += dt;
    if (st.teacherTimer < st.teacherDuration) {
      return { changed: false, prevState: st.teacherState, newState: st.teacherState };
    }
    const prevState = st.teacherState;
    if (prevState === TEACHER_STATES.WRITING) {
      enterTeacherState(TEACHER_STATES.WARNING);
    } else if (prevState === TEACHER_STATES.WARNING) {
      enterTeacherState(TEACHER_STATES.WATCHING);
    } else {
      enterTeacherState(TEACHER_STATES.WRITING);
    }
    return { changed: true, prevState, newState: st.teacherState };
  }

  function addNoise(amount) {
    if (amount <= 0) return false;
    st.noise = Math.min(CONFIG.noiseMax, st.noise + amount);
    if (st.noise > st.maxNoiseReached) st.maxNoiseReached = st.noise;
    return st.noise >= CONFIG.noiseMax;
  }

  function onFlick(actorIdx, power) {
    st.culpritIdx = actorIdx === 1 ? 1 : 0;
    st.caughtThisFlick = false;
    st.noiseStrikeThisTurn = false;
    st.cpuMistakeArmed = false;

    const p = Math.max(0, Math.min(1, power || 0));
    const base = CONFIG.noisePerFlickMin + (CONFIG.noisePerFlickMax - CONFIG.noisePerFlickMin) * p;
    const stage = getStage();
    const mult = st.culpritIdx === 0 ? (stage.noiseMult || 1) : 1;
    return addNoise(base * mult);
  }

  function onCollision(impactSpeed) {
    const raw = Math.min(CONFIG.noisePerImpactMax, Math.max(0, impactSpeed) * CONFIG.noisePerImpactScale);
    const stage = getStage();
    const mult = st.culpritIdx === 0 ? (stage.noiseMult || 1) : 1;
    return addNoise(raw * mult);
  }

  function drainNoise(dt) {
    if (dt <= 0 || st.noise <= 0) return;
    st.noise = Math.max(0, st.noise - CONFIG.noiseDrainPerSec * dt);
  }

  /**
   * Checks if any pen is moving while the teacher is WATCHING.
   * Fires at most once per flick. Returns { caught: boolean, culpritIdx, strikes }
   */
  function checkCaught(anyMoving) {
    if (!anyMoving) return null;
    if (st.teacherState !== TEACHER_STATES.WATCHING) return null;
    if (st.caughtThisFlick) return null;

    st.caughtThisFlick = true;
    const idx = st.culpritIdx === 1 ? 1 : 0;
    st.strikes[idx] = Math.min(CONFIG.maxStrikes, st.strikes[idx] + 1);
    st.skipTurns[idx] += 1;
    if (idx === 0) st.timesCaughtPlayer += 1;
    else st.timesCaughtCpu += 1;

    return { caught: true, culpritIdx: idx, strikes: st.strikes[idx] };
  }

  /**
   * Handles noise reaching 100 ("she walks to your bench").
   * Gives 1 strike to the player and resets meter to noiseResetAfterMax.
   */
  function checkNoiseMax() {
    if (st.noise < CONFIG.noiseMax || st.noiseStrikeThisTurn) return null;
    st.noiseStrikeThisTurn = true;
    st.strikes[0] = Math.min(CONFIG.maxStrikes, st.strikes[0] + 1);
    st.noise = CONFIG.noiseResetAfterMax;
    st.timesCaughtPlayer += 1;
    return { triggered: true, culpritIdx: 0, strikes: st.strikes[0], newNoise: st.noise };
  }

  /**
   * Determines who takes the next turn, handling skipped turns cleanly
   * (including the edge case where both sides have skipTurns > 0).
   */
  function nextTurnIndex(actorIdx) {
    const actor = actorIdx === 1 ? 1 : 0;
    const other = 1 - actor;

    if (st.skipTurns[0] > 0 && st.skipTurns[1] > 0) {
      st.skipTurns[0] -= 1;
      st.skipTurns[1] -= 1;
      return { nextIdx: other, skippedIdx: null, bothCleared: true };
    }

    if (st.skipTurns[other] > 0) {
      st.skipTurns[other] -= 1;
      return { nextIdx: actor, skippedIdx: other, bothCleared: false };
    }

    return { nextIdx: other, skippedIdx: null, bothCleared: false };
  }

  function isWatching() {
    return st.teacherState === TEACHER_STATES.WATCHING;
  }

  function isWarning() {
    return st.teacherState === TEACHER_STATES.WARNING;
  }

  function isWriting() {
    return st.teacherState === TEACHER_STATES.WRITING;
  }

  function shouldCpuReleaseNow() {
    if (st.teacherState === TEACHER_STATES.WRITING) return true;
    if (st.cpuMistakeArmed) return true;
    return false;
  }

  function maybeArmCpuMistake() {
    st.cpuMistakeArmed = Math.random() < CONFIG.cpuMistakeChance;
    return st.cpuMistakeArmed;
  }

  function getSnapshot() {
    const stage = getStage();
    const progress = st.teacherDuration > 0 ? Math.max(0, Math.min(1, st.teacherTimer / st.teacherDuration)) : 0;
    return {
      stageId: stage.id,
      stageName: stage.name,
      teacherState: st.teacherState,
      teacherTimer: st.teacherTimer,
      teacherDuration: st.teacherDuration,
      teacherProgress: progress,
      noise: st.noise,
      noiseMax: CONFIG.noiseMax,
      strikes: [st.strikes[0], st.strikes[1]],
      maxStrikes: CONFIG.maxStrikes,
      skipTurns: [st.skipTurns[0], st.skipTurns[1]],
      timesCaughtPlayer: st.timesCaughtPlayer,
      timesCaughtCpu: st.timesCaughtCpu,
      maxNoiseReached: Math.round(st.maxNoiseReached),
      outcomeReason: st.outcomeReason
    };
  }

  function setOutcomeReason(reason) {
    st.outcomeReason = reason;
  }

  PenFight.Heist = {
    CONFIG,
    TEACHER_STATES,
    resetMatch,
    resetRound,
    tickTeacher,
    onFlick,
    onCollision,
    drainNoise,
    checkCaught,
    checkNoiseMax,
    nextTurnIndex,
    isWatching,
    isWarning,
    isWriting,
    shouldCpuReleaseNow,
    maybeArmCpuMistake,
    getStage,
    getSnapshot,
    setOutcomeReason
  };
})(window);
