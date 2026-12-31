/**
 * rooftop.js
 * Santa's Rooftop Mayhem — 3-Act Christmas Adventure Event.
 * Self-contained IIFE module on window.PenFight.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const WIND_DIRS = [
    { label: "E", angle: 0 },
    { label: "SE", angle: Math.PI * 0.25 },
    { label: "S", angle: Math.PI * 0.5 },
    { label: "SW", angle: Math.PI * 0.75 },
    { label: "W", angle: Math.PI },
    { label: "NW", angle: -Math.PI * 0.75 },
    { label: "N", angle: -Math.PI * 0.5 },
    { label: "NE", angle: -Math.PI * 0.25 }
  ];

  const WIND_LEVELS = [
    { id: "calm", label: "CALM", accel: 48 },
    { id: "gust", label: "GUST", accel: 125 },
    { id: "howl", label: "HOWL", accel: 205 },
    { id: "squall", label: "SQUALL", accel: 270 }
  ];

  const ACTS = [
    {
      id: 1,
      title: "ACT I • Frosty Gables",
      shortTitle: "ACT I",
      clock: "10:00 PM",
      rivalName: "Snowman Brawler",
      rivalKind: "snowman",
      bossArmor: 0,
      cpuDiff: "easy",
      minWind: 0,
      maxWind: 1,
      maxChimneyWarps: 3,
      midnightTurn: 0,
      aurora: false,
      roofStyle: "gables",
      patches: [
        { kind: "snow", x: 640, y: 505, rx: 95, ry: 44 }
      ],
      banner: "ACT I — FROSTY GABLES"
    },
    {
      id: 2,
      title: "ACT II • Clocktower Blizzard",
      shortTitle: "ACT II",
      clock: "11:30 PM",
      rivalName: "Reindeer Dasher",
      rivalKind: "reindeer",
      bossArmor: 0,
      cpuDiff: "medium",
      minWind: 1,
      maxWind: 2,
      maxChimneyWarps: 3,
      midnightTurn: 0,
      aurora: false,
      roofStyle: "clocktower",
      patches: [
        { kind: "ice", x: 470, y: 275, rx: 105, ry: 52 },
        { kind: "snow", x: 810, y: 490, rx: 100, ry: 48 }
      ],
      banner: "ACT II — BLIZZARD RISES"
    },
    {
      id: 3,
      title: "ACT III • Midnight Belltower",
      shortTitle: "ACT III",
      clock: "11:59 PM",
      rivalName: "Krampus Hijacker",
      rivalKind: "krampus",
      bossArmor: 2,
      cpuDiff: "hard",
      minWind: 1,
      maxWind: 3,
      maxChimneyWarps: 2,
      midnightTurn: 4,
      aurora: true,
      roofStyle: "belltower",
      patches: [
        { kind: "ice", x: 640, y: 260, rx: 112, ry: 50 },
        { kind: "ice", x: 455, y: 495, rx: 92, ry: 44 },
        { kind: "snow", x: 845, y: 475, rx: 88, ry: 42 }
      ],
      banner: "ACT III — MIDNIGHT BELLTOWER"
    }
  ];

  const PRESENT_POOL = [
    { type: "rocket", weight: 18, label: "ROCKET", color: "#dc2626", ribbon: "#fde047" },
    { type: "giant", weight: 15, label: "CANDY GIANT", color: "#ec4899", ribbon: "#ffffff" },
    { type: "shield", weight: 15, label: "SNOWGLOBE", color: "#0d9488", ribbon: "#a7f3d0" },
    { type: "coal_tnt", weight: 18, label: "TNT COAL", color: "#1e293b", ribbon: "#f97316" },
    { type: "glue", weight: 13, label: "GLUE", color: "#f472b6", ribbon: "#fef08a" },
    { type: "frost", weight: 13, label: "FROST NOVA", color: "#0284c7", ribbon: "#e0f2fe" },
    { type: "wind_flip", weight: 8, label: "GALE FLIP", color: "#6d28d9", ribbon: "#c4b5fd" }
  ];

  const STAR_PRESENT = {
    type: "star",
    label: "NORTH STAR",
    color: "#f59e0b",
    ribbon: "#fffbeb"
  };

  function makeChimneys(desk) {
    return [
      {
        id: "chimney",
        label: "CHIMNEY",
        x: desk.cx - 108,
        y: desk.cy - 22,
        radius: 30
      },
      {
        id: "vent",
        label: "ROOF VENT",
        x: desk.cx + 108,
        y: desk.cy + 26,
        radius: 28
      }
    ];
  }

  let st = null;
  let nextPresentId = 1;

  function createState() {
    return {
      adventureMode: true,
      actIndex: 0,
      turnCounter: 0,
      windDirIdx: 0,
      windLevelIdx: 0,
      chimneyWarps: 0,
      chimneyMode: "portal", // "portal" | "warning" | "furnace"
      chimneys: [],
      patches: [],
      presents: [],
      pendingDrop: null, // { count, forcedType, timer }
      sleighFlyby: null, // { progress, duration, dropped, y }
      midnightTriggered: false,
      auroraBoost: 0,
      blackoutTimer: 0,
      bossArmor: 0,
      giftsOpened: 0,
      coalBlasts: 0,
      chimneyUses: 0,
      outcomeReason: null,
      actBanner: "",
      actBannerTimer: 0
    };
  }

  function getAct() {
    return ACTS[st.actIndex] || ACTS[0];
  }

  function pickPresentDef(forcedType) {
    if (forcedType === "star") return STAR_PRESENT;
    if (forcedType) {
      const hit = PRESENT_POOL.find((p) => p.type === forcedType);
      if (hit) return hit;
    }
    let total = 0;
    for (let i = 0; i < PRESENT_POOL.length; i++) total += PRESENT_POOL[i].weight;
    let roll = Math.random() * total;
    for (let i = 0; i < PRESENT_POOL.length; i++) {
      roll -= PRESENT_POOL[i].weight;
      if (roll <= 0) return PRESENT_POOL[i];
    }
    return PRESENT_POOL[0];
  }

  function clonePatches(list) {
    return (list || []).map((p) => ({ ...p }));
  }

  function resetMatch(adventureMode, startActIdx) {
    st = createState();
    st.adventureMode = !!adventureMode;
    st.actIndex = Math.max(0, Math.min(ACTS.length - 1, startActIdx || 0));
  }

  function setupAct(desk, keepStats) {
    if (!st) st = createState();
    const act = getAct();
    st.turnCounter = 0;
    st.chimneyWarps = 0;
    st.chimneyMode = "portal";
    st.chimneys = makeChimneys(desk);
    st.patches = clonePatches(act.patches);
    st.presents = [];
    st.pendingDrop = null;
    st.sleighFlyby = null;
    st.midnightTriggered = false;
    st.auroraBoost = act.aurora ? 0.65 : 0;
    st.blackoutTimer = 0;
    st.bossArmor = act.bossArmor || 0;
    st.outcomeReason = null;
    st.actBanner = act.banner;
    st.actBannerTimer = 2.1;

    if (!keepStats) {
      st.giftsOpened = 0;
      st.coalBlasts = 0;
      st.chimneyUses = 0;
    }

    st.windDirIdx = Math.floor(Math.random() * WIND_DIRS.length);
    st.windLevelIdx = act.minWind;
  }

  function getWindVector() {
    if (!st) return { ax: 0, ay: 0, dirLabel: "E", levelLabel: "CALM", levelId: "calm", angle: 0, accel: 0 };
    const dir = WIND_DIRS[st.windDirIdx] || WIND_DIRS[0];
    const lvl = WIND_LEVELS[st.windLevelIdx] || WIND_LEVELS[0];
    return {
      ax: Math.cos(dir.angle) * lvl.accel,
      ay: Math.sin(dir.angle) * lvl.accel,
      dirLabel: dir.label,
      levelLabel: lvl.label,
      levelId: lvl.id,
      angle: dir.angle,
      accel: lvl.accel
    };
  }

  function rotateWind(forceHowl) {
    const act = getAct();
    if (forceHowl) {
      st.windDirIdx = (st.windDirIdx + 4) % WIND_DIRS.length;
      st.windLevelIdx = Math.min(WIND_LEVELS.length - 1, Math.max(2, act.maxWind));
    } else {
      const step = Math.random() < 0.5 ? 1 : -1;
      st.windDirIdx = (st.windDirIdx + step + WIND_DIRS.length) % WIND_DIRS.length;
      const span = act.maxWind - act.minWind;
      st.windLevelIdx = act.minWind + Math.floor(Math.random() * (span + 1));
    }
    return getWindVector();
  }

  function startSleighFlyby(count, forcedType) {
    st.sleighFlyby = {
      progress: 0,
      duration: 2.25,
      dropped: false,
      count: count || 1,
      forcedType: forcedType || null,
      y: 78
    };
  }

  function spawnPresent(desk, pens, forcedType) {
    if (!st || st.presents.length >= 4) return null;
    const def = pickPresentDef(forcedType);
    const padX = 115;
    const padY = 92;

    for (let attempt = 0; attempt < 32; attempt++) {
      const x = desk.left + padX + Math.random() * Math.max(60, desk.width - padX * 2);
      const y = desk.top + padY + Math.random() * Math.max(60, desk.height - padY * 2);

      let clear = true;
      for (let i = 0; i < st.chimneys.length; i++) {
        const ch = st.chimneys[i];
        if (Math.hypot(x - ch.x, y - ch.y) < ch.radius + 52) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      for (let i = 0; i < pens.length; i++) {
        if (!pens[i].fellOff && Math.hypot(x - pens[i].x, y - pens[i].y) < 96) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      for (let i = 0; i < st.presents.length; i++) {
        if (Math.hypot(x - st.presents[i].x, y - st.presents[i].y) < 76) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const present = {
        id: nextPresentId++,
        type: def.type,
        label: def.label,
        color: def.color,
        ribbon: def.ribbon,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: def.type === "star" ? 24 : 21,
        angle: (Math.random() - 0.5) * 0.4,
        bobPhase: Math.random() * Math.PI * 2,
        parachute: 1.0, // drops from 1 -> 0
        opened: false,
        mass: def.type === "coal_tnt" ? 0.95 : 0.65,
        invMass: 1 / (def.type === "coal_tnt" ? 0.95 : 0.65)
      };
      st.presents.push(present);
      return present;
    }
    return null;
  }

  function addGluePatch(x, y) {
    if (!st) return;
    st.patches.push({
      kind: "glue",
      x,
      y,
      rx: 68,
      ry: 52,
      turnsLeft: 3
    });
    if (st.patches.length > 6) {
      const idx = st.patches.findIndex((p) => p.kind === "glue");
      if (idx >= 0) st.patches.splice(idx, 1);
    }
  }

  function onChimneyWarp() {
    if (!st) return { mode: "portal" };
    const act = getAct();
    st.chimneyWarps += 1;
    st.chimneyUses += 1;
    if (st.chimneyWarps >= act.maxChimneyWarps) {
      st.chimneyMode = "furnace";
    } else if (st.chimneyWarps === act.maxChimneyWarps - 1) {
      st.chimneyMode = "warning";
    }
    return {
      mode: st.chimneyMode,
      warps: st.chimneyWarps,
      maxWarps: act.maxChimneyWarps
    };
  }

  function tickVisuals(dt, desk, pens, onDrop) {
    if (!st) return;
    if (st.actBannerTimer > 0) st.actBannerTimer = Math.max(0, st.actBannerTimer - dt);
    if (st.blackoutTimer > 0) st.blackoutTimer = Math.max(0, st.blackoutTimer - dt);

    for (let i = 0; i < st.presents.length; i++) {
      const p = st.presents[i];
      if (p.parachute > 0) {
        p.parachute = Math.max(0, p.parachute - dt * 1.45);
      }
    }

    if (st.sleighFlyby) {
      st.sleighFlyby.progress += dt / st.sleighFlyby.duration;
      if (!st.sleighFlyby.dropped && st.sleighFlyby.progress >= 0.48) {
        st.sleighFlyby.dropped = true;
        const spawned = [];
        const cnt = st.sleighFlyby.count || 1;
        for (let i = 0; i < cnt; i++) {
          const item = spawnPresent(desk, pens, i === 0 ? st.sleighFlyby.forcedType : null);
          if (item) spawned.push(item);
        }
        if (onDrop && spawned.length) onDrop(spawned);
      }
      if (st.sleighFlyby.progress >= 1) {
        st.sleighFlyby = null;
      }
    }
  }

  /**
   * Advances turn-based Rooftop adventure systems after each flick settles.
   * Returns events object so main.js can play audio/callouts cleanly.
   */
  function onTurnResolved(openingProtected) {
    if (!st) return {};
    const act = getAct();
    st.turnCounter += 1;

    // Decay temporary glue puddles
    for (let i = st.patches.length - 1; i >= 0; i--) {
      const p = st.patches[i];
      if (typeof p.turnsLeft === "number") {
        p.turnsLeft -= 1;
        if (p.turnsLeft <= 0) st.patches.splice(i, 1);
      }
    }

    const events = {
      wind: rotateWind(false),
      sleighStarted: false,
      midnightChime: false,
      furnaceActivated: false
    };

    // Midnight Chime climax in Act III
    if (!st.midnightTriggered && act.midnightTurn > 0 && st.turnCounter >= act.midnightTurn) {
      st.midnightTriggered = true;
      st.auroraBoost = 1.0;
      st.chimneyMode = "furnace";
      events.midnightChime = true;
      events.furnaceActivated = true;
      startSleighFlyby(2, "star");
      events.sleighStarted = true;
      return events;
    }

    // Periodic Santa flyby every 2 turns (starting after turn 1)
    if (!openingProtected && st.turnCounter % 2 === 0 && st.presents.length < 3) {
      const count = act.id >= 2 && st.presents.length === 0 ? 2 : 1;
      startSleighFlyby(count, null);
      events.sleighStarted = true;
    }

    return events;
  }

  function removePresent(id) {
    if (!st) return;
    st.presents = st.presents.filter((p) => p.id !== id);
  }

  function recordGiftOpened(isCoal) {
    if (!st) return;
    st.giftsOpened += 1;
    if (isCoal) st.coalBlasts += 1;
  }

  function damageBossArmor() {
    if (!st || st.bossArmor <= 0) return 0;
    st.bossArmor = Math.max(0, st.bossArmor - 1);
    return st.bossArmor;
  }

  function hasNextAct() {
    return !!st && st.adventureMode && st.actIndex + 1 < ACTS.length;
  }

  function advanceAct() {
    if (!hasNextAct()) return false;
    st.actIndex += 1;
    return true;
  }

  function isFinalAct() {
    return !!st && st.actIndex >= ACTS.length - 1;
  }

  function getSnapshot() {
    if (!st) return null;
    const act = getAct();
    const wind = getWindVector();
    return {
      adventureMode: st.adventureMode,
      actId: act.id,
      actTitle: act.title,
      actShort: act.shortTitle,
      clock: st.midnightTriggered ? "12:00 AM" : act.clock,
      rivalName: act.rivalName,
      rivalKind: act.rivalKind,
      roofStyle: act.roofStyle,
      aurora: act.aurora || st.auroraBoost > 0,
      auroraBoost: st.auroraBoost,
      midnightTriggered: st.midnightTriggered,
      bossArmor: st.bossArmor,
      maxBossArmor: act.bossArmor || 0,
      wind,
      chimneys: st.chimneys,
      chimneyMode: st.chimneyMode,
      chimneyWarps: st.chimneyWarps,
      maxChimneyWarps: act.maxChimneyWarps,
      patches: st.patches,
      presents: st.presents,
      sleighFlyby: st.sleighFlyby,
      turnCounter: st.turnCounter,
      nextSleighIn: Math.max(1, 2 - (st.turnCounter % 2)),
      giftsOpened: st.giftsOpened,
      coalBlasts: st.coalBlasts,
      chimneyUses: st.chimneyUses,
      actBanner: st.actBannerTimer > 0 ? st.actBanner : "",
      actBannerAlpha: Math.min(1, st.actBannerTimer * 1.4),
      outcomeReason: st.outcomeReason
    };
  }

  function setOutcomeReason(reason) {
    if (st) st.outcomeReason = reason;
  }

  PenFight.Rooftop = {
    ACTS,
    WIND_DIRS,
    WIND_LEVELS,
    resetMatch,
    setupAct,
    getAct,
    getWindVector,
    rotateWind,
    startSleighFlyby,
    spawnPresent,
    addGluePatch,
    onChimneyWarp,
    tickVisuals,
    onTurnResolved,
    removePresent,
    recordGiftOpened,
    damageBossArmor,
    hasNextAct,
    advanceAct,
    isFinalAct,
    getSnapshot,
    setOutcomeReason
  };
})(window);
