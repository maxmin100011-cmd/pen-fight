/**
 * src/app/menu.js
 * Menu tab switching, Classic/Arena/Events/Training UI wiring, modals, Game Guide, and button event bindings.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Audio, Rooftop, PaintTank, Heist, JJK, Training } = PenFight;

  // ---------------- MENU & BUTTON WIRING ----------------

  function bindGroup(containerId, selector, attr, onSelect) {
    const container = document.getElementById(containerId);
    const buttons = container.querySelectorAll(selector);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onSelect(btn.getAttribute(attr));
      });
    });
  }

  function syncEventOptionsBar() {
    const ev = App.settings.eventId;
    const isHell = ev === "hell";
    const isTitan = ev === "titan";
    const isFootball = ev === "football";
    const isHeist = ev === "heist";
    const isRooftop = ev === "rooftop";
    const isJjk = ev === "jjk";
    const meta = App.cfg.EVENT_SPOTLIGHTS[ev] || App.cfg.EVENT_SPOTLIGHTS.frozen;

    App.els.evSpotlightEl.className = "event-spotlight theme-" + ev;
    App.els.evSpotEmblemEl.textContent = meta.emblem;
    App.els.evSpotTitleEl.textContent = meta.title;
    App.els.evSpotSubEl.textContent = meta.sub;
    App.els.evSpotBadgeEl.className = "event-badge " + meta.badgeClass;
    App.els.evSpotBadgeEl.textContent = meta.badge;
    App.els.btnStartEvent.textContent = meta.cta;

    App.els.evSpotHighlightsEl.innerHTML = "";
    for (let i = 0; i < meta.highlights.length; i++) {
      const span = document.createElement("span");
      span.className = "hl-chip";
      span.textContent = meta.highlights[i];
      App.els.evSpotHighlightsEl.appendChild(span);
    }

    App.els.evModeWrap.classList.toggle("hidden", isHell || isFootball || isHeist);
    App.els.evRoundsWrap.classList.toggle("hidden", isHell || isTitan || isHeist || (isRooftop && App.settings.eventMode === "cpu"));
    App.els.evDiffWrap.classList.toggle("hidden", isHeist || (isRooftop && App.settings.eventMode === "cpu"));
    App.els.evFormatWrap.classList.toggle("hidden", !isFootball);
    App.els.evSlotsWrap.classList.toggle("hidden", !isFootball);
    const detailPane = App.els.evSpotlightEl ? App.els.evSpotlightEl.closest(".event-detail-pane") : null;
    if (detailPane) detailPane.classList.toggle("is-jjk", isJjk);
    if (App.els.evHeistWrap) App.els.evHeistWrap.classList.toggle("hidden", !isHeist);
    if (isHeist && App.renderHeistSelectors) App.renderHeistSelectors();
    if (App.els.evJjkWrap) App.els.evJjkWrap.classList.toggle("hidden", !isJjk);
    if (isJjk) App.renderJjkSelectors();
    App.els.btnEvModeP3.classList.toggle("hidden", !isTitan && !isRooftop);

    const modeBtns = App.els.evModeSelector.querySelectorAll(".seg-btn");
    if (!isTitan && !isRooftop && App.settings.eventMode === "p3") {
      App.settings.eventMode = "cpu";
      modeBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-mode") === "cpu"));
    }

    if (isTitan) {
      App.els.evModeLabel.textContent = "Squad";
      modeBtns[0].textContent = "Solo";
      modeBtns[1].textContent = "2P Co-Op";
      modeBtns[2].textContent = "3P Co-Op";
      App.els.evDiffWrap.style.opacity = "1";
      App.els.evDiffWrap.style.pointerEvents = "auto";
    } else if (isRooftop) {
      App.els.evModeLabel.textContent = "Format";
      modeBtns[0].textContent = "Adventure (3 Acts)";
      modeBtns[1].textContent = "2P Duel";
      modeBtns[2].textContent = "Quick CPU";
      const showDiff = App.settings.eventMode === "p3";
      App.els.evDiffWrap.style.opacity = showDiff ? "1" : "0.4";
      App.els.evDiffWrap.style.pointerEvents = showDiff ? "auto" : "none";
      App.els.btnStartEvent.textContent = App.settings.eventMode === "cpu" ? "START 3-ACT ADVENTURE" : "START ROOFTOP DUEL";
    } else {
      App.els.evModeLabel.textContent = "Mode";
      modeBtns[0].textContent = "VS CPU";
      modeBtns[1].textContent = "2 Players";
      const showDiff = isHell || App.settings.eventMode === "cpu";
      App.els.evDiffWrap.style.opacity = showDiff ? "1" : "0.4";
      App.els.evDiffWrap.style.pointerEvents = showDiff ? "auto" : "none";
    }

    if (isFootball) {
      const format = App.settings.footballFormat;
      const slotBtns = Array.from(App.els.evSlotsSelector.querySelectorAll("[data-slot]"));
      slotBtns.forEach((btn) => {
        const slot = Number(btn.getAttribute("data-slot"));
        const role = App.settings.footballSlots[slot] === "friend" ? "friend" : "cpu";
        const used =
          slot === 0 || slot === 1 ||
          (slot === 2 && format !== "1v1") ||
          (slot === 3 && format === "2v2");
        btn.classList.toggle("hidden", !used);
        btn.classList.toggle("is-friend", role === "friend");
        btn.classList.toggle("is-cpu", role === "cpu");
        const roleEl = btn.querySelector(".slot-role");
        if (roleEl) roleEl.textContent = role === "friend" ? "Friend" : "CPU";
      });
      const hasVisibleCpu = slotBtns.some((btn) => !btn.classList.contains("hidden") &&
        App.settings.footballSlots[Number(btn.getAttribute("data-slot"))] === "cpu");
      App.els.evDiffWrap.style.opacity = hasVisibleCpu ? "1" : "0.4";
      App.els.evDiffWrap.style.pointerEvents = hasVisibleCpu ? "auto" : "none";
    }

    const setupCard = document.querySelector(".event-setup-card");
    if (setupCard) setupCard.classList.toggle("compact-football", isFootball);

    const roundsLabelEl = document.getElementById("ev-rounds-label");
    const roundsBtns = document.querySelectorAll("#ev-rounds-selector .seg-btn");
    if (isFootball) {
      if (roundsLabelEl) roundsLabelEl.textContent = "Goals to Win";
      if (roundsBtns.length >= 3) {
        roundsBtns[0].textContent = "1 Goal";
        roundsBtns[1].textContent = "3 Goals";
        roundsBtns[2].textContent = "5 Goals";
      }
    } else {
      if (roundsLabelEl) roundsLabelEl.textContent = "Match Length (First To)";
      if (roundsBtns.length >= 3) {
        roundsBtns[0].textContent = "1 Win";
        roundsBtns[1].textContent = "3 Wins";
        roundsBtns[2].textContent = "5 Wins";
      }
    }

    if (isTitan) {
      const tMeta = PenFight.CPU && PenFight.CPU.getRankMeta ? PenFight.CPU.getRankMeta(App.settings.eventDifficulty) : { titanCharges: 4 };
      App.els.evDiffLabel.textContent = "Boss Rank (" + tMeta.titanCharges + "⚡)";
    } else {
      App.els.evDiffLabel.textContent = "CPU Rank";
    }
    syncBeatenRanks();
  }

  function badgeById(id) {
    for (let i = 0; i < App.cfg.ARENA_BADGES.length; i++) {
      if (App.cfg.ARENA_BADGES[i].id === id) return App.cfg.ARENA_BADGES[i];
    }
    return null;
  }

  function tryUnlockBadge(id, bucket) {
    if (App.arenaProfile.badges.indexOf(id) !== -1) return;
    App.arenaProfile.badges.push(id);
    const def = App.badgeById(id);
    if (bucket && def) bucket.push(def);
  }

  function grantRankBadges(bucket) {
    const best = App.arenaProfile.bestTrophies;
    if (best >= 100) App.tryUnlockBadge("rank_2", bucket);
    if (best >= 250) App.tryUnlockBadge("rank_3", bucket);
    if (best >= 450) App.tryUnlockBadge("rank_4", bucket);
    if (best >= 700) App.tryUnlockBadge("rank_5", bucket);
    if (best >= 1000) App.tryUnlockBadge("rank_6", bucket);
  }

  function pumpBadgeToast() {
    if (App.badgeToastTimer || App.badgeToastQueue.length === 0) return;
    const badge = App.badgeToastQueue.shift();
    App.els.badgeToastIconEl.textContent = badge.icon;
    App.els.badgeToastNameEl.textContent = badge.name;
    App.els.badgeToastEl.classList.remove("hidden");
    App.badgeToastTimer = global.setTimeout(() => {
      App.els.badgeToastEl.classList.add("hidden");
      App.badgeToastTimer = null;
      if (App.badgeToastQueue.length) global.setTimeout(App.pumpBadgeToast, 240);
    }, 1500);
  }

  function queueBadgeToasts(badges) {
    for (let i = 0; i < badges.length; i++) App.badgeToastQueue.push(badges[i]);
    App.pumpBadgeToast();
  }

  function settleArena(playerWon) {
    const beforeTier = App.getArenaTier();
    const previous = App.arenaProfile.trophies;
    const fresh = [];
    let bonus = 0;

    if (playerWon) {
      App.arenaProfile.wins += 1;
      App.arenaProfile.streak += 1;
      bonus = Math.min(15, Math.max(0, (App.arenaProfile.streak - 1) * 5));
      App.arenaProfile.trophies += beforeTier.winPts + bonus;
      App.tryUnlockBadge("first_win", fresh);
      if (App.arenaProfile.streak >= 3) App.tryUnlockBadge("streak_3", fresh);
      if (App.arenaProfile.streak >= 5) App.tryUnlockBadge("streak_5", fresh);
      if ((App.state.scores[0] || 0) >= 3 && (App.state.scores[1] || 0) === 0) App.tryUnlockBadge("sweep", fresh);
      if (App.state.stats.playerHeavy) App.tryUnlockBadge("heavy_hit", fresh);
      if (App.state.arenaSpinKo) App.tryUnlockBadge("spin_ko", fresh);
    } else {
      App.arenaProfile.losses += 1;
      App.arenaProfile.streak = 0;
      App.arenaProfile.trophies = Math.max(0, App.arenaProfile.trophies - beforeTier.lossPts);
    }

    App.arenaProfile.bestTrophies = Math.max(App.arenaProfile.bestTrophies, App.arenaProfile.trophies);
    App.grantRankBadges(fresh);
    App.writeArenaSave();
    App.renderArenaHub();
    if (fresh.length) App.queueBadgeToasts(fresh);

    const afterTier = App.getArenaTier();
    return {
      delta: App.arenaProfile.trophies - previous,
      bonus: bonus,
      beforeTier: beforeTier,
      afterTier: afterTier,
      promoted: afterTier.tier > beforeTier.tier,
      demoted: afterTier.tier < beforeTier.tier
    };
  }

  function showArenaResult(result, playerWon) {
    App.els.arenaResultBannerEl.classList.remove("hidden");
    App.els.arenaResultBannerEl.classList.toggle("win", playerWon);
    App.els.arenaResultBannerEl.classList.toggle("loss", !playerWon);
    let line = (result.delta > 0 ? "+" : "") + result.delta + " 🏆";
    if (playerWon && result.bonus > 0) line += "   streak +" + result.bonus;
    if (!playerWon && result.delta === 0) line = "0 🏆   already at 0";
    if (result.promoted) line += "\nPROMOTED  •  " + result.afterTier.name;
    if (result.demoted) line += "\nDEMOTED  •  " + result.afterTier.name;
    App.els.arenaResultBannerEl.textContent = line;
  }

  function renderArenaHub() {
    const tier = App.getArenaTier();
    App.els.arenaRankIconEl.textContent = tier.icon;
    App.els.arenaTierTagEl.textContent = "ARENA " + tier.tier;
    App.els.arenaRankNameEl.textContent = tier.name;
    App.els.arenaCpuLabelEl.textContent = "Opponent: " + tier.cpuName + " • First to 3";
    App.els.arenaTrophyValEl.textContent = String(App.arenaProfile.trophies);
    App.els.tabTrophyCount.textContent = App.arenaProfile.trophies + " 🏆";

    const span = tier.next > tier.min ? tier.next - tier.min : 1;
    const pct = tier.tier >= 6
      ? 100
      : Math.max(0, Math.min(100, ((App.arenaProfile.trophies - tier.min) / span) * 100));
    App.els.arenaProgressFillEl.style.width = pct + "%";
    App.els.arenaProgCurEl.textContent = App.arenaProfile.trophies + " 🏆";
    App.els.arenaProgNextEl.textContent = tier.tier >= 6
      ? "Peak rank"
      : "Next: " + App.cfg.ARENA_TIERS[tier.tier].name + " (" + tier.next + " 🏆)";

    App.els.arenaWlEl.textContent = App.arenaProfile.wins + " / " + App.arenaProfile.losses;
    App.els.arenaStreakEl.textContent = App.arenaProfile.streak + " 🔥";
    App.els.arenaBestEl.textContent = App.arenaProfile.bestTrophies + " 🏆";
    const nextBonus = Math.min(15, App.arenaProfile.streak * 5);
    App.els.arenaStakesEl.textContent = "+" + (tier.winPts + nextBonus) + " / -" + tier.lossPts;
    if (App.els.arenaBadgesCountEl) App.els.arenaBadgesCountEl.textContent = App.arenaProfile.badges.length + " / " + App.cfg.ARENA_BADGES.length;

    App.els.arenaLadderStripEl.innerHTML = "";
    for (let i = 0; i < App.cfg.ARENA_TIERS.length; i++) {
      const row = App.cfg.ARENA_TIERS[i];
      const chip = document.createElement("div");
      chip.className = "ladder-chip";
      if (App.arenaProfile.bestTrophies >= row.min) chip.classList.add("reached");
      if (row.tier === tier.tier) chip.classList.add("current");
      chip.title = row.name + " • " + row.cpuName + " • +" + row.winPts + " / -" + row.lossPts;
      const icon = document.createElement("span");
      icon.className = "lc-icon";
      icon.textContent = row.icon;
      chip.appendChild(icon);
      chip.appendChild(document.createTextNode(String(row.min)));
      App.els.arenaLadderStripEl.appendChild(chip);
    }

    // Render ONLY earned badges as compact icon-only buttons in the topbar
    const topBadgesEl = document.getElementById("topbar-badges");
    const popEl = document.getElementById("topbar-badge-popover");
    const tbpIcon = document.getElementById("tbp-icon");
    const tbpName = document.getElementById("tbp-name");
    const tbpReq = document.getElementById("tbp-req");
    if (topBadgesEl) {
      topBadgesEl.innerHTML = "";
      for (let i = 0; i < App.cfg.ARENA_BADGES.length; i++) {
        const badge = App.cfg.ARENA_BADGES[i];
        if (App.arenaProfile.badges.indexOf(badge.id) === -1) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "topbar-badge-btn";
        btn.textContent = badge.icon;
        btn.title = badge.name + " (double-tap for condition)";
        const showInfo = () => {
          if (!popEl) return;
          if (tbpIcon) tbpIcon.textContent = badge.icon;
          if (tbpName) tbpName.textContent = badge.name;
          if (tbpReq) tbpReq.textContent = "Earned: " + badge.req;
          popEl.classList.remove("hidden");
          Audio.playUiClick();
          clearTimeout(popEl._hideTimer);
          popEl._hideTimer = setTimeout(() => popEl.classList.add("hidden"), 3200);
        };
        let lastTap = 0;
        btn.addEventListener("dblclick", showInfo);
        btn.addEventListener("touchend", () => {
          const now = Date.now();
          if (now - lastTap < 320) showInfo();
          lastTap = now;
        });
        topBadgesEl.appendChild(btn);
      }
    }
    if (App.els.arenaBadgesGridEl) {
      App.els.arenaBadgesGridEl.innerHTML = "";
    }
  }

  function markSeg(containerId, attr, value) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const buttons = container.querySelectorAll(".seg-btn");
    buttons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute(attr) === value);
    });
  }

  function syncClassicSummary() {
    App.settings.classicHumans = Math.max(1, Math.min(5, App.settings.classicHumans | 0));
    App.settings.classicCpus = Math.max(0, Math.min(4, App.settings.classicCpus | 0));
    if (App.settings.classicHumans + App.settings.classicCpus > 5) {
      App.settings.classicCpus = 5 - App.settings.classicHumans;
    }
    App.markSeg("classic-humans-selector", "data-humans", String(App.settings.classicHumans));
    App.markSeg("classic-cpus-selector", "data-cpus", String(App.settings.classicCpus));

    const total = App.settings.classicHumans + App.settings.classicCpus;
    const shown = total <= 1 ? 2 : total;
    const deskName = shown >= 5 ? "Large Desk" : shown >= 3 ? "Medium Desk" : "Compact Desk";
    const humanLabel = App.settings.classicHumans === 1 ? "1 Player" : App.settings.classicHumans + " Players";
    const cpuLabel = App.settings.classicCpus === 0 ? "0 CPU" : App.settings.classicCpus === 1 ? "1 CPU" : App.settings.classicCpus + " CPUs";
    let rules = App.settings.classicRounds === 0 ? "Endless" : "First to " + App.settings.classicRounds;
    if (total <= 1) rules = "Target Practice • " + rules;
    else if (total >= 3) rules = "Last Pen Standing • " + rules;

    App.els.classicSetupSummary.textContent =
      humanLabel + " + " + cpuLabel + " • " + deskName + " (" + shown + " pens) • " + rules +
      (App.settings.classicOpening ? " • Safe Opening" : " • Open Rails");

    document.getElementById("btn-start").textContent =
      App.settings.classicRounds === 0 ? "START ENDLESS PRACTICE" : "START PRACTICE MATCH";

    const hasCpu = App.settings.classicCpus > 0;
    App.els.classicDiffSection.style.opacity = hasCpu ? "1" : "0.4";
    App.els.classicDiffSection.style.pointerEvents = hasCpu ? "auto" : "none";
  }

  function syncSectionPanels() {
    const section = App.settings.section;
    const isArena = section === "arena";
    const multiPanelEl = document.getElementById("multi-panel");
    const isMulti = section !== "events";
    if (multiPanelEl) multiPanelEl.classList.toggle("hidden", !isMulti);
    App.els.classicPanel.classList.toggle("hidden", !isMulti);
    App.els.arenaPanel.classList.toggle("hidden", !isMulti);
    const secSel = document.getElementById("section-selector");
    if (secSel) {
      secSel.querySelectorAll(".tab-btn").forEach((btn) => {
        const s = btn.getAttribute("data-section");
        btn.classList.toggle("active", s === "multi" ? isMulti : s === section);
      });
    }
    App.els.eventsPanel.classList.toggle("hidden", section !== "events");
    App.els.menuCard.classList.add("events-wide");

    const timerBar = document.getElementById("turn-timer-bar");
    const arenaTimerLock = document.getElementById("arena-timer-lock");
    if (timerBar) timerBar.classList.toggle("hidden", isArena);
    if (arenaTimerLock) arenaTimerLock.classList.toggle("hidden", !isArena);

    if (section === "events") App.syncEventOptionsBar();
    if (section === "arena") App.renderArenaHub();
    syncBeatenRanks();
    App.syncClassicSummary();
    App.refreshMenuPreview();
  }

  function refreshMenuPreview() {
    if (App.state.screen === "menu") {
      if (App.isRooftopMode() && Rooftop) {
        Rooftop.resetMatch(App.isRooftopAdventure(), 0);
        Rooftop.setupAct(App.getActiveDesk(), false);
      }
      if (App.isPaintTankMode() && PaintTank) {
        PaintTank.reset(App.getActiveDesk());
      }
      if (App.isHeistMode() && Heist) {
        Heist.resetMatch({
          crewId: App.settings.heistCrew,
          locationId: App.settings.heistLocation,
          mode2p: App.settings.heistMode === "p2"
        }, App.getActiveDesk());
        Heist.skipIntro();
      }
      if (App.isJjkMode() && JJK) {
        JJK.reset(App.getActiveDesk(), {
          p1Pen: App.settings.jjkPen,
          p1Tech: App.settings.jjkTech,
          arena: App.settings.jjkArena,
          intensity: App.settings.jjkIntensity
        });
        JJK.skipIntro();
      }
      App.setupEventArena();
      App.spawnRoundPens();
    }
  }

  function syncTrainingSetupUI() {
    document.querySelectorAll("#ts-drill-selector .ts-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ts-drill") === App.tsOpts.drillId);
    });
    document.querySelectorAll("#ts-cpu-toggle .ts-btn").forEach((b) => {
      b.classList.toggle("active", (b.getAttribute("data-ts-cpu") === "on") === App.tsOpts.cpuEnabled);
    });
    document.querySelectorAll("#ts-cpu-level .rank-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ts-level") === App.tsOpts.cpuLevel);
    });
    document.querySelectorAll("#ts-dummy-count .ts-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.getAttribute("data-ts-dummies")) === App.tsOpts.dummyCount);
    });
    const lvWrap = document.getElementById("ts-cpu-level-wrap");
    if (lvWrap) lvWrap.classList.toggle("disabled", !App.tsOpts.cpuEnabled);
    const dumRow = document.getElementById("ts-dummy-row");
    if (dumRow) dumRow.classList.toggle("disabled", App.tsOpts.cpuEnabled);
    const chkPost = document.getElementById("ts-chk-post");
    const chkBump = document.getElementById("ts-chk-bumpers");
    const chkSpin = document.getElementById("ts-chk-spin");
    const chkGhost = document.getElementById("ts-chk-ghost");
    const chkRuler = document.getElementById("ts-chk-ruler");
    if (chkPost) chkPost.checked = App.tsOpts.usePost;
    if (chkBump) chkBump.checked = App.tsOpts.useBumpers;
    if (chkSpin) chkSpin.checked = App.tsOpts.showSpinGuides;
    if (chkGhost) chkGhost.checked = App.tsOpts.showGhost;
    if (chkRuler) chkRuler.checked = App.tsOpts.showRuler;
  }

  function bindMenuEvents() {
    App.bindGroup("section-selector", ".tab-btn", "data-section", (section) => {
      App.settings.section = section === "multi" ? "classic" : section;
      App.syncSectionPanels();
    });


    if (App.els.btnOpenTraining && App.els.tsOverlay) {
      App.els.btnOpenTraining.addEventListener("click", () => {
        Audio.playUiClick();
        App.syncTrainingSetupUI();
        App.els.tsOverlay.classList.remove("hidden");
      });
    }
    const closeTraining = () => {
      Audio.playUiClick();
      if (App.els.tsOverlay) App.els.tsOverlay.classList.add("hidden");
    };
    if (App.els.btnCloseTs) App.els.btnCloseTs.addEventListener("click", closeTraining);
    if (App.els.btnBackTs) App.els.btnBackTs.addEventListener("click", closeTraining);

    document.querySelectorAll("#ts-drill-selector .ts-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playUiClick();
        App.tsOpts.drillId = btn.getAttribute("data-ts-drill") || "spin";
        App.tsOpts.usePost = App.tsOpts.drillId === "spin";
        App.tsOpts.useBumpers = App.tsOpts.drillId === "free";
        App.tsOpts.dummyCount = App.tsOpts.drillId === "power" ? 0 : App.tsOpts.drillId === "free" ? 2 : 1;
        App.syncTrainingSetupUI();
      });
    });
    document.querySelectorAll("#ts-cpu-toggle .ts-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playUiClick();
        App.tsOpts.cpuEnabled = btn.getAttribute("data-ts-cpu") === "on";
        App.syncTrainingSetupUI();
      });
    });
    document.querySelectorAll("#ts-cpu-level .rank-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playUiClick();
        App.tsOpts.cpuLevel = btn.getAttribute("data-ts-level") || "B";
        App.syncTrainingSetupUI();
      });
    });
    document.querySelectorAll("#ts-dummy-count .ts-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.playUiClick();
        App.tsOpts.dummyCount = Number(btn.getAttribute("data-ts-dummies")) || 0;
        App.syncTrainingSetupUI();
      });
    });

    if (App.els.btnStartTs) {
      App.els.btnStartTs.addEventListener("click", () => {
        Audio.playUiClick();
        App.tsOpts.showSpinGuides = !!(document.getElementById("ts-chk-spin") && document.getElementById("ts-chk-spin").checked);
        App.tsOpts.showGhost = !!(document.getElementById("ts-chk-ghost") && document.getElementById("ts-chk-ghost").checked);
        App.tsOpts.showRuler = !!(document.getElementById("ts-chk-ruler") && document.getElementById("ts-chk-ruler").checked);
        App.tsOpts.usePost = !!(document.getElementById("ts-chk-post") && document.getElementById("ts-chk-post").checked);
        App.tsOpts.useBumpers = !!(document.getElementById("ts-chk-bumpers") && document.getElementById("ts-chk-bumpers").checked);
        if (App.els.tsOverlay) App.els.tsOverlay.classList.add("hidden");
        App.settings.trainingOptions = { ...App.tsOpts };
        App.settings.trainingDrill = App.tsOpts.drillId;
        App.settings.section = "training";
        App.startNewMatch();
        const dr = Training ? Training.getDrill(App.tsOpts.drillId) : null;
        if (dr) {
          const opp = App.tsOpts.cpuEnabled ? " • VS " + App.tsOpts.cpuLevel.toUpperCase() + " CPU" : "";
          const hasControls = /R Reset|Esc Menu/i.test(dr.hint);
          App.els.controlBarEl.textContent =
            dr.icon + " " + dr.label + opp + " — " + dr.hint +
            (hasControls ? "" : "  •  G Guides  •  R Reset  •  Esc Menu");
        }
      });
    }

    if (App.els.btnHudGuides) {
      App.els.btnHudGuides.addEventListener("click", () => {
        if (!App.isTrainingMode() || !Training) return;
        const on = Training.toggleGuides();
        Audio.playUiClick();
        const dot = App.els.btnHudGuides.querySelector(".state-dot");
        if (dot) dot.classList.toggle("on", on);
        App.updateEventMeter();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.22, on ? "SPIN GUIDES ON" : "SPIN GUIDES OFF", on ? "#fde047" : "#cbd5e1");
      });
    }

    App.bindGroup("event-selector", ".event-row", "data-event", (evId) => {
      App.settings.eventId = evId;
      App.syncEventOptionsBar();
      App.refreshMenuPreview();
    });

    App.bindGroup("classic-humans-selector", ".seg-btn", "data-humans", (value) => {
      App.settings.classicHumans = Number(value) || 1;
      if (App.settings.classicHumans + App.settings.classicCpus > 5) {
        App.settings.classicCpus = 5 - App.settings.classicHumans;
      }
      App.syncClassicSummary();
      App.refreshMenuPreview();
    });

    App.bindGroup("classic-cpus-selector", ".seg-btn", "data-cpus", (value) => {
      App.settings.classicCpus = Number(value);
      if (!Number.isFinite(App.settings.classicCpus)) App.settings.classicCpus = 0;
      if (App.settings.classicHumans + App.settings.classicCpus > 5) {
        App.settings.classicHumans = Math.max(1, 5 - App.settings.classicCpus);
      }
      App.syncClassicSummary();
      App.refreshMenuPreview();
    });

    App.bindGroup("classic-diff-selector", ".rank-btn", "data-diff", (diff) => {
      App.settings.classicDifficulty = diff;
      syncClassicRankTag();
    });

    App.bindGroup("classic-theme-selector", ".seg-btn", "data-ctheme", (theme) => {
      App.settings.classicTheme = theme;
      App.refreshMenuPreview();
    });

    App.bindGroup("classic-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
      const parsed = Number(rounds);
      App.settings.classicRounds = Number.isFinite(parsed) ? parsed : 3;
      App.syncClassicSummary();
    });

    App.bindGroup("classic-opening-selector", ".seg-btn", "data-opening", (opening) => {
      App.settings.classicOpening = opening !== "off";
      App.syncClassicSummary();
    });

    App.bindGroup("ev-mode-selector", ".seg-btn", "data-mode", (mode) => {
      App.settings.eventMode = mode;
      App.syncEventOptionsBar();
      App.refreshMenuPreview();
    });

    App.bindGroup("ev-diff-selector", ".rank-btn", "data-diff", (diff) => {
      App.settings.eventDifficulty = diff;
      if (App.settings.eventId === "titan" && PenFight.CPU) {
        App.els.evDiffLabel.textContent = "Boss Rank (" + PenFight.CPU.getRankMeta(diff).titanCharges + "⚡)";
      }
    });

    App.bindGroup("ev-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
      App.settings.eventRounds = Number(rounds) || 3;
    });

    App.bindGroup("ev-format-selector", ".seg-btn", "data-format", (format) => {
      App.settings.footballFormat = format;
      App.syncEventOptionsBar();
      App.refreshMenuPreview();
    });

    App.bindGroup("turn-timer-selector", ".seg-btn", "data-timer", (sec) => {
      App.settings.turnSeconds = Number(sec);
      if (Number.isNaN(App.settings.turnSeconds)) App.settings.turnSeconds = 8;
    });

    App.els.evSlotsSelector.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = Number(btn.getAttribute("data-slot"));
        App.settings.footballSlots[slot] = App.settings.footballSlots[slot] === "friend" ? "cpu" : "friend";
        App.syncEventOptionsBar();
        App.refreshMenuPreview();
      });
    });

    App.els.btnPwrHeavy.addEventListener("click", App.toggleHeavyMode);
    App.els.btnPwrBoost.addEventListener("click", App.toggleBoostMode);

    App.els.titanPowersHudEl.querySelectorAll(".titan-pwr").forEach((btn) => {
      btn.addEventListener("click", () => {
        App.selectTitanPower(btn.getAttribute("data-tpower"));
      });
    });

    if (App.els.jjkPowersHudEl) {
      App.els.jjkPowersHudEl.querySelectorAll(".jjk-pwr").forEach((btn) => {
        btn.addEventListener("click", () => {
          App.triggerJjkPower(btn.getAttribute("data-jpower"));
        });
      });
    }

    if (App.els.heistGadgetsHudEl) {
      App.els.heistGadgetsHudEl.querySelectorAll(".heist-pwr").forEach((btn) => {
        btn.addEventListener("click", () => {
          App.triggerHeistGadget(btn.getAttribute("data-hgadget"));
        });
      });
    }

    App.bindGroup("ev-heist-loc-selector", ".seg-btn", "data-hloc", (loc) => {
      App.settings.heistLocation = loc;
      App.refreshMenuPreview();
    });

    App.bindGroup("ev-heist-mode-selector", ".seg-btn", "data-hmode", (m) => {
      App.settings.heistMode = m;
      App.refreshMenuPreview();
    });

    App.bindGroup("ev-jjk-arena-selector", ".seg-btn", "data-jjk-arena", (arena) => {
      App.settings.jjkArena = arena;
      App.refreshMenuPreview();
    });

    App.bindGroup("ev-jjk-intensity-selector", ".seg-btn", "data-jjk-int", (lvl) => {
      App.settings.jjkIntensity = lvl;
      App.refreshMenuPreview();
    });

    document.getElementById("btn-start").addEventListener("click", () => {
      Audio.playUiClick();
      App.startNewMatch();
    });

    App.els.btnStartEvent.addEventListener("click", () => {
      Audio.playUiClick();
      App.startNewMatch();
    });

    document.getElementById("btn-start-arena").addEventListener("click", () => {
      App.settings.section = "arena";
      Audio.playUiClick();
      App.startNewMatch();
    });

    document.getElementById("btn-reset-arena").addEventListener("click", () => {
      Audio.playUiClick();
      const ok = global.confirm("Reset Arena trophies, win record, and badges?");
      if (!ok) return;
      App.arenaProfile = { trophies: 0, bestTrophies: 0, wins: 0, losses: 0, streak: 0, badges: [] };
      App.writeArenaSave();
      App.renderArenaHub();
    });

    document.getElementById("btn-howto").addEventListener("click", () => {
      Audio.unlock();
      Audio.playUiClick();
      App.els.howtoOverlay.classList.remove("hidden");
    });

    document.getElementById("btn-close-howto").addEventListener("click", () => {
      Audio.playUiClick();
      App.els.howtoOverlay.classList.add("hidden");
    });

    // Game Guide Dashboard tab switcher
    document.querySelectorAll("#gd-tabs .gd-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        Audio.playUiClick();
        const target = tabBtn.getAttribute("data-gd-tab");
        document.querySelectorAll("#gd-tabs .gd-tab").forEach((b) => {
          b.classList.toggle("active", b === tabBtn);
        });
        document.querySelectorAll("#guide-dashboard .gd-pane").forEach((pane) => {
          pane.classList.toggle("active", pane.getAttribute("data-gd-pane") === target);
        });
      });
    });

    document.getElementById("btn-menu-fs").addEventListener("click", () => {
      Audio.unlock();
      Audio.playUiClick();
      App.toggleFullscreen();
    });

    [App.els.btnMenuSfx, App.els.btnHudSfx, App.els.btnPauseSfx].forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.unlock();
        Audio.toggleSfx();
        App.syncAudioButtons();
      });
    });

    [App.els.btnMenuBgm, App.els.btnHudBgm, App.els.btnPauseBgm].forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.unlock();
        Audio.toggleBgm();
        App.syncAudioButtons();
      });
    });

    document.getElementById("btn-hud-restart").addEventListener("click", () => {
      Audio.playUiClick();
      App.startNewMatch();
    });

    document.getElementById("btn-hud-pause").addEventListener("click", () => {
      Audio.playUiClick();
      App.togglePause();
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      Audio.playUiClick();
      App.togglePause();
    });

    document.getElementById("btn-pause-restart").addEventListener("click", () => {
      Audio.playUiClick();
      App.startNewMatch();
    });

    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      Audio.playUiClick();
      App.returnToMenu();
    });

    document.getElementById("btn-rematch").addEventListener("click", () => {
      Audio.playUiClick();
      if (App.isRooftopMode() && Rooftop && App.state.rooftopRetryAct) {
        const snap = Rooftop.getSnapshot();
        App.state.rooftopStartAct = snap ? Math.max(0, snap.actId - 1) : 0;
      }
      App.startNewMatch();
    });

    document.getElementById("btn-over-menu").addEventListener("click", () => {
      Audio.playUiClick();
      App.returnToMenu();
    });

    App.els.firstHintEl.addEventListener("click", App.dismissFirstHint);

    if (App.els.btnSpinMinusEl) {
      App.els.btnSpinMinusEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        Audio.unlock();
        App.adjustSpin(-1);
      });
    }

    if (App.els.btnSpinPlusEl) {
      App.els.btnSpinPlusEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        Audio.unlock();
        App.adjustSpin(1);
      });
    }

    if (App.els.mobileCancelAimEl) {
      App.els.mobileCancelAimEl.addEventListener("pointerdown", (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        Audio.unlock();
        App.cancelActiveAim();
        App.haptic(10);
      });
    }

    if (App.els.btnDismissRotateEl && App.els.rotateOverlayEl) {
      App.els.btnDismissRotateEl.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        document.body.classList.add("rotate-dismissed");
      });
    }


    if (App.els.fsBtnEl && App.isTouchDevice && !document.fullscreenEnabled && !(global.electronAPI && global.electronAPI.toggleFullscreen)) {
      App.els.fsBtnEl.classList.add("hidden");
    }
  }

  function renderJjkSelectors() {
    // Dynamically keep the EVENTS tab count badge synced with actual event rows
    const evTabCount = document.getElementById("tab-events-count");
    const evRows = document.querySelectorAll("#event-selector .event-row");
    if (evTabCount && evRows.length > 0) {
      evTabCount.textContent = String(evRows.length);
    }

    if (!JJK || !App.els.evJjkPenSelector || !App.els.evJjkTechSelector) return;
    App.els.evJjkPenSelector.innerHTML = "";
    JJK.CURSED_PENS.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.title = p.name + " — " + p.trait;
      b.className = "jjk-chip-btn" + (App.settings.jjkPen === p.id ? " active" : "");
      b.innerHTML = '<span class="chip-ico">' + p.icon + '</span><span>' + p.short + '</span><span class="chip-sub">' + p.trait + '</span>';
      b.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        App.settings.jjkPen = p.id;
        renderJjkSelectors();
        App.refreshMenuPreview();
      });
      App.els.evJjkPenSelector.appendChild(b);
    });

    App.els.evJjkTechSelector.innerHTML = "";
    JJK.TECHNIQUES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.title = t.name + " • Domain: " + t.domainName + " — " + t.domainDesc;
      b.className = "jjk-chip-btn" + (App.settings.jjkTech === t.id ? " active" : "");
      b.innerHTML = '<span class="chip-ico">' + t.icon + '</span><span>' + t.short + '</span><span class="chip-sub">' + t.domainName.split(" ")[0] + '</span>';
      b.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        App.settings.jjkTech = t.id;
        renderJjkSelectors();
        App.refreshMenuPreview();
      });
      App.els.evJjkTechSelector.appendChild(b);
    });
  }

  function renderHeistSelectors() {
    if (!Heist || !App.els.evHeistCrewSelector) return;
    const v = Heist.getVault();
    if (App.els.heistVaultCoinsEl) App.els.heistVaultCoinsEl.textContent = "₹" + v.coins + " VAULT";
    App.els.evHeistCrewSelector.innerHTML = "";
    Heist.CREWS.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.title = c.name + " — " + c.perk;
      b.className = "jjk-chip-btn" + (App.settings.heistCrew === c.id ? " active" : "");
      b.innerHTML = '<span class="chip-ico">' + c.icon + '</span><span>' + c.short + '</span><span class="chip-sub">' + c.perk + '</span>';
      b.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        App.settings.heistCrew = c.id;
        renderHeistSelectors();
        App.refreshMenuPreview();
      });
      App.els.evHeistCrewSelector.appendChild(b);
    });
  }

  function syncClassicRankTag() {
    const tag = document.getElementById("classic-rank-tag");
    if (!tag) return;
    const meta = PenFight.CPU && PenFight.CPU.getRankMeta
      ? PenFight.CPU.getRankMeta(App.settings.classicDifficulty)
      : { id: App.settings.classicDifficulty || "B", title: "Rival" };
    tag.className = "rank-live-tag rank-" + meta.id.toLowerCase();
    tag.textContent = meta.id + " • " + meta.title;
  }

  function syncBeatenRanks() {
    const beaten = App.beatenRanks || [];
    document.querySelectorAll(".rank-btn[data-diff], .rank-btn[data-ts-level]").forEach((btn) => {
      const r = btn.getAttribute("data-diff") || btn.getAttribute("data-ts-level");
      btn.classList.toggle("beaten", beaten.indexOf(r) !== -1);
    });
    syncClassicRankTag();
  }

  App.syncBeatenRanks = syncBeatenRanks;
  App.renderHeistSelectors = renderHeistSelectors;
  App.renderJjkSelectors = renderJjkSelectors;
  App.bindGroup = bindGroup;
  App.syncEventOptionsBar = syncEventOptionsBar;
  App.badgeById = badgeById;
  App.tryUnlockBadge = tryUnlockBadge;
  App.grantRankBadges = grantRankBadges;
  App.pumpBadgeToast = pumpBadgeToast;
  App.queueBadgeToasts = queueBadgeToasts;
  App.settleArena = settleArena;
  App.showArenaResult = showArenaResult;
  App.renderArenaHub = renderArenaHub;
  App.markSeg = markSeg;
  App.syncClassicSummary = syncClassicSummary;
  App.syncSectionPanels = syncSectionPanels;
  App.refreshMenuPreview = refreshMenuPreview;
  App.syncTrainingSetupUI = syncTrainingSetupUI;
  App.bindMenuEvents = bindMenuEvents;
})(window);
