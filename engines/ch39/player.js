/* CH 39 — Web Gallery Player (adapted from sealed Install-07-08 player.js).
 *
 * Preserves the exact oriole-08 living-channel engine (cut.js, living.js, errand.js,
 * voice-bank.js) while adding CORS-safe cross-origin playback for R2 media hosting
 * and clean mute control for the gallery overlay. Never writes station localStorage.
 */
(function (root) {
  "use strict";
  const film = root.Stain3Cut;
  root.Stain3Player = function (screen, {manifest, assets = "/media/stain3/", changed = () => {}} = {}) {
    let active = false, ready = false, fault = "", abort, retry, watchdog;
    let audio, state, current, queued, running = true, compact = false, muted = false;
    let degraded = "";

    const status = () => ({
      active, ready, fault, ...(current && current.reel),
      caption: current?.caption || "", limited: current?.limited || degraded,
      frame: state?.frame, playing: Boolean(current && !current.video.paused),
      time: current?.video.currentTime, duration: current?.video.duration,
      muted, audio: audio?.state
    });

    function dispose(item) {
      if (!item) return;
      item.events.abort();
      item.video.muted = true;
      item.video.pause();
      item.video.removeAttribute("src");
      item.video.load();
      item.gate.remove();
    }

    function release() {
      clearTimeout(watchdog);
      clearTimeout(retry);
      abort?.abort();
      dispose(current);
      dispose(queued);
      current = queued = null;
      if (audio) { audio.close().catch(() => {}); audio = null; }
      screen.replaceChildren();
      ready = false;
    }

    function stop() {
      if (!active) return;
      active = false;
      release();
      changed(status());
    }

    function fail(error) {
      if (!active) return;
      release();
      fault = String(error.message || error);
      console.error("CH 39", error);
      const notice = document.createElement("p");
      notice.className = "stain3-fault";
      notice.textContent = error.name === "NotAllowedError" ?
        "STAIN 3 / TAP TO PLAY" : "STAIN 3 / PROJECTION UNAVAILABLE";
      screen.appendChild(notice);
      notice.onclick = () => { stop(); start(); };
      if (error.name !== "NotAllowedError") retry = setTimeout(() => { stop(); start(); }, 10000);
      changed(status());
    }

    function arm() {
      clearTimeout(watchdog);
      if (running) watchdog = setTimeout(() => fail(new Error("Film stalled")), 25000);
    }

    function after() {
      if (compact && state.index === manifest.core.length * 2 - 1) {
        return {cut: state.cut, index: film.length(manifest) - manifest.tail.length, frame: 0};
      }
      if (state.index === film.length(manifest) - 1) {
        // In non-compact full mode, advance seamlessly to next rewrite when a full 24-screen cycle finishes
        if (!compact) return film.next(manifest, state.cut, state.index);
        return {cut: state.cut, index: 0, frame: 0};
      }
      return film.next(manifest, state.cut, state.index);
    }

    function errand(item) {
      const {video, gate, reel, events} = item;
      const {sequence, wear, RATE, voice, clamp} = root.Stain3Living;
      const shots = sequence(item.position.cut, reel);
      const reduced = root.matchMedia?.("(prefers-reduced-motion: reduce)");
      const tape = wear(item.position.cut, reel);
      let timer, callback, buffer, canvas, paint, node, voiceGain, tracking, tracked = -1;
      let activeCue, mediaTime = -1, movedAt = 0, last = -1, waiting = true, disabled = false;
      let cursor = 0;

      const layer = () => {
        const el = document.createElement("canvas");
        el.hidden = true;
        el.setAttribute("aria-hidden", "true");
        Object.assign(el.style, {position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none"});
        gate.appendChild(el);
        return el;
      };

      function mix(value) {
        video.volume = value;
      }

      function silence() {
        if (node) { try { node.stop(); } catch (_) {} node.disconnect(); node = null; }
        if (voiceGain) { voiceGain.disconnect(); voiceGain = null; }
        mix(1);
      }

      function suspend() {
        waiting = true;
        clearTimeout(timer);
        if (callback != null) cancelAnimationFrame(callback);
        silence();
        last = mediaTime = -1;
      }

      function clear() {
        silence();
        canvas?.remove();
        canvas = paint = buffer = activeCue = null;
        last = -1;
        item.caption = "";
      }

      function stage(cue) {
        activeCue = cue;
        let sound = {hit: 0.5, bill: []};
        if (cue.text && root.Stain3Words && audio?.state === "running") {
          try {
            sound = voice(cue);
            buffer = audio.createBuffer(1, sound.samples.length, RATE);
            buffer.copyToChannel(sound.samples, 0);
          } catch (_) { item.limited = "Recorded words unavailable"; buffer = null; }
        } else if (cue.text) item.limited = "Recorded words unavailable";
        canvas = layer();
        paint = root.Stain3Errand(canvas, cue, sound);
      }

      function track() {
        if (events.signal.aborted || disabled || video.paused || waiting || video.seeking || !running) return;
        try {
          const t = video.currentTime, frame = Math.floor(t * 24);
          while (cursor < shots.length && frame >= shots[cursor].end) {
            if (activeCue) clear();
            cursor++;
          }
          const cue = shots[cursor];
          const aging = tape && !reduced?.matches && frame < tape.end;
          if (aging && frame >= tape.start) {
            if (!tracking) {
              tracking = layer();
              tracking.width = 480; tracking.height = 360;
              tracking.style.zIndex = "1";
            }
            if (tracked !== frame) {
              root.Stain3Tracking(tracking, video, tape, frame);
              tracking.hidden = false;
              tracked = frame;
            }
          } else if (tracking) { tracking.remove(); tracking = null; tracked = -1; }

          const first = cue ? cue.start / 24 : Infinity;
          const wake = Math.min(first, aging ? tape.start / 24 : Infinity);
          if (!Number.isFinite(wake)) return;
          if (wake - t > 0.32) {
            timer = setTimeout(track, (wake - t - 0.26) * 1000);
            return;
          }
          if (cue && first - t <= 0.26) {
            if (!activeCue) stage(cue);
            if (buffer && t >= first && audio?.state === "running") {
              const now = audio.currentTime, live = video.currentTime;
              if (live !== mediaTime) { mediaTime = live; movedAt = now; }
              if (now - movedAt > 0.12) {
                if (node) { silence(); last = -1; }
              } else if (!node && live >= first && live < cue.end / 24) {
                node = audio.createBufferSource();
                node.buffer = buffer;
                voiceGain = audio.createGain();
                voiceGain.gain.value = muted ? 0 : 1;
                node.connect(voiceGain);
                voiceGain.connect(audio.destination);
                node.start(now, live - first);
              }
            }
            if (voiceGain) voiceGain.gain.value = muted ? 0 : 1;
            if (frame >= cue.start && last !== frame) {
              paint(frame);
              canvas.hidden = false;
              last = frame;
              if (cue.text) {
                item.caption = cue.actor + " · " + cue.text;
                if (node) mix(1 - 0.68 * clamp(Math.min(frame - cue.start + 1, cue.end - frame) / 2));
              }
            }
          }
          callback = requestAnimationFrame(track);
        } catch (error) {
          disabled = true; suspend(); clear(); tracking?.remove();
          item.limited = String(error.message || error);
          console.warn("CH 39 / continuing with film", error);
        }
      }

      function resume() {
        if (!waiting) return;
        suspend(); waiting = false; track();
      }
      for (const name of ["waiting", "pause", "seeking", "emptied"]) {
        video.addEventListener(name, suspend, {signal: events.signal});
      }
      video.addEventListener("playing", resume, {signal: events.signal});
      events.signal.addEventListener("abort", () => { suspend(); clear(); tracking?.remove(); }, {once: true});
    }

    function prepare(position) {
      const reel = film.at(manifest, position.cut, position.index);
      const gate = document.createElement("div");
      gate.className = "stain3-print";
      if (reel.depth) {
        const d = reel.depth / film.DEPTH;
        gate.classList.add("projected");
        gate.style.setProperty("--angle", (0.14 + 1.15 * d) + "deg");
        gate.style.setProperty("--aperture", String(0.987 - 0.046 * d));
        gate.style.setProperty("--contrast", String(0.992 - 0.047 * d));
        gate.style.setProperty("--saturation", String(0.986 - 0.069 * d));
        gate.style.setProperty("--scatter", String(0.35 + 0.65 * d));
      }
      const video = document.createElement("video");
      video.crossOrigin = "anonymous";
      video.disablePictureInPicture = true;
      video.disableRemotePlayback = true;
      video.playsInline = true;
      video.muted = true;
      video.preload = "auto";
      gate.appendChild(video);
      video.src = assets + reel.file;
      return {video, gate, reel, position, events: new AbortController()};
    }

    function play(item) {
      if (item !== current || !running) return;
      arm();
      item.video.play().catch(error => {
        if (item === current && running) fail(error);
      });
    }

    function project(item) {
      const previous = current;
      current = item;
      queued = null;
      const {video, gate, reel, events} = item;
      const listen = (name, fn, opts) => video.addEventListener(name, fn, {signal: events.signal, ...opts});
      const startFrameSec = state.frame / manifest.fps;
      let observed = false, started = false, lastTime = startFrameSec;

      function sample(ended) {
        if (!active || item !== current || document.hidden || !running || !started) return;
        const t = video.currentTime;
        if (t > lastTime) { lastTime = t; arm(); }
        try {
          if (ended) {
            state = queued?.position || after();
            project(queued || prepare(state));
            return;
          }
          state.frame = Math.max(0, Math.min(reel.frames - 1, Math.floor(t * manifest.fps)));
          if (!queued && Number.isFinite(video.duration) && video.duration - t < 8) {
            queued = prepare(after());
          }
          changed(status());
        } catch (error) { fail(error); }
      }

      function begin() {
        if (item !== current || started) return;
        started = true;
        function firstPicture() {
          if (item !== current || document.hidden) return;
          observed = ready = true;
          fault = "";
          arm();
          changed(status());
        }
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(firstPicture);
        else listen("playing", firstPicture);
        listen("timeupdate", () => sample(false));
        listen("ended", () => sample(true));
        if (Number.isFinite(video.duration) && video.duration - startFrameSec < 8) {
          queued = prepare(after());
        }
        play(item);
      }

      function loaded() {
        if (startFrameSec > 0.02) {
          listen("seeked", begin, {once: true});
          video.currentTime = startFrameSec;
        } else {
          begin();
        }
      }

      dispose(previous);
      screen.replaceChildren(gate);
      video.muted = muted;
      arm();
      const broken = () => fail(new Error("Cannot decode " + reel.file));
      listen("error", broken);

      if (reel.cycle && manifest.edition === film.DIRECTOR && root.Stain3Living && root.Stain3Errand) {
        try { errand(item); } catch (_) { item.limited = "Using the 07 print"; }
      }
      if (video.error) broken();
      else if (video.readyState >= 1) loaded();
      else listen("loadedmetadata", loaded);
    }

    async function start() {
      if (active) return;
      active = true;
      fault = "";
      running = true;
      const request = abort = new AbortController();
      arm();
      try {
        film.validate(manifest);
        try {
          audio = new AudioContext({sampleRate: 48000, latencyHint: "interactive"});
          await audio.resume();
        } catch (_) {
          audio?.close().catch(() => {});
          audio = null;
          degraded = "Using native film audio";
        }
        if (request.signal.aborted) return;
        if (!state) state = {cut: film.decide(manifest, 0), index: 0, frame: 0};
        project(prepare(state));
      } catch (error) {
        if (!request.signal.aborted) fail(error);
      }
    }

    return {
      start,
      stop,
      status,
      go(cycle, index, frame = 0, review = false) {
        const cut = film.decide(manifest, cycle);
        const reel = film.at(manifest, cut, index);
        const clampedFrame = Math.max(0, Math.min(reel.frames - 1, Math.floor(frame)));
        compact = Boolean(review);
        running = true;
        state = {cut, index, frame: clampedFrame};
        if (!active || fault) { stop(); start(); }
        else {
          dispose(queued);
          try { project(prepare(state)); } catch (error) { fail(error); }
        }
      },
      pause(shouldPause) {
        running = !shouldPause;
        clearTimeout(watchdog);
        if (!current) return;
        if (shouldPause) current.video.pause();
        else play(current);
        changed(status());
      },
      setMuted(shouldMute) {
        muted = Boolean(shouldMute);
        if (current) current.video.muted = muted;
        changed(status());
      }
    };
  };
})(globalThis);
