/* THE STAIN TRILOGY — Minimal Gallery Index & Broadcast Controller */
(function () {
  "use strict";

  const CFG = window.StainTrilogyConfig || {};
  const $ = id => document.getElementById(id);

  // ---- Top-layer exit fallback (Safari / Firefox without `overlay` + discrete display) ----
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map(a => a.finished)),
          new Promise(r => setTimeout(r, 400))
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  }

  // Fallback light-dismiss for browsers without `closedby="any"` (Safari)
  function installLightDismissFallback() {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", e => { pressedOutside = isOutside(e, dialog); });
      dialog.addEventListener("pointerup", e => {
        if (pressedOutside && isOutside(e, dialog)) closeTopLayer(dialog);
      });
    }
  }

  // ---- Formatting helpers -------------------------------------------------
  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
    return m + ":" + String(r).padStart(2, "0");
  }

  const SCENE_NAMES = {
    opening: "A bright red thread",
    field: "The run",
    talk: "The clearing",
    ride: "The Jeep",
    cinema: "Cinema",
    end: "Credits, restroom & return",
    home: "Back home",
    sane: "Sane 3"
  };

  // ---- CH 39 Synchronized On-Air Broadcast Clock --------------------------
  const stain3Cut = window.Stain3Cut;
  const stain3Manifest = stain3Cut ? stain3Cut.validate(window.Stain3Manifest) : null;
  const premiereEpochMs = Date.parse(CFG.premiereEpochIso || "2026-12-12T10:07:00Z");

  // Compute total frame length of a given cycle dynamically (cycles vary slightly across alternate takes)
  function cycleDurationFrames(manifest, cycle) {
    const cut = stain3Cut.decide(manifest, cycle);
    const totalReels = stain3Cut.length(manifest);
    let total = 0;
    for (let i = 0; i < totalReels; i++) {
      total += stain3Cut.at(manifest, cut, i).frames;
    }
    return { cut, totalFrames: total };
  }

  // Nominal premiere cycle length = 222,990 frames (9,291.25s = 2h 34m 51.25s)
  const PREMIERE_CYCLE_MS = (222990 / 24) * 1000;

  function computeOnAirPosition(nowMs) {
    if (!stain3Manifest) return null;
    const elapsedMs = Math.max(0, nowMs - premiereEpochMs);
    const cycle = Math.floor(elapsedMs / PREMIERE_CYCLE_MS);
    const intoCycleSec = (elapsedMs % PREMIERE_CYCLE_MS) / 1000;
    const { cut, totalFrames } = cycleDurationFrames(stain3Manifest, cycle);
    let targetFrame = Math.floor(intoCycleSec * stain3Manifest.fps) % totalFrames;
    const totalReels = stain3Cut.length(stain3Manifest);
    for (let i = 0; i < totalReels; i++) {
      const reel = stain3Cut.at(stain3Manifest, cut, i);
      if (targetFrame < reel.frames) {
        return { cycle, cut, index: i, frame: targetFrame, reel };
      }
      targetFrame -= reel.frames;
    }
    const fallbackReel = stain3Cut.at(stain3Manifest, cut, 0);
    return { cycle, cut, index: 0, frame: 0, reel: fallbackReel };
  }

  // ---- State & DOM refs ---------------------------------------------------
  const screeningDialog = $("screening-dialog");
  const screeningViewport = $("screening-viewport");
  const notesDialog = $("notes-dialog");
  const stage43 = $("stage-43");
  const stage23 = $("stage-ch23");
  const stage25 = $("stage-ch25");
  const stage39 = $("stage-ch39");
  const ch23Frame = $("layer-stain");
  const stain3Screen = $("stain3-screen");

  const screeningTitle = $("screening-title");
  const playPauseBtn = $("play-pause-btn");
  const muteBtn = $("mute-btn");
  const hudReadout = $("hud-readout");
  const tmToggleBtn = $("tm-toggle-btn");
  const tmPanel = $("tm-panel");
  const ch39Transcript = $("ch39-transcript");

  let activeChannel = null; // "23" | "25" | "39" | null
  let paused = false;
  let muted = false;
  let pausedByNotes = false;
  let hudIdleTimer = null;
  let bgUserPaused = false;

  // ---- Endless Verbatim Prompt Stream (Welcome Page Backdrop + Archive) ----
  const promptBackdrop = $("prompt-backdrop");
  const promptStream = $("prompt-stream");
  const bgMotionBtn = $("bg-motion-btn");

  function syncPromptBackdropMotion() {
    if (!promptBackdrop) return;
    const shouldPause = bgUserPaused || Boolean(activeChannel) || notesDialog.open;
    promptBackdrop.classList.toggle("is-paused", shouldPause);
    if (bgMotionBtn) {
      bgMotionBtn.textContent = bgUserPaused ? "Resume prompt loop" : "Pause prompt loop";
    }
  }

  function renderPromptBackdrop() {
    const prompts = Array.isArray(window.StainTrilogyPrompts) ? window.StainTrilogyPrompts : [];
    if (!prompts.length) return;

    if (promptStream) {
      promptStream.replaceChildren();
      // Duplicate the sequence twice so translate3d(0, 0, 0) -> translate3d(0, -50%, 0) loops seamlessly
      for (let pass = 0; pass < 2; pass++) {
        const block = document.createElement("div");
        block.className = "prompt-pass";
        for (const item of prompts) {
          const fig = document.createElement("div");
          fig.className = "prompt-entry";
          const tag = document.createElement("span");
          tag.className = "prompt-entry-tag";
          tag.textContent = item.tag;
          const p = document.createElement("p");
          p.className = "prompt-entry-text";
          p.textContent = "“" + item.text + "”";
          fig.appendChild(tag);
          fig.appendChild(p);
          block.appendChild(fig);
        }
        promptStream.appendChild(block);
      }
    }

    const archiveList = $("notes-prompts-list");
    if (archiveList) {
      archiveList.replaceChildren();
      for (const item of prompts) {
        const fig = document.createElement("figure");
        fig.className = "prompts-archive-item";
        const cap = document.createElement("figcaption");
        cap.textContent = item.tag;
        const quote = document.createElement("blockquote");
        quote.textContent = "“" + item.text + "”";
        fig.appendChild(cap);
        fig.appendChild(quote);
        archiveList.appendChild(fig);
      }
    }
    syncPromptBackdropMotion();
  }

  if (bgMotionBtn) {
    bgMotionBtn.addEventListener("click", () => {
      bgUserPaused = !bgUserPaused;
      syncPromptBackdropMotion();
    });
  }

  // Channel engine instances
  let ch23Instance = null;
  let ch25Instance = null;
  let ch39Instance = null;

  // CH 25 / CH 39 scrub drag guards
  let ch25Dragging = false;
  let ch39Dragging = false;
  let ch39Mode = "live"; // "live" | "short" | "explorer"
  let ch39SelectedCycle = 0;

  // ---- CH 23 exact 960x720 scaling ----------------------------------------
  function scaleCh23() {
    const w = stage43.clientWidth;
    if (!w) return;
    ch23Frame.style.transform = "scale(" + (w / 960) + ")";
  }
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(scaleCh23).observe(stage43);
  }
  window.addEventListener("resize", scaleCh23);

  // ---- Auto-hiding HUD ----------------------------------------------------
  function wakeHud() {
    screeningViewport.classList.remove("hud-idle");
    clearTimeout(hudIdleTimer);
    if (!activeChannel) return;
    const keepVisible = paused || !tmPanel.hidden || notesDialog.open;
    if (!keepVisible) {
      hudIdleTimer = setTimeout(() => {
        if (!paused && tmPanel.hidden && !notesDialog.open) {
          screeningViewport.classList.add("hud-idle");
        }
      }, 2600);
    }
  }

  screeningViewport.addEventListener("pointermove", wakeHud);
  screeningViewport.addEventListener("pointerdown", wakeHud);
  screeningViewport.addEventListener("keydown", wakeHud);

  // ---- Live On-Air Pill on Landing Index ----------------------------------
  function refreshIndexOnAir() {
    const out = $("index-on-air");
    const pos = computeOnAirPosition(Date.now());
    if (!out || !pos) return;
    const depthLabel = pos.reel.depth ? "SCREEN " + pos.reel.depth + "/24" : (pos.index >= 125 ? "RETURN" : "OPENING");
    out.textContent = "CH 39 ON AIR · REWRITE " + pos.cycle + " · " + depthLabel;
  }
  refreshIndexOnAir();
  setInterval(refreshIndexOnAir, 1000);

  // ---- Channel Teardown & Mount -------------------------------------------
  function stopAllChannels() {
    if (ch23Instance) ch23Instance.stop();
    if (ch25Instance) ch25Instance.stop();
    if (ch39Instance) ch39Instance.stop();
    stage23.hidden = true;
    stage25.hidden = true;
    stage39.hidden = true;
    $("tm-ch23").hidden = true;
    $("tm-ch25").hidden = true;
    $("tm-ch39").hidden = true;
    ch39Transcript.hidden = true;
    ch39Transcript.textContent = "";
  }

  function updateChannelButtons() {
    for (const btn of document.querySelectorAll("[data-switch-channel]")) {
      const isCurrent = btn.getAttribute("data-switch-channel") === activeChannel;
      btn.setAttribute("aria-current", isCurrent ? "true" : "false");
    }
    playPauseBtn.textContent = paused ? "Play" : "Pause";
    muteBtn.textContent = muted ? "Unmute" : "Mute";
  }

  function setTimeMachineOpen(open) {
    tmPanel.hidden = !open;
    tmToggleBtn.setAttribute("aria-expanded", String(open));
    wakeHud();
  }

  // ---- CH 23 Adapter ------------------------------------------------------
  function startCh23() {
    stage23.hidden = false;
    $("tm-ch23").hidden = false;
    screeningTitle.textContent = "CH 23 · STAIN";
    scaleCh23();

    if (!ch23Instance) {
      ch23Instance = new window.StainTV(ch23Frame, {
        onUpdate(info) {
          if (activeChannel !== "23") return;
          const phaseLabel = info.phase === "loop"
            ? "LOOP " + (info.loopIndex + 1) + "/10"
            : info.phase.toUpperCase();
          hudReadout.textContent = phaseLabel + " · " + fmtClock(info.elapsedMs / 1000) + " / " + fmtClock(info.totalMs / 1000);
          for (const chip of document.querySelectorAll("[data-ch23-phase]")) {
            const target = chip.getAttribute("data-ch23-phase");
            const active = (target === "loop" && info.phase === "loop" && info.loopIndex < 9) ||
                           (target === "loop10" && info.phase === "loop" && info.loopIndex === 9) ||
                           (target === info.phase);
            chip.classList.toggle("is-active", active);
          }
        }
      });
    }
    ch23Instance.setMuted(muted);
    ch23Instance.start(0);
  }

  // ---- CH 25 Adapter ------------------------------------------------------
  function showPendingMediaSlate(stageEl, channelLabel) {
    stageEl.replaceChildren();
    const msg = document.createElement("p");
    msg.className = "stage-fault";
    msg.textContent = channelLabel + " / CONNECT CLOUDFLARE R2 MEDIA URL IN config.js TO STREAM VIDEO";
    stageEl.appendChild(msg);
  }

  function startCh25() {
    stage25.hidden = false;
    $("tm-ch25").hidden = false;
    screeningTitle.textContent = "CH 25 · STAINED 2";

    if (!CFG.stained2VideoUrl) {
      showPendingMediaSlate(stage25, "CH 25 · STAINED 2");
      hudReadout.textContent = "MEDIA PENDING · SET R2_PUBLIC_BASE IN config.js";
      return;
    }

    if (!ch25Instance) {
      ch25Instance = window.createStained2Player(stage25, {
        src: CFG.stained2VideoUrl,
        onUpdate(info) {
          if (activeChannel !== "25") return;
          hudReadout.textContent = "MIX: " + info.mode.toUpperCase() + " · " + fmtClock(info.time) + " / " + fmtClock(info.duration);
          $("ch25-notice").textContent = info.notice || "";
          if (!ch25Dragging) {
            $("ch25-scrub").max = Math.floor(info.duration || 120);
            $("ch25-scrub").value = info.time || 0;
          }
          for (const chip of document.querySelectorAll("[data-ch25-mode]")) {
            chip.setAttribute("aria-pressed", String(chip.getAttribute("data-ch25-mode") === info.mode));
          }
        }
      });
    }
    ch25Instance.setMuted(muted);
    ch25Instance.start();
  }

  // ---- CH 39 Adapter ------------------------------------------------------
  function populateCh39Scenes(cycle, isShort) {
    if (!stain3Manifest) return;
    const sel = $("ch39-scene");
    const cut = stain3Cut.decide(stain3Manifest, cycle);
    sel.replaceChildren();
    const total = stain3Cut.length(stain3Manifest);
    for (let i = 0; i < total; i++) {
      const item = stain3Cut.at(stain3Manifest, cut, i);
      if (isShort && item.depth > 1) continue;
      const prefix = item.depth ? "Screen " + item.depth + " · " : (i >= total - 3 ? "Return · " : "Opening · ");
      sel.add(new Option(prefix + (SCENE_NAMES[item.id] || item.id), String(i)));
    }
  }

  function syncCh39ModeButtons() {
    for (const btn of document.querySelectorAll("[data-ch39-mode]")) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-ch39-mode") === ch39Mode));
    }
    $("ch39-explorer-controls").hidden = (ch39Mode === "live");
  }

  function ensureCh39Player() {
    if (ch39Instance) return ch39Instance;
    ch39Instance = window.Stain3Player(stain3Screen, {
      manifest: stain3Manifest,
      assets: CFG.stain3AssetsBase || "/media/stain3/",
      changed(pos) {
        if (activeChannel !== "39") return;
        const caption = pos.caption || pos.limited || "";
        if (ch39Transcript.textContent !== caption) ch39Transcript.textContent = caption;
        ch39Transcript.hidden = !$("ch39-words").checked || !caption;

        if (pos.fault) {
          hudReadout.textContent = pos.fault;
          return;
        }
        if (!pos.id) return;
        const modeTag = ch39Mode === "live" ? "ON AIR" : (ch39Mode === "short" ? "STORY CUT" : "EXPLORER");
        const screenTag = pos.depth ? "SCREEN " + pos.depth + "/24" : (SCENE_NAMES[pos.id] || pos.id).toUpperCase();
        hudReadout.textContent =
          modeTag + " · REWRITE " + pos.cycle + " · " + screenTag + " · " +
          fmtClock((pos.frame || 0) / stain3Manifest.fps) + " / " + fmtClock((pos.frames || 1) / stain3Manifest.fps);

        if (!ch39Dragging) {
          $("ch39-scrub").max = Math.max(1, (pos.frames || 1) - 1);
          $("ch39-scrub").value = pos.frame || 0;
          if ($("ch39-scene").querySelector('option[value="' + pos.index + '"]')) {
            $("ch39-scene").value = String(pos.index);
          }
        }
      }
    });
    return ch39Instance;
  }

  function launchCh39Mode(mode, explicitCycle, explicitIndex, explicitFrame) {
    ch39Mode = mode;
    syncCh39ModeButtons();
    const player = ensureCh39Player();
    player.setMuted(muted);

    if (mode === "live") {
      const pos = computeOnAirPosition(Date.now());
      ch39SelectedCycle = pos.cycle;
      populateCh39Scenes(pos.cycle, false);
      player.go(pos.cycle, pos.index, pos.frame, false);
    } else if (mode === "short") {
      const cyc = explicitCycle !== undefined ? explicitCycle : Number($("ch39-edition").value || 0);
      ch39SelectedCycle = cyc;
      populateCh39Scenes(cyc, true);
      const idx = explicitIndex !== undefined ? explicitIndex : 0;
      $("ch39-scene").value = String(idx);
      player.go(cyc, idx, explicitFrame || 0, true);
    } else {
      const cyc = explicitCycle !== undefined ? explicitCycle : Number($("ch39-edition").value || 0);
      ch39SelectedCycle = cyc;
      populateCh39Scenes(cyc, false);
      const idx = explicitIndex !== undefined ? explicitIndex : Number($("ch39-scene").value || 0);
      $("ch39-scene").value = String(idx);
      player.go(cyc, idx, explicitFrame || 0, false);
    }
  }

  function startCh39() {
    stage39.hidden = false;
    $("tm-ch39").hidden = false;
    screeningTitle.textContent = "CH 39 · STAIN 3";
    if (!CFG.stain3AssetsBase) {
      showPendingMediaSlate(stain3Screen, "CH 39 · STAIN 3");
      hudReadout.textContent = "MEDIA PENDING · SET R2_PUBLIC_BASE IN config.js";
      $("ch39-explorer-controls").hidden = true;
      return;
    }
    // Authentic broadcast default: live synchronized clock
    launchCh39Mode("live");
  }

  // ---- Open / Switch / Close Screening ------------------------------------
  function tuneChannel(ch) {
    stopAllChannels();
    activeChannel = String(ch);
    paused = false;
    setTimeMachineOpen(false);

    if (!screeningDialog.open) {
      screeningDialog.removeAttribute("data-closing");
      screeningDialog.showModal();
    }

    if (activeChannel === "23") startCh23();
    else if (activeChannel === "25") startCh25();
    else if (activeChannel === "39") startCh39();

    updateChannelButtons();
    syncPromptBackdropMotion();
    wakeHud();
  }

  function setPaused(next) {
    if (!activeChannel) return;
    paused = Boolean(next);
    if (activeChannel === "23" && ch23Instance) ch23Instance.pause(paused);
    if (activeChannel === "25" && ch25Instance) ch25Instance.pause(paused);
    if (activeChannel === "39" && ch39Instance) ch39Instance.pause(paused);
    updateChannelButtons();
    syncPromptBackdropMotion();
    wakeHud();
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (ch23Instance) ch23Instance.setMuted(muted);
    if (ch25Instance) ch25Instance.setMuted(muted);
    if (ch39Instance) ch39Instance.setMuted(muted);
    updateChannelButtons();
  }

  // ---- Notes Drawer & Accessible Tabs -------------------------------------
  const noteTabs = Array.from(notesDialog.querySelectorAll('[role="tab"]'));
  const notePanels = Array.from(notesDialog.querySelectorAll('[role="tabpanel"]'));

  function selectNoteTab(tabKey, focusTab = false) {
    let selectedTab = noteTabs.find(t => t.dataset.tab === tabKey) || noteTabs[0];
    for (const tab of noteTabs) {
      const isSelected = tab === selectedTab;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    }
    for (const panel of notePanels) {
      const isSelected = panel.id === "panel-" + selectedTab.dataset.tab;
      if (isSelected) {
        panel.removeAttribute("hidden");
        panel.tabIndex = 0;
      } else {
        panel.setAttribute("hidden", "until-found");
        panel.removeAttribute("tabindex");
      }
    }
    selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focusTab) selectedTab.focus();
  }

  for (const tab of noteTabs) {
    tab.addEventListener("click", () => selectNoteTab(tab.dataset.tab, false));
    tab.addEventListener("keydown", e => {
      const idx = noteTabs.indexOf(tab);
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % noteTabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + noteTabs.length) % noteTabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = noteTabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectNoteTab(noteTabs[nextIdx].dataset.tab, true);
      }
    });
  }

  // Sync tab selection if browser find-in-page reveals a hidden="until-found" panel
  for (const panel of notePanels) {
    panel.addEventListener("beforematch", () => {
      const key = panel.id.replace(/^panel-/, "");
      selectNoteTab(key, false);
    });
  }

  function openNotes(tabKey) {
    if (activeChannel && !paused) {
      pausedByNotes = true;
      setPaused(true);
    }
    selectNoteTab(tabKey || activeChannel || "origin", false);
    notesDialog.removeAttribute("data-closing");
    if (!notesDialog.open) notesDialog.showModal();
    syncPromptBackdropMotion();
  }

  notesDialog.addEventListener("cancel", e => {
    if (!supportsTopLayerExit()) {
      e.preventDefault();
      closeTopLayer(notesDialog);
    }
  });

  notesDialog.addEventListener("close", () => {
    notesDialog.returnValue = "";
    if (pausedByNotes) {
      pausedByNotes = false;
      if (activeChannel) setPaused(false);
    }
    syncPromptBackdropMotion();
    wakeHud();
  });

  // ---- Screening Dialog Lifecycle -----------------------------------------
  screeningDialog.addEventListener("cancel", e => {
    if (!supportsTopLayerExit()) {
      e.preventDefault();
      closeTopLayer(screeningDialog);
    }
  });

  screeningDialog.addEventListener("close", () => {
    screeningDialog.returnValue = "";
    stopAllChannels();
    activeChannel = null;
    paused = false;
    pausedByNotes = false;
    clearTimeout(hudIdleTimer);
    screeningViewport.classList.remove("hud-idle");
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    syncPromptBackdropMotion();
  });

  // ---- UI Event Wiring ----------------------------------------------------
  for (const card of document.querySelectorAll("[data-open-channel]")) {
    card.addEventListener("click", () => tuneChannel(card.getAttribute("data-open-channel")));
  }
  for (const btn of document.querySelectorAll("[data-switch-channel]")) {
    btn.addEventListener("click", () => tuneChannel(btn.getAttribute("data-switch-channel")));
  }

  $("close-screening-btn").addEventListener("click", () => closeTopLayer(screeningDialog));
  $("open-notes-btn").addEventListener("click", () => openNotes("origin"));
  $("hud-notes-btn").addEventListener("click", () => openNotes(activeChannel || "origin"));
  $("close-notes-btn").addEventListener("click", () => closeTopLayer(notesDialog));

  playPauseBtn.addEventListener("click", () => setPaused(!paused));
  muteBtn.addEventListener("click", () => setMuted(!muted));
  tmToggleBtn.addEventListener("click", () => setTimeMachineOpen(tmPanel.hidden));

  $("fullscreen-btn").addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      screeningViewport.requestFullscreen?.().catch(() => {});
    }
  });

  // CH 23 phase jump chips
  for (const chip of document.querySelectorAll("[data-ch23-phase]")) {
    chip.addEventListener("click", () => {
      if (activeChannel !== "23" || !ch23Instance) return;
      const target = chip.getAttribute("data-ch23-phase");
      const ms = target === "loop10"
        ? window.StainTimeline.LOOP_MS * 9
        : window.StainTimeline.phaseStartMs(target);
      if (ms >= 0) {
        if (paused) setPaused(false);
        ch23Instance.seek(ms);
      }
    });
  }

  // CH 25 audio mode + scrub
  for (const chip of document.querySelectorAll("[data-ch25-mode]")) {
    chip.addEventListener("click", () => {
      if (ch25Instance) ch25Instance.setMode(chip.getAttribute("data-ch25-mode"));
    });
  }
  $("ch25-scrub").addEventListener("input", () => { ch25Dragging = true; });
  $("ch25-scrub").addEventListener("change", e => {
    ch25Dragging = false;
    if (ch25Instance) ch25Instance.seek(Number(e.target.value));
  });

  // CH 39 mode, rewrite, scene, scrub, transcript
  for (const chip of document.querySelectorAll("[data-ch39-mode]")) {
    chip.addEventListener("click", () => {
      if (activeChannel !== "39" || !CFG.stain3AssetsBase) return;
      paused = false;
      updateChannelButtons();
      launchCh39Mode(chip.getAttribute("data-ch39-mode"));
    });
  }

  $("ch39-edition").addEventListener("change", e => {
    if (activeChannel !== "39") return;
    $("ch39-custom-cycle").value = "";
    const cyc = Number(e.target.value);
    const nextMode = ch39Mode === "short" ? "short" : "explorer";
    paused = false;
    updateChannelButtons();
    launchCh39Mode(nextMode, cyc, 0, 0);
  });

  $("ch39-custom-cycle").addEventListener("change", e => {
    if (activeChannel !== "39") return;
    const raw = Number(e.target.value);
    if (!Number.isInteger(raw) || raw < 0) return;
    const nextMode = ch39Mode === "short" ? "short" : "explorer";
    paused = false;
    updateChannelButtons();
    launchCh39Mode(nextMode, raw, 0, 0);
  });

  $("ch39-scene").addEventListener("change", e => {
    if (activeChannel !== "39") return;
    const idx = Number(e.target.value);
    const nextMode = ch39Mode === "short" ? "short" : "explorer";
    paused = false;
    updateChannelButtons();
    launchCh39Mode(nextMode, ch39SelectedCycle, idx, 0);
  });

  $("ch39-scrub").addEventListener("input", () => { ch39Dragging = true; });
  $("ch39-scrub").addEventListener("change", e => {
    ch39Dragging = false;
    if (activeChannel !== "39") return;
    const frame = Number(e.target.value);
    const idx = Number($("ch39-scene").value || 0);
    const nextMode = ch39Mode === "short" ? "short" : "explorer";
    paused = false;
    updateChannelButtons();
    launchCh39Mode(nextMode, ch39SelectedCycle, idx, frame);
  });

  $("ch39-words").addEventListener("change", e => {
    ch39Transcript.hidden = !e.target.checked || !ch39Transcript.textContent;
  });

  // ---- Keyboard Shortcuts -------------------------------------------------
  document.addEventListener("keydown", e => {
    if (e.target.matches("input, select, textarea")) return;
    if ($("gate-dialog").open) return;

    if (e.key === "1") { e.preventDefault(); tuneChannel("23"); }
    else if (e.key === "2") { e.preventDefault(); tuneChannel("25"); }
    else if (e.key === "3") { e.preventDefault(); tuneChannel("39"); }
    else if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      if (notesDialog.open) closeTopLayer(notesDialog);
      else openNotes(activeChannel || "origin");
    } else if (activeChannel && !notesDialog.open) {
      if (e.code === "Space" && !e.target.matches("button")) {
        e.preventDefault();
        setPaused(!paused);
      } else if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        setTimeMachineOpen(tmPanel.hidden);
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        setMuted(!muted);
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        $("fullscreen-btn").click();
      }
    }
  });

  // Pause cleanly if browser tab is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && activeChannel && !paused) {
      setPaused(true);
    }
  });

  window.addEventListener("pagehide", stopAllChannels);

  // ---- Optional Passcode Gate ---------------------------------------------
  function initGate() {
    const code = (CFG.passcode || "").trim();
    if (!code) return;
    const key = "stain.trilogy.unlocked.v1";
    try { if (sessionStorage.getItem(key) === "1") return; } catch (_) {}
    const gate = $("gate-dialog");
    gate.showModal();
    $("gate-form").addEventListener("submit", e => {
      e.preventDefault();
      if ($("gate-input").value.trim() === code) {
        try { sessionStorage.setItem(key, "1"); } catch (_) {}
        gate.close();
      } else {
        $("gate-error").textContent = "Incorrect passcode.";
        $("gate-input").select();
      }
    });
  }

  renderPromptBackdrop();
  installLightDismissFallback();
  initGate();
})();
