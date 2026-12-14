/* STAIN TV / CH 23 — gallery broadcast driver.
 *
 * Adapted directly from MADRiD TV's stain-tv.js with Time Machine seek(ms),
 * pause/resume, mute, and clean audio teardown for web gallery presentation.
 */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  var BEARS = [
    { x: 80, y: 40, scale: 1 },
    { x: 270, y: 70, scale: 0.85 },
    { x: 440, y: 120, scale: 0.58 },
    { x: 560, y: 135, scale: 0.52 },
    { x: 680, y: 90, scale: 0.72 }
  ];

  var HEAD = { cx: 85, cy: 78, r: 54 };
  var EARS = [{ cx: 48, cy: 38, r: 23 }, { cx: 122, cy: 38, r: 23 }];
  var EYES = [{ cx: 68, cy: 70, r: 4 }, { cx: 102, cy: 70, r: 4 }];
  var MOUTH = "M70 95 Q85 106 100 95";
  var BODY = "M85 132 L85 240 M85 158 L28 205 M85 158 L142 205 " +
             "M85 240 L42 302 M85 240 L128 302";
  var CHANNELS = [
    "M85 132 L85 240",
    "M85 158 L28 205",
    "M85 158 L142 205",
    "M85 240 L42 302",
    "M85 240 L128 302"
  ];

  function el(name, attributes) {
    var node = document.createElementNS(SVG_NS, name);
    for (var key in attributes) {
      if (Object.prototype.hasOwnProperty.call(attributes, key)) {
        node.setAttribute(key, attributes[key]);
      }
    }
    return node;
  }

  function StainTV(root, options) {
    options = options || {};
    this.root = root;
    this.onUpdate = typeof options.onUpdate === "function" ? options.onUpdate : function () {};
    this.stage = root.querySelector(".stain-stage");
    this.card = root.querySelector(".stain-card");
    this.evidence = root.querySelector(".stain-evidence");
    this.anvil = root.querySelector(".stain-anvil");
    this.wash = root.querySelector(".stain-wash");
    this.audio = new global.StainAudio();
    this.timeline = global.StainTimeline;
    this.bears = [];
    this.running = false;
    this.paused = false;
    this.muted = false;
    this.startedAt = 0;
    this.pausedElapsed = 0;
    this.frame = null;
    this.lastPhase = "";
    this.lastLoopIndex = -1;
    this.shepardLayers = 0;
    this.lastMarchBeat = -1;
    this.lastHorrorBar = -1;
    this.lastReportAt = 0;
    this._build();
  }

  StainTV.prototype._build = function () {
    if (!this.stage || this.stage.querySelector("svg")) { return; }
    var svg = el("svg", {
      viewBox: "0 0 900 330",
      class: "stain-bears",
      role: "img",
      "aria-label": "A family of stick figure bears"
    });
    var defs = el("defs", {});
    var corrupt = el("filter", {
      id: "stain-corrupt", x: "-20%", y: "-20%", width: "140%", height: "140%"
    });
    corrupt.appendChild(el("feTurbulence", {
      type: "fractalNoise", baseFrequency: ".018 .11", numOctaves: "2", seed: "23", result: "rot"
    }));
    corrupt.appendChild(el("feDisplacementMap", {
      "in": "SourceGraphic", in2: "rot", scale: "11", xChannelSelector: "R", yChannelSelector: "B"
    }));
    defs.appendChild(corrupt);
    svg.appendChild(defs);

    for (var i = 0; i < BEARS.length; i += 1) {
      var bear = BEARS[i];
      var group = el("g", {
        class: "stain-bear",
        transform: "translate(" + bear.x + " " + bear.y + ") scale(" + bear.scale + ")"
      });

      var clipId = "stain-head-" + i;
      var clip = el("clipPath", { id: clipId });
      clip.appendChild(el("circle", { cx: HEAD.cx, cy: HEAD.cy, r: HEAD.r }));
      defs.appendChild(clip);

      var flesh = el("g", { class: "stain-flesh", "clip-path": "url(#" + clipId + ")" });
      flesh.appendChild(el("ellipse", {
        class: "stain-flesh-mass stain-flesh-left",
        cx: HEAD.cx, cy: HEAD.cy, rx: 46, ry: 54
      }));
      flesh.appendChild(el("ellipse", {
        class: "stain-flesh-mass stain-flesh-right",
        cx: HEAD.cx, cy: HEAD.cy, rx: 46, ry: 54
      }));
      var veins = el("g", { class: "stain-veins" });
      veins.appendChild(el("path", { d: "M38 54 Q65 63 82 102 M132 51 Q106 64 88 105" }));
      veins.appendChild(el("path", { d: "M47 88 Q69 78 82 45 M123 90 Q101 78 88 44" }));
      veins.appendChild(el("path", { d: "M58 112 Q74 92 85 77 Q96 92 114 112" }));
      flesh.appendChild(veins);

      var budEyes = el("g", { class: "stain-bud-eyes" });
      budEyes.appendChild(el("circle", { cx: 61, cy: 61, r: 7 }));
      budEyes.appendChild(el("circle", { cx: 109, cy: 61, r: 7 }));
      budEyes.appendChild(el("circle", { cx: 85, cy: 50, r: 6 }));
      budEyes.appendChild(el("circle", { cx: 68, cy: 84, r: 5 }));
      budEyes.appendChild(el("circle", { cx: 102, cy: 84, r: 5 }));
      flesh.appendChild(budEyes);

      flesh.appendChild(el("ellipse", { class: "stain-socket", cx: 68, cy: 70, rx: 11, ry: 13 }));
      flesh.appendChild(el("ellipse", { class: "stain-socket", cx: 102, cy: 70, rx: 11, ry: 13 }));
      flesh.appendChild(el("ellipse", { class: "stain-maw", cx: 85, cy: 101, rx: 22, ry: 15 }));

      var teeth = el("g", { class: "stain-teeth" });
      teeth.appendChild(el("path", { d: "M68 91 L73 102 L78 91 M80 91 L85 104 L90 91 M92 91 L97 102 L102 91" }));
      teeth.appendChild(el("path", { d: "M70 112 L75 102 L80 112 M83 113 L88 103 L93 113 M95 112 L100 103 L103 112" }));
      flesh.appendChild(teeth);
      group.appendChild(flesh);

      var anatomy = el("g", { class: "stain-anatomy" });
      anatomy.appendChild(el("path", { d: "M85 132 L85 240 M66 152 L104 152 M62 172 L108 172 M67 192 L103 192 M72 212 L98 212" }));
      anatomy.appendChild(el("circle", { cx: 85, cy: 146, r: 8 }));
      anatomy.appendChild(el("circle", { cx: 85, cy: 238, r: 10 }));
      group.appendChild(anatomy);

      var lines = el("g", { class: "stain-lines" });
      lines.appendChild(el("circle", { cx: HEAD.cx, cy: HEAD.cy, r: HEAD.r }));
      for (var e = 0; e < EARS.length; e += 1) {
        lines.appendChild(el("circle", { cx: EARS[e].cx, cy: EARS[e].cy, r: EARS[e].r }));
      }
      lines.appendChild(el("path", { d: BODY }));
      lines.appendChild(el("path", { class: "stain-smile", d: MOUTH }));
      group.appendChild(lines);

      var pupils = el("g", { class: "stain-pupils" });
      for (var p = 0; p < EYES.length; p += 1) {
        pupils.appendChild(el("circle", { cx: EYES[p].cx, cy: EYES[p].cy, r: EYES[p].r }));
      }
      group.appendChild(pupils);

      var tracks = el("g", { class: "stain-tracks" });
      var crawlers = [];
      for (var c = 0; c < CHANNELS.length; c += 1) {
        var track = el("path", { class: "stain-track", d: CHANNELS[c] });
        var blob = el("circle", { class: "stain-crawler", cx: 85, cy: 132, r: 0 });
        tracks.appendChild(track);
        tracks.appendChild(blob);
        crawlers.push({ track: track, blob: blob, offset: c * 0.17, rate: 0.6 + c * 0.13 });
      }
      var jaw = el("circle", { class: "stain-crawler stain-crawler-jaw", cx: 85, cy: 120, r: 0 });
      tracks.appendChild(jaw);
      group.appendChild(tracks);

      svg.appendChild(group);
      this.bears.push({ group: group, crawlers: crawlers, jaw: jaw, index: i });
    }
    this.stage.appendChild(svg);
  };

  StainTV.prototype._restartCardAnimation = function () {
    if (!this.card) { return; }
    var clone = this.card.cloneNode(true);
    this.card.parentNode.replaceChild(clone, this.card);
    this.card = clone;
  };

  StainTV.prototype._applyMute = function () {
    if (!this.audio.master || !this.audio.ctx) { return; }
    var at = this.audio.ctx.currentTime;
    this.audio.master.gain.cancelScheduledValues(at);
    this.audio.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.78, at, 0.02);
  };

  StainTV.prototype.setMuted = function (muted) {
    this.muted = Boolean(muted);
    this._applyMute();
  };

  StainTV.prototype.start = function (startMs) {
    var offset = Math.max(0, startMs || 0);
    if (this.running) {
      this.seek(offset);
      return;
    }
    this.running = true;
    this.paused = false;
    this.startedAt = Date.now() - offset;
    this.pausedElapsed = offset;
    this.lastPhase = "";
    this.lastLoopIndex = -1;
    this.shepardLayers = 0;
    this.lastMarchBeat = -1;
    this.lastHorrorBar = -1;
    this.audio.ready();
    this.audio.unsilence();
    this._applyMute();
    this.root.classList.add("is-live");
    this.root.classList.remove("is-paused");
    this._restartCardAnimation();
    this._tick();
  };

  StainTV.prototype.seek = function (elapsedMs) {
    var clamped = Math.max(0, elapsedMs % this.timeline.TOTAL_MS);
    this.audio.stop();
    this.audio.ready();
    this.audio.unsilence();
    this._applyMute();
    this.startedAt = Date.now() - clamped;
    this.pausedElapsed = clamped;
    this.lastPhase = "";
    this.lastLoopIndex = -1;
    this.shepardLayers = 0;
    this.lastMarchBeat = -1;
    this.lastHorrorBar = -1;
    var at = this.timeline.phaseAt(clamped);
    if (at.phase === "loop") {
      this._restartCardAnimation();
    } else if (at.phase === "flesh" || at.phase === "fill" || at.phase === "anvil") {
      // Ensure the Shepard descent is running when jumping directly past bleed.
      var ctx = this.audio.ctx;
      if (ctx) {
        var now = ctx.currentTime;
        var shepard = this.audio.createShepard();
        shepard.start(now);
        shepard.addLayer(now, 0);
        shepard.swell(now, 2, 0.5);
        this.shepardLayers = 1;
      }
    }
    this.step(clamped);
    this._report(at, true);
  };

  StainTV.prototype.pause = function (shouldPause) {
    if (!this.running) { return; }
    var next = Boolean(shouldPause);
    if (next === this.paused) { return; }
    this.paused = next;
    if (this.paused) {
      this.pausedElapsed = Date.now() - this.startedAt;
      if (this.frame) { global.cancelAnimationFrame(this.frame); this.frame = null; }
      if (this.audio.ctx && this.audio.ctx.state === "running") {
        this.audio.ctx.suspend().catch(function () {});
      }
      this.root.classList.add("is-paused");
    } else {
      this.startedAt = Date.now() - this.pausedElapsed;
      if (this.audio.ctx && this.audio.ctx.state === "suspended") {
        this.audio.ctx.resume().catch(function () {});
      }
      this.root.classList.remove("is-paused");
      this._tick();
    }
    this._report(this.timeline.phaseAt(this.pausedElapsed), true);
  };

  StainTV.prototype.stop = function () {
    if (!this.running) { return; }
    this.running = false;
    this.paused = false;
    if (this.frame) { global.cancelAnimationFrame(this.frame); this.frame = null; }
    this.audio.stop();
    if (this.audio.ctx) {
      this.audio.ctx.close().catch(function () {});
      this.audio.ctx = null;
      this.audio.master = null;
      this.audio.reverb = null;
      this.audio.limiter = null;
      this.audio.shepard = null;
    }
    this.root.classList.remove("is-live", "is-paused");
    this.root.setAttribute("data-phase", "loop");
    this.root.removeAttribute("data-march");
    this._paint(0, 0, 0, 0);
  };

  StainTV.prototype._tick = function () {
    if (!this.running || this.paused) { return; }
    var self = this;
    this.frame = global.requestAnimationFrame(function () { self._tick(); });
    this.step(Date.now() - this.startedAt);
  };

  StainTV.prototype.step = function (elapsedMs) {
    try {
      var at = this.timeline.phaseAt(elapsedMs);
      this._applyPhase(at);
      this._report(at, false);
    } catch (error) {
      if (global.console && global.console.error) {
        global.console.error("[stain] frame failed", error);
      }
    }
  };

  StainTV.prototype._report = function (at, force) {
    var now = Date.now();
    if (!force && now - this.lastReportAt < 180) { return; }
    this.lastReportAt = now;
    this.onUpdate({
      phase: at.phase,
      progress: at.progress,
      loopIndex: at.loopIndex,
      elapsedMs: at.elapsedMs % this.timeline.TOTAL_MS,
      totalMs: this.timeline.TOTAL_MS,
      paused: this.paused,
      muted: this.muted
    });
  };

  StainTV.prototype._applyPhase = function (at) {
    var ctx = this.audio.ctx;
    var now = ctx ? ctx.currentTime : 0;

    if (at.phase !== this.lastPhase) {
      this.root.setAttribute("data-phase", at.phase);
      this._enterPhase(at, now);
      this.lastPhase = at.phase;
    }

    if (at.phase === "loop") {
      if (at.loopIndex !== this.lastLoopIndex) {
        this.lastLoopIndex = at.loopIndex;
        var intoLoopSec = (at.intoPhaseMs % this.timeline.LOOP_MS) / 1000;
        var delay = Math.max(0.05, 9.2 - intoLoopSec);
        this.audio.sadHorn(now + delay, { level: 0.5 });
      }
      this._paint(0, 0, 0, 0);
      return;
    }
    this.lastLoopIndex = -1;

    var red = 0, flesh = 0, approach = 0, wash = 0;
    if (at.phase === "bleed") {
      red = at.progress * 0.45;
      approach = at.progress * 0.12;
    } else if (at.phase === "flesh") {
      red = 0.45 + at.progress * 0.3;
      flesh = at.progress;
      approach = 0.12 + at.progress * 0.3;
      this._growShepard(at, now, 6);
    } else if (at.phase === "fill") {
      red = 0.75 + at.progress * 0.25;
      flesh = 1;
      approach = 0.42 + at.progress * 0.58;
      this._growShepard(at, now, 9);
    } else if (at.phase === "anvil") {
      red = 1;
      flesh = 1;
      approach = 1;
    } else if (at.phase === "chorus") {
      red = Math.max(0, 1 - at.progress * 1.15);
      flesh = Math.max(0, 1 - at.progress * 1.4);
      approach = Math.max(0, 1 - at.progress);
      wash = at.progress;
    } else if (at.phase === "evidence") {
      wash = 1;
    }
    this._paint(red, flesh, approach, wash);
    if (flesh > 0) { this._crawl(at, flesh); }
    if (red > 0) { this._vogue(at, red, flesh, now); }
  };

  StainTV.prototype._enterPhase = function (at, now) {
    if (at.phase === "bleed") {
      var shepard = this.audio.createShepard();
      shepard.start(now);
      shepard.addLayer(now, 0);
      shepard.swell(now, 8, 0.5);
      this.audio.horrorHorn(now + 0.15, 0.32, 0);
      this.shepardLayers = 1;
    } else if (at.phase === "anvil") {
      var impact = now + 3.9;
      if (this.audio.shepard) { this.audio.shepard.kill(impact); }
      this.root.style.setProperty("--stain-anvil-delay", "0s");
    } else if (at.phase === "chorus") {
      this.audio.fartChorus(now, 34);
    } else if (at.phase === "evidence") {
      this.audio.silence(now);
    } else if (at.phase === "loop") {
      this.audio.stop();
      if (!this.muted) { this.audio.unsilence(); }
      this.shepardLayers = 0;
    }
  };

  StainTV.prototype._growShepard = function (at, now, target) {
    if (!this.audio.shepard) { return; }
    var want = Math.min(target, 1 + Math.floor(at.progress * target));
    while (this.shepardLayers < want) {
      this.audio.shepard.addLayer(now, this.shepardLayers);
      this.shepardLayers += 1;
    }
  };

  StainTV.prototype._paint = function (red, flesh, approach, wash) {
    var style = this.root.style;
    style.setProperty("--stain-red", red.toFixed(3));
    style.setProperty("--stain-flesh", flesh.toFixed(3));
    style.setProperty("--stain-approach", approach.toFixed(3));
    style.setProperty("--stain-wash", wash.toFixed(3));
  };

  StainTV.prototype._vogue = function (at, red, flesh, now) {
    var beat = Math.floor(at.elapsedMs / 430);
    var impact = Math.min(1, red * 0.72 + flesh * 0.48);
    if (beat !== this.lastMarchBeat) {
      this.audio.marchArmy(now, impact, beat);
      this.lastMarchBeat = beat;
      this.root.setAttribute("data-march", String(beat % 2));
    }
    var horrorBar = Math.floor(beat / 8);
    if (horrorBar !== this.lastHorrorBar) {
      this.audio.horrorHorn(now + 0.03, impact, horrorBar);
      this.lastHorrorBar = horrorBar;
    }
    for (var i = 0; i < this.bears.length; i += 1) {
      var bear = this.bears[i];
      var step = (beat + i * 2) % 4;
      var tilt = [-8 - flesh * 5, 5 + flesh * 4, -4 - flesh * 3, 10 + flesh * 6][step];
      var lift = [0, -7 - flesh * 5, 4 + flesh * 3, -10 - flesh * 7][step];
      var base = BEARS[i];
      bear.group.setAttribute(
        "transform",
        "translate(" + base.x + " " + (base.y + lift) + ") " +
        "scale(" + base.scale + ") rotate(" + tilt + " 85 160)"
      );
    }
  };

  StainTV.prototype._crawl = function (at, flesh) {
    var seconds = at.elapsedMs / 1000;
    for (var i = 0; i < this.bears.length; i += 1) {
      var bear = this.bears[i];
      for (var c = 0; c < bear.crawlers.length; c += 1) {
        var crawler = bear.crawlers[c];
        var track = crawler.track;
        var total = track.getTotalLength ? track.getTotalLength() : 0;
        if (!total) { continue; }
        var t = (seconds * crawler.rate + crawler.offset + i * 0.31) % 1;
        var point = track.getPointAtLength(t * total);
        crawler.blob.setAttribute("cx", point.x);
        crawler.blob.setAttribute("cy", point.y);
        crawler.blob.setAttribute("r", (3 + 3 * flesh).toFixed(2));
      }
      var sprout = Math.max(0, flesh - 0.55) / 0.45;
      bear.jaw.setAttribute("r", (sprout * 9).toFixed(2));
      bear.jaw.setAttribute("cy", (120 + sprout * 26).toFixed(2));
    }
  };

  global.StainTV = StainTV;
})(typeof window === "undefined" ? this : window);
