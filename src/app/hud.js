/**
 * src/app/hud.js
 * HUD sync, audio toggle buttons, power/titan button sync, score pips, heist/rooftop/event meters, and first-hint helpers.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, Audio, Heist, Rooftop, PaintTank, Pirates, JJK, Training } = PenFight;

  // ---------------- HUD & AUDIO UI SYNC ----------------

  function syncAudioButtons() {
    const sfxOff = Audio.isSfxMuted();
    const bgmOff = Audio.isBgmMuted();

    App.els.btnMenuSfx.textContent = sfxOff ? "🔇" : "🔊";
    App.els.btnMenuSfx.classList.toggle("is-off", sfxOff);
    App.els.btnMenuSfx.title = sfxOff ? "SFX: OFF (click to unmute)" : "SFX: ON (click to mute)";

    App.els.btnMenuBgm.textContent = bgmOff ? "🔕" : "🎵";
    App.els.btnMenuBgm.classList.toggle("is-off", bgmOff);
    App.els.btnMenuBgm.title = bgmOff ? "Music: OFF (click to unmute)" : "Music: ON (click to mute)";

    App.els.btnPauseSfx.textContent = "SFX: " + (sfxOff ? "OFF" : "ON");
    App.els.btnPauseBgm.textContent = "Music: " + (bgmOff ? "OFF" : "ON");

    App.els.btnHudSfx.querySelector(".state-dot").classList.toggle("on", !sfxOff);
    App.els.btnHudBgm.querySelector(".state-dot").classList.toggle("on", !bgmOff);
  }

  function syncPowerModeButtons() {
    App.els.btnPwrHeavy.classList.toggle("active-heavy", App.state.powerMode.heavy);
    App.els.btnPwrBoost.classList.toggle("active-boost", App.state.powerMode.boost);
  }

  function syncTitanPowerButtons() {
    App.els.titanChargesLabelEl.textContent = App.state.titanCharges + " LEFT";
    const btns = App.els.titanPowersHudEl.querySelectorAll(".titan-pwr");
    btns.forEach((btn) => {
      const pKey = btn.getAttribute("data-tpower");
      btn.classList.toggle("active-titan", App.state.titanSelectedPower === pKey);
      btn.disabled = App.state.titanCharges <= 0;
    });
  }

  function buildScorePips() {
    App.els.p1PipsEl.innerHTML = "";
    App.els.p2PipsEl.innerHTML = "";

    if (App.isHellMode()) {
      const playerAlive = App.state.pens[0] && !App.state.pens[0].fellOff;
      const p1Pip = document.createElement("div");
      p1Pip.className = "pip" + (playerAlive ? " filled p1" : "");
      App.els.p1PipsEl.appendChild(p1Pip);

      for (let i = 1; i < App.state.pens.length; i++) {
        const pip = document.createElement("div");
        pip.className = "pip" + (!App.state.pens[i].fellOff ? " filled p2" : "");
        App.els.p2PipsEl.appendChild(pip);
      }
      return;
    }

    if (App.isTitanMode()) {
      const humans = App.getTitanBossIndex();
      for (let i = 0; i < humans; i++) {
        const alive = App.state.pens[i] && !App.state.pens[i].fellOff;
        const pip = document.createElement("div");
        pip.className = "pip" + (alive ? " filled p1" : "");
        App.els.p1PipsEl.appendChild(pip);
      }
      for (let i = 0; i < 3; i++) {
        const pip = document.createElement("div");
        pip.className = "pip" + (i < App.state.bossArmor ? " filled p2" : "");
        App.els.p2PipsEl.appendChild(pip);
      }
      return;
    }

    if (App.isRooftopMode() && Rooftop) {
      const snap = Rooftop.getSnapshot();
      if (snap && snap.maxBossArmor > 0) {
        const pip1 = document.createElement("div");
        pip1.className = "pip" + (App.state.pens[0] && !App.state.pens[0].fellOff ? " filled p1" : "");
        App.els.p1PipsEl.appendChild(pip1);
        for (let i = 0; i < snap.maxBossArmor; i++) {
          const pip = document.createElement("div");
          pip.className = "pip" + (i < snap.bossArmor ? " filled p2" : "");
          App.els.p2PipsEl.appendChild(pip);
        }
        return;
      }
    }

    const rounds = App.getActiveRoundsToWin();
    if (rounds <= 0) return;
    for (let i = 0; i < rounds; i++) {
      const s0 = App.state.scores[0] || 0;
      const pip1 = document.createElement("div");
      if (s0 >= i + 1) pip1.className = "pip filled p1";
      else if (s0 >= i + 0.5) pip1.className = "pip half p1";
      else pip1.className = "pip";
      App.els.p1PipsEl.appendChild(pip1);

      const s1 = App.state.scores[1] || 0;
      const pip2 = document.createElement("div");
      if (s1 >= i + 1) pip2.className = "pip filled p2";
      else if (s1 >= i + 0.5) pip2.className = "pip half p2";
      else pip2.className = "pip";
      App.els.p2PipsEl.appendChild(pip2);
    }
  }

  function updateHeistHud() {
    if (!App.els.heistHudEl) return;
    if (!App.isHeistMode() || !Heist || App.state.screen !== "playing") {
      App.els.heistHudEl.classList.add("hidden");
      if (App.els.heistGadgetsHudEl) App.els.heistGadgetsHudEl.classList.add("hidden");
      return;
    }
    const h = Heist.getSnapshot();
    App.els.heistHudEl.classList.remove("hidden");
    if (App.els.heistActPillEl) App.els.heistActPillEl.textContent = "ACT " + (h.act === 1 ? "I" : h.act === 2 ? "II" : "III");
    App.els.heistTeacherPillEl.className = "heist-pill " + h.teacherState;
    App.els.heistTeacherPillEl.textContent =
      h.teacherState === "patrol" ? "PATROL!" :
      h.teacherState === "watching" ? "WATCHING" :
      h.teacherState === "warning" ? "WARNING" :
      h.teacherState === "fakeout" ? "TWITCH!" : "WRITING";
    if (App.els.heistStarsPillEl) {
      App.els.heistStarsPillEl.textContent = "★".repeat(h.stars) + "☆".repeat(Math.max(0, 5 - h.stars));
    }
    const noisePct = Math.round((h.noise / h.noiseMax) * 100);
    App.els.heistNoiseFillEl.style.width = noisePct + "%";
    App.els.heistNoiseValEl.textContent = String(Math.round(h.noise));
    if (App.els.heistCashPillEl) App.els.heistCashPillEl.textContent = "₹" + h.cashEarned;
    if (App.els.heistBellPillEl) {
      const showBell = h.act === 3;
      App.els.heistBellPillEl.classList.toggle("hidden", !showBell);
      if (showBell) App.els.heistBellPillEl.textContent = Math.ceil(h.escapeBellLeft) + "s";
    }
    const dots = (n) => "●".repeat(n) + "○".repeat(Math.max(0, h.maxStrikes - n));
    App.els.heistP1StrikesEl.textContent = dots(h.strikes[0]);
    App.els.heistP2StrikesEl.textContent = dots(h.strikes[1]);

    if (App.els.heistGadgetsHudEl) {
      const showG = App.isHumanTurn();
      App.els.heistGadgetsHudEl.classList.toggle("hidden", !showG);
      if (showG) {
        const slot = App.state.activeIdx === 1 ? 1 : 0;
        const g = h.gadgets[slot] || h.gadgets[0];
        if (App.els.heistCrewLabelEl) App.els.heistCrewLabelEl.textContent = h.crew.short.toUpperCase();
        const setBtn = (id, key, label, count) => {
          const b = document.getElementById(id);
          if (!b) return;
          b.disabled = count <= 0;
          b.innerHTML = '<span class="pwr-key">' + key + '</span> ' + label + ' (' + count + ')';
        };
        setBtn("btn-h-smoke", "1", "SMOKE", g.smoke);
        setBtn("btn-h-plane", "2", "PLANE", g.plane);
        setBtn("btn-h-hook", "3", "YOINK", g.hook);
        setBtn("btn-h-cough", "4", "FRAME", g.cough);
        setBtn("btn-h-samosa", "5", "BRIBE", g.samosa);
      }
    }
  }

  function updateRooftopHud() {
    if (!App.els.rooftopHudEl) return;
    if (!App.isRooftopMode() || !Rooftop || App.state.screen !== "playing") {
      App.els.rooftopHudEl.classList.add("hidden");
      return;
    }
    const r = Rooftop.getSnapshot();
    if (!r) {
      App.els.rooftopHudEl.classList.add("hidden");
      return;
    }
    App.els.rooftopHudEl.classList.remove("hidden");
    App.els.rooftopActPillEl.textContent = r.adventureMode ? r.actShort : "DUEL";
    App.els.rooftopClockPillEl.textContent = r.clock;
    App.els.rooftopClockPillEl.classList.toggle("midnight", !!r.midnightTriggered);
    const deg = Math.round((r.wind.angle * 180) / Math.PI);
    App.els.rooftopWindArrowEl.style.transform = "rotate(" + deg + "deg)";
    App.els.rooftopWindTextEl.textContent = r.wind.levelLabel + " " + r.wind.dirLabel;
    App.els.rooftopChimneyPillEl.className = "rooftop-pill chimney " + r.chimneyMode;
    App.els.rooftopChimneyPillEl.textContent =
      r.chimneyMode === "furnace"
        ? "FURNACE KO!"
        : r.chimneyMode === "warning"
        ? "HEAT " + r.chimneyWarps + "/" + r.maxChimneyWarps
        : "WARP " + r.chimneyWarps + "/" + r.maxChimneyWarps;
  }

  function updateJjkHud() {
    if (!App.els.jjkHudEl) return;
    if (!App.isJjkMode() || !JJK || App.state.screen !== "playing") {
      App.els.jjkHudEl.classList.add("hidden");
      if (App.els.jjkPowersHudEl) App.els.jjkPowersHudEl.classList.add("hidden");
      return;
    }
    const snap = JJK.getSnapshot();
    if (!snap) return;
    App.els.jjkHudEl.classList.remove("hidden");
    const activeSlot = App.isHumanTurn() ? App.state.activeIdx : 0;
    const f = snap.fighters[activeSlot] || snap.fighters[0];
    const opp = snap.fighters[1 - (f.slot || 0)] || snap.fighters[1];
    App.els.jjkGradePillEl.textContent = snap.curseGradeLabel.split("•")[0].trim();
    const cePct = Math.round(f.ce);
    App.els.jjkP1CeLblEl.textContent = f.tech.zeroCe ? "STM" : "CE";
    App.els.jjkP1CeFillEl.style.width = cePct + "%";
    App.els.jjkP1CeValEl.textContent = cePct + "%";
    App.els.jjkFingerPillEl.textContent = "🩸 " + f.fingers + (snap.intensity.fingerGoal ? "/" + snap.intensity.fingerGoal : "");
    App.els.jjkP2CePillEl.textContent = "FOE " + Math.round(opp.ce) + "%";

    const showPowers = App.isHumanTurn();
    if (App.els.jjkPowersHudEl) {
      App.els.jjkPowersHudEl.classList.toggle("hidden", !showPowers);
      if (showPowers) {
        const readyDom = JJK.canExpandDomain(f.slot);
        App.els.jjkTechLabelEl.textContent = f.tech.short.toUpperCase();
        App.els.btnJjkDomain.disabled = !readyDom;
        App.els.btnJjkDomain.classList.toggle("domain-ready", readyDom);
        App.els.btnJjkSkill.disabled = !JJK.canUseSkill(f.slot);
        App.els.btnJjkSkill.innerHTML = '<span class="pwr-key">2</span> ' + f.tech.skillName.toUpperCase();
        App.els.btnJjkSimple.disabled = !JJK.canUseSimpleDomain(f.slot);
        App.els.btnJjkRct.disabled = !JJK.canUseRct(f.slot);
        App.els.btnJjkVow.disabled = !JJK.canUseVow(f.slot);
      }
    }
  }

  function updateEventMeter() {
    if (App.isJjkMode()) {
      App.els.eventMeterEl.classList.add("hidden");
      if (App.els.heistHudEl) App.els.heistHudEl.classList.add("hidden");
      if (App.els.rooftopHudEl) App.els.rooftopHudEl.classList.add("hidden");
      updateJjkHud();
      return;
    }
    if (App.els.jjkHudEl) App.els.jjkHudEl.classList.add("hidden");
    if (App.els.jjkPowersHudEl) App.els.jjkPowersHudEl.classList.add("hidden");
    if (App.isRooftopMode()) {
      App.els.eventMeterEl.classList.add("hidden");
      if (App.els.heistHudEl) App.els.heistHudEl.classList.add("hidden");
      App.updateRooftopHud();
      return;
    }
    if (App.els.rooftopHudEl) App.els.rooftopHudEl.classList.add("hidden");
    if (App.isHeistMode()) {
      App.els.eventMeterEl.classList.add("hidden");
      App.updateHeistHud();
      return;
    }
    if (App.els.heistHudEl) App.els.heistHudEl.classList.add("hidden");
    if (App.els.heistGadgetsHudEl) App.els.heistGadgetsHudEl.classList.add("hidden");
    if (App.isFootballMode()) {
      App.els.eventMeterEl.classList.remove("hidden");
      App.els.eventMeterEl.classList.add("theme-football");
      App.els.eventMeterEl.textContent = "BALL RESET IN " + (Physics.FOOTBALL.idleTurnLimit - App.state.ballIdleTurns);
      return;
    }
    App.els.eventMeterEl.classList.remove("theme-football");
    if (App.isClassicMode()) {
      const showRoster = App.isEndlessClassic() || App.isClassicBrawl() || App.state.pens.length > 2;
      if (!showRoster) {
        App.els.eventMeterEl.classList.add("hidden");
        return;
      }
      App.els.eventMeterEl.classList.remove("hidden");
      const parts = [];
      for (let i = 0; i < App.state.scores.length; i++) {
        parts.push(App.fighterLabel(i) + " " + (App.state.scores[i] || 0));
      }
      const onDesk = App.state.pens.filter((p) => !p.fellOff).length;
      App.els.eventMeterEl.textContent =
        parts.join("  •  ") + (App.state.pens.length > 2 ? "   •  " + onDesk + " ON DESK" : "");
      return;
    }
    if (App.isArenaMode()) {
      const tier = App.getArenaTier();
      App.els.eventMeterEl.classList.remove("hidden");
      App.els.eventMeterEl.textContent =
        tier.name.toUpperCase() + "  •  " + App.arenaProfile.trophies + " 🏆  •  +" + tier.winPts + " / -" + tier.lossPts;
      return;
    }
    if (App.isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      const actTag = pt && pt.adventureMode ? pt.shortTitle + "  •  " : "";
      const rimTag = App.state.openingProtected
        ? "LID LOCKED (" + Math.max(0, 2 - (pt ? pt.flickCount : 0)) + " LEFT)"
        : "TIDE " + (pt ? pt.tidePct : 54) + "%";
      const mixTag = "MIX " + (pt ? pt.roundMixCharge : 0) + "/3";
      const bossTag = pt && pt.maxBossArmor > 0 ? "  •  ARMOR " + pt.bossArmor + "/" + pt.maxBossArmor : "";
      App.els.eventMeterEl.textContent = actTag + rimTag + "  •  " + mixTag + bossTag;
      return;
    }
    if (App.isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      if (tr) {
        const tm = tr.telemetry;
        const oppTag = tr.options && tr.options.cpuEnabled ? " • VS " + tr.cpuLevelLabel.toUpperCase() : "";
        const gTag = tr.options && tr.options.showSpinGuides ? " • GUIDES ON (G)" : " • GUIDES OFF (G)";
        App.els.eventMeterEl.textContent =
          tr.icon + " " + tr.label.toUpperCase() + oppTag +
          "  •  HITS: " + tr.hits + "/" + tr.attempts +
          "  •  PWR " + tm.powerPct + "%" +
          "  •  SPIN " + (tm.spin > 0 ? "+" : "") + tm.spin +
          "  •  CURVE " + tm.curvePx + "px" + gTag;
      }
      return;
    }
    if (App.isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      App.els.eventMeterEl.textContent =
        (pr ? pr.weatherLabel : "CARIBBEAN BREEZE") +
        "  •  " + (App.state.openingProtected ? "SAFE OPENING" : "HULL EDGE LIVE!") +
        (pr && pr.cannonTelegraph ? "  •  CANNON INCOMING!" : "");
      return;
    }
    if (App.isBlackHoleMode()) {
      App.els.eventMeterEl.classList.remove("hidden");
      if (App.state.whiteHoleTurns > 0) {
        App.els.eventMeterEl.textContent = "WHITE HOLE ACTIVE! GRAVITY REVERSED";
      } else {
        const nextCollapse = 3 - (App.state.roundTurns % 3);
        App.els.eventMeterEl.textContent =
          "COLLAPSE PHASE " + App.state.collapsePhase + "/3 • SURGE IN " + nextCollapse;
      }
      return;
    }
    if (App.isLavaMode() && App.state.lavaDesk) {
      App.els.eventMeterEl.classList.remove("hidden");
      const areaPct = Math.round(
        ((App.state.lavaDesk.width * App.state.lavaDesk.height) / (Physics.DESK.width * Physics.DESK.height)) * 100
      );
      if (App.state.lavaDelayTurns > 0) {
        App.els.eventMeterEl.textContent = "ARENA " + areaPct + "% • COOLED (" + App.state.lavaDelayTurns + " TURNS)";
      } else {
        App.els.eventMeterEl.textContent =
          "ARENA " + areaPct + "% • " + (App.state.openingProtected ? "SAFE OPENING" : "MELTING!");
      }
      return;
    }
    if (App.isTitanMode()) {
      App.els.eventMeterEl.classList.remove("hidden");
      const plates = "🛡️ ".repeat(Math.max(0, App.state.bossArmor)).trim() || "SHATTERED!";
      const quakeWarn = App.state.bossQuakeArmed ? " • ⚠ QUAKE READY" : "";
      App.els.eventMeterEl.textContent = "TITAN ARMOR: " + plates + quakeWarn;
      return;
    }
    App.els.eventMeterEl.classList.add("hidden");
  }

  function updateHud() {
    const hell = App.isHellMode();
    const titan = App.isTitanMode();
    const diff = App.getActiveDifficulty();
    const rMeta = PenFight.CPU && PenFight.CPU.getRankMeta ? PenFight.CPU.getRankMeta(diff) : { id: diff, title: diff };
    const rankBadge = " [" + rMeta.id + "]";

    if (App.isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      App.els.p1NameEl.textContent = "You (Lab)";
      App.els.p2NameEl.textContent =
        tr && tr.options && tr.options.cpuEnabled
          ? "CPU (" + tr.cpuLevelLabel + ")"
          : tr && tr.options && tr.options.dummyCount > 0
          ? tr.options.dummyCount + (tr.options.dummyCount === 1 ? " Dummy" : " Dummies")
          : "Open Board";
    } else if (App.isFootballMode()) {
      App.els.p1NameEl.textContent = "Blue Team";
      App.els.p2NameEl.textContent = "Red Team";
    } else if (App.isJjkMode() && JJK) {
      const js = JJK.getSnapshot();
      App.els.p1NameEl.textContent = js ? js.p1Tech.sorcerer + " (" + js.fighters[0].pen.short + ")" : "Sorcerer 1";
      App.els.p2NameEl.textContent = js ? js.p2Tech.sorcerer + " (" + js.fighters[1].pen.short + ")" : "Sorcerer 2";
    } else if (App.isHeistMode() && Heist) {
      App.els.p1NameEl.textContent = "You (Back Bench)";
      App.els.p2NameEl.textContent = Heist.getStage().name;
    } else if (App.isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      App.els.p1NameEl.textContent = App.getActiveMode() === "p2" ? "Player 1" : "You (Rooftop)";
      App.els.p2NameEl.textContent =
        App.getActiveMode() === "p2"
          ? "Player 2"
          : (r ? r.rivalName : "Snowman Brawler") + (r && r.maxBossArmor > 0 ? " (" + r.bossArmor + "/" + r.maxBossArmor + ")" : "");
    } else if (hell) {
      App.els.p1NameEl.textContent = "You (Challenger)";
      App.els.p2NameEl.textContent = "5 CPUs" + rankBadge + " • " + App.getAliveCpus().length + "/5";
    } else if (titan) {
      const squadCount = App.getTitanBossIndex();
      App.els.p1NameEl.textContent =
        squadCount === 3 ? "3P Co-Op Squad" : squadCount === 2 ? "P1 + P2 Co-Op" : "Challenger";
      App.els.p2NameEl.textContent = "THE TITAN" + rankBadge + " (" + App.state.bossArmor + "/3)";
    } else if (App.isArenaMode()) {
      const tier = App.getArenaTier();
      App.els.p1NameEl.textContent = "You";
      App.els.p2NameEl.textContent = tier.cpuName + rankBadge;
    } else if (App.isClassicMode()) {
      App.els.p1NameEl.textContent = App.fighterLabel(0) + (App.isEndlessClassic() ? " · " + (App.state.scores[0] || 0) : "");
      if (App.state.pens.some((p) => p.isTarget)) {
        App.els.p2NameEl.textContent = "Practice Target";
      } else if (App.state.pens.length > 2) {
        const alive = App.state.pens.filter((p) => !p.fellOff).length;
        App.els.p2NameEl.textContent = "Table  " + alive + "/" + App.state.pens.length;
      } else {
        App.els.p2NameEl.textContent =
          App.fighterLabel(1) + (App.isEndlessClassic() ? " · " + (App.state.scores[1] || 0) : "");
      }
    } else {
      App.els.p1NameEl.textContent = "Player 1";
      App.els.p2NameEl.textContent =
        App.getActiveMode() === "cpu" ? "CPU" + rankBadge + " " + rMeta.title : "Player 2";
    }

    App.buildScorePips();
    App.updateEventMeter();

    const shieldSuffix = App.state.openingProtected ? " • SAFE OPENING (NO OUT)" : "";
    if (App.isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      App.els.roundLabelEl.textContent =
        "TRAINING GROUND • " + (tr ? tr.label.toUpperCase() : "SANDBOX");
    } else if (App.isFootballMode()) {
      App.els.roundLabelEl.textContent = "PEN FOOTBALL • FIRST TO " + App.getActiveRoundsToWin() + " GOALS";
    } else if (App.isHeistMode() && Heist) {
      App.els.roundLabelEl.textContent = "LAST BENCH HEIST • STAGE " + Heist.getStage().id + shieldSuffix;
    } else if (App.isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      App.els.roundLabelEl.textContent = r && r.adventureMode
        ? r.actTitle.toUpperCase() + shieldSuffix
        : "SANTA'S ROOFTOP • ROUND " + App.state.roundNum + " • FIRST TO " + App.getActiveRoundsToWin() + shieldSuffix;
    } else if (hell) {
      App.els.roundLabelEl.textContent = "HELL MODE (1 VS 5) • SURVIVAL" + shieldSuffix;
    } else if (titan) {
      App.els.roundLabelEl.textContent = "TITAN BOSS BATTLE • RANK " + rMeta.id + shieldSuffix;
    } else if (App.isEndlessClassic()) {
      App.els.roundLabelEl.textContent =
        (App.isClassicBrawl() ? "ENDLESS • LAST PEN STANDING" : "ENDLESS PRACTICE") + shieldSuffix;
    } else if (App.isClassicMode() && App.state.pens.length > 2) {
      App.els.roundLabelEl.textContent =
        "ROUND " + App.state.roundNum + " • FIRST TO " + App.getActiveRoundsToWin() + " • LAST PEN" + shieldSuffix;
    } else if (App.isArenaMode()) {
      App.els.roundLabelEl.textContent =
        "ARENA • ROUND " + App.state.roundNum + " • FIRST TO 3" + shieldSuffix;
    } else {
      App.els.roundLabelEl.textContent =
        "ROUND " + App.state.roundNum + " • FIRST TO " + App.getActiveRoundsToWin() + shieldSuffix;
    }

    if (App.state.turnPhase === "grand_celebration") {
      App.els.turnBannerEl.className = "turn-banner p1-turn";
      App.els.turnBannerEl.textContent = App.isRooftopMode()
        ? "CHRISTMAS SAVED!"
        : titan
        ? "TITAN DEFEATED!"
        : "HELL CONQUERED! 5/5!";
    } else if (App.state.turnPhase === "round_end" && App.state.roundOutcome) {
      App.els.turnBannerEl.className = "turn-banner neutral";
      if (App.state.roundOutcome.replay) {
        App.els.turnBannerEl.textContent = "DOUBLE RING-OUT • REPLAY!";
      } else if (App.isHeistMode() && Heist) {
        const h = Heist.getSnapshot();
        if (App.state.roundOutcome.winnerIdx === 0) {
          App.els.turnBannerEl.className = "turn-banner p1-turn";
          App.els.turnBannerEl.textContent = h.outcomeReason === "cpu_strikes" ? "RIVAL CAUGHT 3×!" : "STAGE CLEARED!";
        } else {
          App.els.turnBannerEl.className = "turn-banner p2-turn";
          App.els.turnBannerEl.textContent = h.outcomeReason === "player_strikes" ? "3 STRIKES • CAUGHT!" : "BENCH RIVAL WINS!";
        }
      } else if (App.isFootballMode()) {
        App.els.turnBannerEl.className = App.state.roundOutcome.winnerIdx === 0 ? "turn-banner p1-turn" : "turn-banner p2-turn";
        App.els.turnBannerEl.textContent = App.state.roundOutcome.winnerIdx === 0 ? "BLUE SCORES!" : "RED SCORES!";
      } else if (App.state.roundOutcome.winnerIdx === 0) {
        App.els.turnBannerEl.className = "turn-banner p1-turn";
        App.els.turnBannerEl.textContent = App.scoreCall(0);
      } else {
        App.els.turnBannerEl.className = "turn-banner p2-turn";
        App.els.turnBannerEl.textContent = hell
          ? "SWARM WINS!"
          : titan
          ? "TITAN CRUSHED YOU!"
          : App.scoreCall(App.state.roundOutcome.winnerIdx);
      }
    } else if (App.state.turnPhase === "simulating") {
      App.els.turnBannerEl.className = "turn-banner neutral";
      App.els.turnBannerEl.textContent = "IN MOTION...";
    } else {
      const isHuman = App.isHumanTurn();
      App.els.turnBannerEl.className = "turn-banner " + (isHuman ? "p1-turn" : "p2-turn");
      if (App.isFootballMode()) {
        const pen = App.state.pens[App.state.activeIdx];
        const teamName = pen.team === 0 ? "BLUE" : "RED";
        App.els.turnBannerEl.className = pen.team === 0 ? "turn-banner p1-turn" : "turn-banner p2-turn";
        const teamNum = pen.team === 0
          ? App.state.pens.filter((p) => p.team === 0).indexOf(pen) + 1
          : App.state.pens.filter((p) => p.team === 1).indexOf(pen) + 1;
        App.els.turnBannerEl.textContent = pen.isCpu
          ? teamName + " " + teamNum + " THINKING..."
          : teamName + " " + teamNum + "'S TURN";
      } else if (titan && App.state.activeIdx === App.getTitanBossIndex()) {
        App.els.turnBannerEl.textContent = App.state.bossQuakeArmed
          ? "⚠ TITAN CHARGING QUAKE!"
          : "TITAN BOSS TURN!";
      } else if (titan && App.getTitanBossIndex() > 1) {
        App.els.turnBannerEl.textContent = "PLAYER " + (App.state.activeIdx + 1) + "'S TURN";
      } else if (hell && App.state.activeIdx === 0) {
        App.els.turnBannerEl.textContent = "YOUR FLICK";
      } else if (hell) {
        App.els.turnBannerEl.textContent = "CPU #" + App.state.activeIdx + " WAVE!";
      } else if (titan && App.state.activeIdx === 0 && App.getTitanBossIndex() === 1) {
        App.els.turnBannerEl.textContent = "YOUR FLICK";
      } else {
        const label = App.fighterLabel(App.state.activeIdx);
        const cpuTurn =
          (App.state.pens[App.state.activeIdx] && App.state.pens[App.state.activeIdx].isCpu) ||
          (!App.isClassicMode() && App.getActiveMode() === "cpu" && App.state.activeIdx > 0);
        App.els.turnBannerEl.textContent = cpuTurn
          ? label.toUpperCase() + " THINKING..."
          : label === "You"
          ? "YOUR TURN"
          : label.toUpperCase() + "'S TURN";
      }
      const activePen = App.state.pens[App.state.activeIdx];
      if (activePen && activePen.frozenTurns > 0) {
        App.els.turnBannerEl.textContent += " (FROZEN!)";
      }
    }

    const humanTurn = App.isHumanTurn();
    App.els.aimHudEl.classList.toggle("hidden", App.state.screen !== "playing" || !humanTurn);
    App.els.powerModeHudEl.classList.toggle(
      "hidden",
      !hell || App.state.screen !== "playing" || !humanTurn
    );
    App.els.titanPowersHudEl.classList.toggle(
      "hidden",
      !titan || App.state.screen !== "playing" || !humanTurn
    );
    App.syncPowerModeButtons();
    App.syncTitanPowerButtons();

    const activePenForHud = App.state.pens[App.state.activeIdx];
    const isFrozen = activePenForHud && activePenForHud.frozenTurns > 0;
    App.els.spinValueEl.textContent = isFrozen
      ? "LOCKED"
      : App.state.spinLevel > 0
      ? "+" + App.state.spinLevel
      : String(App.state.spinLevel);

    const pct = Math.round(App.getCurrentPower() * 100);
    App.els.powerFillEl.style.width = pct + "%";
    App.els.powerValueEl.textContent = pct + "%";
  }

  function showFirstHintIfNeeded() {
    if (App.state.hintShown) return;
    App.state.hintShown = true;
    App.state.hintTimer = 2.6;
    App.els.firstHintEl.classList.remove("hidden");
  }

  function dismissFirstHint() {
    App.state.hintTimer = 0;
    App.els.firstHintEl.classList.add("hidden");
  }

  App.syncAudioButtons = syncAudioButtons;
  App.syncPowerModeButtons = syncPowerModeButtons;
  App.syncTitanPowerButtons = syncTitanPowerButtons;
  App.buildScorePips = buildScorePips;
  App.updateHeistHud = updateHeistHud;
  App.updateRooftopHud = updateRooftopHud;
  App.updateJjkHud = updateJjkHud;
  App.updateEventMeter = updateEventMeter;
  App.updateHud = updateHud;
  App.showFirstHintIfNeeded = showFirstHintIfNeeded;
  App.dismissFirstHint = dismissFirstHint;
})(window);
