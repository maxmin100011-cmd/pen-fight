/**
 * src/render/renderer.js
 * Main renderFrame(ctx, state) orchestrator and public PenFight.Renderer API.
 * Depends on: palettes.js, floors.js, desks.js, entities.js
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function renderFrame(ctx, state) {
    const {
      width,
      height,
      desk,
      pens,
      orbs,
      blackHole,
      wormholes,
      lavaWarningPad,
      theme,
      activeIdx,
      aimState,
      particles,
      camera,
      time,
      openingShield,
      ball
    } = state;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // Camera zoom + screen shake transform
    const focusX = camera.focusX || width * 0.5;
    const focusY = camera.focusY || height * 0.5;
    ctx.translate(width * 0.5 + camera.shakeX, height * 0.5 + camera.shakeY);
    if (camera.shakeRot) ctx.rotate(camera.shakeRot);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-focusX, -focusY);

    // 1. Floor
    if (theme === "jjk") {
      R.drawJjkFloor(ctx, width, height, state.jjk, time);
    } else if (theme === "heist" && R.drawHeistFloorV2) {
      R.drawHeistFloorV2(ctx, width, height, state.heist, time);
    } else {
      R.drawFloor(ctx, width, height, theme, time, state.rooftop);
    }

    // 2. Pens/Brushes that already fell off drop behind the desk surface
    for (let i = 0; i < pens.length; i++) {
      if (pens[i].fellOff) {
        if (theme === "painttank") R.drawPaintBrush(ctx, pens[i], false, time, state.paintTank);
        else if (theme === "jjk") R.drawJjkPen(ctx, pens[i], false, time, state.jjk);
        else R.drawPen(ctx, pens[i], false, time);
      }
    }

    // 3. Desk (Classic, Frozen, Hell, Black Hole, Lava, Titan, Football, Rooftop, Paint Tank, Pirates, or JJK)

    if (theme === "jjk") {
      R.drawJjkDesk(ctx, desk, state.jjk, time);
      R.drawJjkBackEntities(ctx, desk, state.jjk, time);
    } else if (theme === "heist" && R.drawHeistDesk) {
      R.drawHeistDesk(ctx, desk, state.heist, time);
      R.drawHeistProps(ctx, desk, state.heist, time);
    } else if (theme === "painttank") {
      R.drawPaintTankBack(ctx, desk, state.paintTank, time);
      R.drawPaintRibbons(ctx, state.paintTank);
    } else if (theme === "pirates") {
      R.drawPiratesOcean(ctx, width, height, state.pirates, time);
      R.drawPiratesDeck(ctx, desk, state.pirates, time);
    } else if (theme === "rooftop") {
      R.drawRooftopDesk(ctx, desk, time, state.rooftop);
    } else if (theme === "frozen") {
      R.drawFrozenDesk(ctx, desk, time);
    } else if (theme === "hell") {
      R.drawHellDesk(ctx, desk, time);
    } else if (theme === "blackhole") {
      R.drawBlackHoleDesk(ctx, desk, time);
    } else if (theme === "lava") {
      R.drawLavaDesk(ctx, desk, lavaWarningPad || 0, time);
    } else if (theme === "titan") {
      R.drawTitanDesk(ctx, desk, time);
    } else if (theme === "slate") {
      R.drawSlateDesk(ctx, desk);
    } else if (theme === "graph") {
      R.drawGraphDesk(ctx, desk);
    } else if (theme === "football") {
      R.drawFootballDesk(ctx, desk);
    } else {
      R.drawWoodenDesk(ctx, desk);
    }
    if (openingShield && theme !== "painttank" && theme !== "pirates") {
      R.drawOpeningBumper(ctx, desk, time);
    }

    // 3a. Black Hole & Cosmic Wormhole Web
    R.drawBlackHole(ctx, blackHole, time);
    R.drawWormholes(ctx, wormholes, time);

    // 3a-1. Batch 1 Enhancements (Ice Crystals/Cracks/Wind, Hell Embers/Ring, Football Pads/Corners/Strike)
    if (state.batch1) {
      R.drawBatch1Overlays(ctx, theme, desk, state.batch1, time);
    }
    if (state.batch2) {
      R.drawBatch2Overlays(ctx, theme, desk, state.batch2, time);
    }
    if (state.training) {
      R.drawTrainingOverlays(ctx, desk, state.training, time, pens[0], aimState);
    }

    // 3a-2. Santa's Rooftop Terrain Patches & Dual Brick Chimneys
    if (theme === "rooftop" && state.rooftop) {
      R.drawRooftopPatches(ctx, state.rooftop.patches, time);
      R.drawChimneys(ctx, state.rooftop.chimneys, state.rooftop.chimneyMode, time);
    }

    if (theme !== "football" && theme !== "painttank") {
      for (let i = 0; i < pens.length; i++) {
        R.drawEdgeDanger(ctx, pens[i], desk);
      }
    }

    // 3b. Cosmic Power Orbs & Rooftop Gift Boxes
    R.drawOrbs(ctx, orbs, time);
    if (theme === "rooftop" && state.rooftop) {
      R.drawPresents(ctx, state.rooftop.presents, time);
    }

    if (theme === "football") R.drawBall(ctx, ball);
    if (theme === "heist" && state.heist) R.drawHeistTeacher(ctx, desk, state.heist, time);

    // 4. Pens / Paint Brushes currently on the desk / inside the tank
    for (let i = 0; i < pens.length; i++) {
      if (!pens[i].fellOff) {
        if (theme === "painttank") {
          R.drawPaintBrush(ctx, pens[i], i === activeIdx && state.showTurnRing, time, state.paintTank);
        } else if (theme === "jjk") {
          R.drawJjkPen(ctx, pens[i], i === activeIdx && state.showTurnRing, time, state.jjk);
        } else {
          R.drawPen(ctx, pens[i], i === activeIdx && state.showTurnRing, time);
        }
      }
    }

    // 4a. Paint Tank translucent front glaze, wave meniscus, splash drops, open rim & Act banner
    if (theme === "painttank") {
      R.drawPaintTankFront(ctx, desk, state.paintTank, time, openingShield);
      R.drawPaintTankBanner(ctx, width, height, state.paintTank);
    }

    // 4b. Rooftop Santa Sleigh Flyby, Blizzard Wind Streaks & Act Banner
    if (theme === "rooftop" && state.rooftop) {
      R.drawWindStreaks(ctx, state.rooftop.wind, width, height, time);
      R.drawSleighFlyby(ctx, state.rooftop.sleighFlyby, width, time);
      R.drawRooftopBanner(ctx, width, height, state.rooftop);
    }

    // 5. Aiming overlay (for human or CPU wind-up)
    if (aimState && aimState.active && pens[activeIdx]) {
      R.drawAimOverlay(ctx, pens[activeIdx], aimState);
    }

    // 5b. Turn timer ring around active human pen
    if (state.turnTimer && pens[activeIdx]) {
      R.drawTurnTimer(ctx, pens[activeIdx], state.turnTimer.timeLeft, state.turnTimer.total, time);
    }

    // 6. Particles & floating callouts
    particles.draw(ctx);

    // 7. JJK & Heist Front Overlays
    if (theme === "jjk" && R.drawJjkFrontOverlays) {
      R.drawJjkFrontOverlays(ctx, width, height, state.jjk, time);
    }
    if (theme === "heist" && R.drawHeistFrontOverlays) {
      R.drawHeistFrontOverlays(ctx, width, height, desk, state.heist, time);
    }

    ctx.restore();
  }

  PenFight.Renderer = {
    PEN_PALETTES: R.PEN_PALETTES,
    HELL_CPU_PALETTES: R.HELL_CPU_PALETTES,
    TITAN_PALETTE: R.TITAN_PALETTE,
    ROOFTOP_PALETTES: R.ROOFTOP_PALETTES,
    COOP_PALETTES: R.COOP_PALETTES,
    PRACTICE_PALETTES: R.PRACTICE_PALETTES,
    renderFrame
  };
})(window);
