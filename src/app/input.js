/**
 * src/app/input.js
 * Turn gating, power toggles, flick execution, aim drag, and keyboard/pointer/touch/wheel event bindings.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, Audio, Heist, Training } = PenFight;

  // ---------------- INPUT & FLICK EXECUTION ----------------

  function isHumanTurn() {
    if (App.state.screen !== "playing" || App.state.turnPhase !== "aim") return false;
    if (App.isFootballMode()) {
      const pen = App.state.pens[App.state.activeIdx];
      return !!(pen && !pen.isCpu);
    }
    if (App.isHellMode()) return App.state.activeIdx === 0;
    if (App.isTitanMode()) return App.state.activeIdx < App.getTitanBossIndex();
    if (App.isClassicMode()) {
      const pen = App.state.pens[App.state.activeIdx];
      return !!(pen && !pen.isCpu && !pen.isTarget);
    }
    if (App.getActiveMode() === "cpu" && App.state.activeIdx > 0) return false;
    return true;
  }

  function getCurrentPower() {
    if (App.state.mouseDrag.active) return App.state.mouseDrag.power;
    if (App.state.kbd.charging) return App.state.kbd.power;
    return 0;
  }

  function toggleHeavyMode() {
    if (!App.isHellMode() || !App.isHumanTurn()) return;
    App.state.powerMode.heavy = !App.state.powerMode.heavy;
    Audio.playUiClick();
    App.syncPowerModeButtons();
  }

  function toggleBoostMode() {
    if (!App.isHellMode() || !App.isHumanTurn()) return;
    App.state.powerMode.boost = !App.state.powerMode.boost;
    Audio.playUiClick();
    App.syncPowerModeButtons();
  }

  function selectTitanPower(powerKey) {
    if (!App.isTitanMode() || !App.isHumanTurn() || App.state.titanCharges <= 0) return;
    App.state.titanSelectedPower = App.state.titanSelectedPower === powerKey ? null : powerKey;
    Audio.playUiClick();
    App.syncTitanPowerButtons();
  }

  function getActiveTurnSeconds() {
    if (App.isArenaMode()) return 8;
    return App.settings.turnSeconds;
  }

  function isTurnTimed() {
    if (App.isTrainingMode()) return false;
    if (App.getActiveTurnSeconds() <= 0) return false;
    if (App.state.screen !== "playing" || App.state.turnPhase !== "aim") return false;
    if (!App.isHumanTurn()) return false;
    if (App.isHeistMode() && Heist && Heist.isWatching()) return false;
    return App.state.pens.length >= 2;
  }

  function expireTurn() {
    const pen = App.state.pens[App.state.activeIdx];
    if (!pen || pen.fellOff) return;

    // Cancel any active drag/charge so a late release cannot flick
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.activePointerId = null;
    App.setCancelAimVisible(false);
    App.state.kbd.active = false;
    App.state.kbd.charging = false;
    App.state.kbd.power = 0;

    if (pen.frozenTurns > 0) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
    }

    Audio.playTimeUp();
    App.particles.spawnCallout(pen.x, pen.y - 42, "TIME'S UP!", "#fca5a5");

    App.state.stats.turns += 1;
    App.state.roundTurns += 1;
    App.state.lastFlickSpin = 0;
    App.state.lastFlickOwner = App.state.activeIdx;
    App.state.turnTimeLeft = 0;
    App.state.lastTickMark = null;
    App.state.turnPhase = "simulating";
    App.updateHud();
  }

  function executeFlick(angle, power, spinLevel) {
    const pen = App.state.pens[App.state.activeIdx];
    if (!pen || pen.fellOff) return;

    App.dismissFirstHint();

    if (App.isHellMode() && App.state.activeIdx === 0) {
      pen.heavyActive = App.state.powerMode.heavy;
      pen.boostActive = App.state.powerMode.boost;
      pen.boostBlasted = false;
      const giant = pen.giantTurns > 0;
      const massMult = pen.heavyActive ? 2.6 : giant ? 1.6 : 1;
      Physics.setPenScale(pen, giant ? 1.75 : 1, giant ? 1.35 : 1, massMult);
    } else if (App.isTitanMode() && App.state.activeIdx < App.getTitanBossIndex()) {
      const chosen = App.state.titanCharges > 0 ? App.state.titanSelectedPower : null;
      if (chosen) {
        App.state.titanCharges -= 1;
        App.state.titanSelectedPower = null;
        if (chosen === "heavy") {
          pen.heavyActive = true;
          Physics.setPenScale(pen, 1, 1, 3.0);
          App.particles.spawnCallout(pen.x, pen.y - 34, "HEAVY TITAN!", "#fde047");
        } else if (chosen === "long") {
          pen.giantTurns = 1;
          Physics.setPenScale(pen, 1.75, 1.35, 1.6);
          App.particles.spawnCallout(pen.x, pen.y - 34, "LONG SWEEP!", "#93c5fd");
        } else if (chosen === "boost") {
          pen.boostActive = true;
          pen.boostBlasted = false;
          App.particles.spawnCallout(pen.x, pen.y - 34, "HYPER BOOST!", "#fda4af");
        } else if (chosen === "breaker") {
          pen.breakerActive = true;
          App.particles.spawnCallout(pen.x, pen.y - 34, "ARMOR PIERCER!", "#fde047");
        } else if (chosen === "shield") {
          pen.shieldActive = true;
          App.particles.spawnCallout(pen.x, pen.y - 34, "STASIS SHIELD!", "#a7f3d0");
        }
      }
    }

    const wasFrozen = pen.frozenTurns > 0;
    Physics.applyFlick(pen, angle, power, spinLevel);
    if (App.isTrainingMode() && Training) {
      Training.onShotLaunched(pen, power, spinLevel, angle);
    }
    if (App.isHeistMode() && Heist) {
      Heist.onFlick(App.state.activeIdx, power);
    }
    if (wasFrozen) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
      App.particles.spawnCallout(pen.x, pen.y - 34, "FROSTED FLICK!", "#bae6fd");
    }
    Audio.playFlick(power);
    App.haptic(Math.round(12 + power * 24));

    App.state.stats.turns += 1;
    App.state.roundTurns += 1;
    App.state.lastFlickSpin = spinLevel;
    App.state.lastFlickOwner = App.state.activeIdx;
    App.state.turnPhase = "simulating";
    App.state.mouseDrag.active = false;
    App.activePointerId = null;
    App.setCancelAimVisible(false);
    App.state.kbd.active = false;
    App.state.kbd.charging = false;
    App.state.kbd.power = 0;

    if (pen.heavyActive && pen.boostActive) {
      App.particles.spawnCallout(pen.x, pen.y - 38, "HEAVY + BOOST!", "#fde047");
    } else if (Math.abs(spinLevel) >= 4) {
      App.particles.spawnCallout(pen.x, pen.y - 34, "SPIN FLICK!", "#fde68a");
    }

    App.updateHud();
  }

  function adjustSpin(delta) {
    if (!App.isHumanTurn()) return;
    const activePen = App.state.pens[App.state.activeIdx];
    if (activePen && activePen.frozenTurns > 0) return;

    const next = Math.max(-5, Math.min(5, App.state.spinLevel + delta));
    if (next !== App.state.spinLevel) {
      App.state.spinLevel = next;
      Audio.playSpinTick(next);
      App.haptic(8);
      App.updateHud();
    }
  }

  function cancelActiveAim() {
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.activePointerId = null;
    App.setCancelAimVisible(false);
    App.state.kbd.charging = false;
    App.state.kbd.power = 0;
    App.updateHud();
  }

  function updateMouseDrag(pt) {
    const pen = App.state.pens[App.state.activeIdx];
    App.state.mouseDrag.x = pt.x;
    App.state.mouseDrag.y = pt.y;
    const dx = pen.x - pt.x;
    const dy = pen.y - pt.y;
    const dist = Math.hypot(dx, dy);
    const deadzone = 16;
    const maxPull = 175;

    if (dist <= deadzone) {
      App.state.mouseDrag.power = 0;
    } else {
      App.state.mouseDrag.angle = Math.atan2(dy, dx);
      App.state.mouseDrag.power = Math.min(1, (dist - deadzone) / maxPull);
    }
    App.updateHud();
  }

  function finishPointerDrag(ev, cancelled) {
    if (!App.state.mouseDrag.active) return;
    if (App.activePointerId !== null && ev.pointerId !== App.activePointerId) return;

    const power = App.state.mouseDrag.power;
    const angle = App.state.mouseDrag.angle;
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.activePointerId = null;
    App.setCancelAimVisible(false);

    if (!cancelled && power >= 0.06) {
      App.executeFlick(angle, power, App.state.spinLevel);
    } else {
      App.updateHud();
    }
  }

  function bindInputEvents() {
    App.els.canvas.addEventListener("pointerdown", (ev) => {
      Audio.unlock();
      if (!App.isHumanTurn()) return;

      if (ev.pointerType === "mouse" && ev.button === 2) {
        App.cancelActiveAim();
        return;
      }

      if (ev.pointerType === "mouse" && ev.button !== 0) return;

      // Ignore secondary touches while already dragging with another finger
      if (App.activePointerId !== null && App.activePointerId !== ev.pointerId) return;

      const pt = App.canvasCoordsFromEvent(ev);
      const pen = App.state.pens[App.state.activeIdx];
      const dist = Math.hypot(pt.x - pen.x, pt.y - pen.y);
      const hitRadius = ev.pointerType === "touch" || ev.pointerType === "pen" ? 225 : 165;

      if (dist <= hitRadius) {
        ev.preventDefault();
        App.dismissFirstHint();
        App.activePointerId = ev.pointerId;
        if (App.els.canvas.setPointerCapture) {
          try { App.els.canvas.setPointerCapture(ev.pointerId); } catch (_) {}
        }
        App.state.kbd.active = false;
        App.state.kbd.charging = false;
        App.state.mouseDrag.active = true;
        App.state.mouseDrag.x = pt.x;
        App.state.mouseDrag.y = pt.y;
        App.setCancelAimVisible(ev.pointerType === "touch" || ev.pointerType === "pen");
        App.updateMouseDrag(pt);
      }
    });

    global.addEventListener("pointermove", (ev) => {
      if (!App.state.mouseDrag.active) return;
      if (App.activePointerId !== null && ev.pointerId !== App.activePointerId) return;
      if (ev.pointerType === "touch") ev.preventDefault();
      App.updateMouseDrag(App.canvasCoordsFromEvent(ev));
    }, { passive: false });

    global.addEventListener("pointerup", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      App.finishPointerDrag(ev, false);
    });

    global.addEventListener("pointercancel", (ev) => {
      App.finishPointerDrag(ev, true);
    });

    App.els.canvas.addEventListener("lostpointercapture", (ev) => {
      App.finishPointerDrag(ev, true);
    });

    App.els.canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

    App.els.canvas.addEventListener(
      "wheel",
      (ev) => {
        if (!App.isHumanTurn()) return;
        ev.preventDefault();
        App.adjustSpin(ev.deltaY < 0 ? -1 : 1);
      },
      { passive: false }
    );

    global.addEventListener("keydown", (ev) => {
      Audio.unlock();

      if (ev.code === "F11") {
        ev.preventDefault();
        App.toggleFullscreen();
        return;
      }

      if (ev.code === "Escape") {
        const tsO = document.getElementById("training-setup-overlay");
        if (tsO && !tsO.classList.contains("hidden")) {
          tsO.classList.add("hidden");
          return;
        }
        if (!App.els.howtoOverlay.classList.contains("hidden")) {
          App.els.howtoOverlay.classList.add("hidden");
          return;
        }
        if (App.state.kbd.charging) {
          App.state.kbd.charging = false;
          App.state.kbd.power = 0;
          App.updateHud();
          return;
        }
        if (App.state.screen === "playing" || App.state.screen === "paused") {
          App.togglePause();
        }
        return;
      }

      if (ev.code === "KeyR" && (App.state.screen === "playing" || App.state.screen === "paused" || App.state.screen === "gameover")) {
        ev.preventDefault();
        Audio.playUiClick();
        if (App.state.screen === "gameover" && App.isRooftopMode() && Rooftop && App.state.rooftopRetryAct) {
          const snap = Rooftop.getSnapshot();
          App.state.rooftopStartAct = snap ? Math.max(0, snap.actId - 1) : 0;
        }
        App.startNewMatch();
        return;
      }

      if (ev.code === "KeyM") {
        Audio.toggleSfx();
        App.syncAudioButtons();
        return;
      }

      if (ev.code === "KeyN") {
        Audio.toggleBgm();
        App.syncAudioButtons();
        return;
      }

      if (ev.code === "KeyG" && App.isTrainingMode() && Training) {
        const on = Training.toggleGuides();
        Audio.playUiClick();
        const hg = document.getElementById("btn-hud-guides");
        if (hg) {
          const dot = hg.querySelector(".state-dot");
          if (dot) dot.classList.toggle("on", on);
        }
        App.updateEventMeter();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.22, on ? "SPIN GUIDES ON" : "SPIN GUIDES OFF", on ? "#fde047" : "#cbd5e1");
        return;
      }

      App.state.kbd.keys[ev.code] = true;

      if (!App.isHumanTurn()) return;

      if (ev.code === "Digit1" || ev.code === "Numpad1") {
        if (App.isTitanMode()) App.selectTitanPower("heavy");
        else App.toggleHeavyMode();
      } else if (ev.code === "Digit2" || ev.code === "Numpad2") {
        if (App.isTitanMode()) App.selectTitanPower("long");
        else App.toggleBoostMode();
      } else if (ev.code === "Digit3" || ev.code === "Numpad3") {
        App.selectTitanPower("boost");
      } else if (ev.code === "Digit4" || ev.code === "Numpad4") {
        App.selectTitanPower("breaker");
      } else if (ev.code === "Digit5" || ev.code === "Numpad5") {
        App.selectTitanPower("shield");
      } else if (ev.code === "KeyQ") {
        App.adjustSpin(-1);
      } else if (ev.code === "KeyE") {
        App.adjustSpin(1);
      } else if (
        ev.code === "ArrowLeft" ||
        ev.code === "ArrowRight" ||
        ev.code === "ArrowUp" ||
        ev.code === "ArrowDown" ||
        ev.code === "KeyA" ||
        ev.code === "KeyD"
      ) {
        ev.preventDefault();
        App.dismissFirstHint();
        App.state.kbd.active = true;
      } else if (ev.code === "Space" && !ev.repeat) {
        ev.preventDefault();
        App.dismissFirstHint();
        App.state.kbd.active = true;
        App.state.kbd.charging = true;
        App.state.kbd.power = 0.08;
        App.state.kbd.chargeDir = 1;
        App.updateHud();
      }
    });

    global.addEventListener("keyup", (ev) => {
      App.state.kbd.keys[ev.code] = false;

      if (ev.code === "Space" && App.state.kbd.charging && App.isHumanTurn()) {
        ev.preventDefault();
        const power = Math.max(0.08, App.state.kbd.power);
        const angle = App.state.kbd.angle;
        App.executeFlick(angle, power, App.state.spinLevel);
      }
    });
  }

  App.isHumanTurn = isHumanTurn;
  App.getCurrentPower = getCurrentPower;
  App.toggleHeavyMode = toggleHeavyMode;
  App.toggleBoostMode = toggleBoostMode;
  App.selectTitanPower = selectTitanPower;
  App.getActiveTurnSeconds = getActiveTurnSeconds;
  App.isTurnTimed = isTurnTimed;
  App.expireTurn = expireTurn;
  App.executeFlick = executeFlick;
  App.adjustSpin = adjustSpin;
  App.cancelActiveAim = cancelActiveAim;
  App.updateMouseDrag = updateMouseDrag;
  App.finishPointerDrag = finishPointerDrag;
  App.bindInputEvents = bindInputEvents;
})(window);
