/**
 * src/app/main.js
 * Thin boot orchestrator: binds input/menu handlers, runs initial stage/HUD/menu setup, and starts the animation loop.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});

  // ---------------- BOOT ----------------

  App.bindInputEvents();
  App.bindMenuEvents();

  global.addEventListener("resize", App.fitStage);
  if (global.visualViewport) {
    global.visualViewport.addEventListener("resize", App.fitStage);
  }
  global.addEventListener("orientationchange", () => {
    setTimeout(App.fitStage, 120);
  });
  App.fitStage();
  App.syncAudioButtons();
  App.syncEventOptionsBar();
  App.grantRankBadges(null);
  App.writeArenaSave();
  App.renderArenaHub();
  App.syncClassicSummary();
  App.setupEventArena();
  App.spawnRoundPens();
  global.requestAnimationFrame(App.gameLoop);
})(window);
