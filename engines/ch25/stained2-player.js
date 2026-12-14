/* STAINED 2 / CH 25 — 4-channel interactive Web Audio player.
 *
 * Adapted from MADRiD TV's tv-stained2.js:
 *   - 4.0-channel AAC split: ch0/ch1 stereo score+Foley, ch2 MADRiD (-0.45 pan), ch3 Jeremy (+0.45 pan)
 *   - CORS-safe (`crossOrigin = "anonymous"`) for cross-origin R2 hosting
 *   - Clean teardown, mute, pause/resume, and scrub support
 */
(function (global) {
  "use strict";

  global.createStained2Player = function (container, options) {
    options = options || {};
    var src = options.src || "/media/stained2/stained2-narrated-v1.mp4";
    var onUpdate = typeof options.onUpdate === "function" ? options.onUpdate : function () {};

    var video = null;
    var faultEl = null;
    var context = null;
    var source = null;
    var masterGain = null;
    var scoreGain = null;
    var voiceGains = [];
    var mode = "both";
    var muted = false;
    var active = false;
    var downmixedNotice = "";
    var tickTimer = null;

    function applyGains() {
      if (!context || !masterGain) { return; }
      var t = context.currentTime;
      masterGain.gain.setTargetAtTime(muted ? 0 : 1, t, 0.015);
      if (scoreGain) {
        scoreGain.gain.setTargetAtTime(active ? 1 : 0, t, 0.015);
      }
      voiceGains.forEach(function (gain, idx) {
        var on = active && (mode === "both" || mode === (idx === 0 ? "madrid" : "jeremy"));
        gain.gain.setTargetAtTime(on ? 1 : 0, t, 0.015);
      });
    }

    function showFault(message) {
      if (!faultEl) { return; }
      faultEl.hidden = !message;
      faultEl.textContent = message || "";
    }

    function report() {
      onUpdate({
        active: active,
        paused: !video || video.paused,
        muted: muted,
        mode: mode,
        time: video ? video.currentTime : 0,
        duration: video && Number.isFinite(video.duration) ? video.duration : 120,
        notice: downmixedNotice
      });
    }

    function prepareAudio() {
      if (context || !video) { return; }
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      context = new AudioCtx({ sampleRate: 48000 });
      source = context.createMediaElementSource(video);
      masterGain = context.createGain();
      masterGain.connect(context.destination);

      var split = context.createChannelSplitter(4);
      split.channelInterpretation = "discrete";
      source.connect(split);

      var score = context.createChannelMerger(2);
      split.connect(score, 0, 0);
      split.connect(score, 1, 1);
      scoreGain = context.createGain();
      score.connect(scoreGain).connect(masterGain);

      voiceGains = [];
      [-0.45, 0.45].forEach(function (pan, idx) {
        var gain = context.createGain();
        var panner = context.createStereoPanner();
        panner.pan.value = pan;
        split.connect(gain, idx + 2);
        gain.connect(panner).connect(masterGain);
        voiceGains.push(gain);
      });

      applyGains();
    }

    function start() {
      if (active) { return; }
      active = true;
      downmixedNotice = "";
      container.replaceChildren();

      video = document.createElement("video");
      video.className = "ch25-video";
      video.crossOrigin = "anonymous";
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("aria-label", "Stained 2 — two minute looping film");
      video.src = src;

      faultEl = document.createElement("p");
      faultEl.className = "stage-fault";
      faultEl.hidden = true;

      container.appendChild(video);
      container.appendChild(faultEl);

      video.addEventListener("error", function () {
        showFault("STAINED 2 / VIDEO UNAVAILABLE");
        report();
      });
      video.addEventListener("playing", function () {
        showFault("");
        report();
      });
      video.addEventListener("timeupdate", report);
      video.addEventListener("loadedmetadata", report);

      try {
        prepareAudio();
        context.resume().then(function () {
          if (active && video) { return video.play(); }
        }).catch(function (err) {
          if (active && err && err.name !== "AbortError") {
            showFault("STAINED 2 / TAP PLAY TO START");
          }
          report();
        });
      } catch (err) {
        // Fallback to native element audio if Web Audio graph is blocked
        downmixedNotice = "Playing native film audio";
        video.muted = muted;
        video.play().catch(function () {
          showFault("STAINED 2 / TAP PLAY TO START");
        });
      }

      tickTimer = global.setInterval(report, 250);
      report();
    }

    function stop() {
      if (!active) { return; }
      active = false;
      if (tickTimer) { global.clearInterval(tickTimer); tickTimer = null; }
      if (video) {
        video.pause();
        video.muted = true;
        video.removeAttribute("src");
        video.load();
      }
      if (source) { try { source.disconnect(); } catch (_) {} source = null; }
      if (context) { context.close().catch(function () {}); context = null; }
      masterGain = null;
      scoreGain = null;
      voiceGains = [];
      container.replaceChildren();
      video = null;
      faultEl = null;
    }

    function setMode(next) {
      mode = ["both", "madrid", "jeremy"].indexOf(next) >= 0 ? next : "both";
      applyGains();
      report();
    }

    function pause(shouldPause) {
      if (!video || !active) { return; }
      if (shouldPause) {
        video.pause();
      } else {
        if (context && context.state === "suspended") { context.resume().catch(function () {}); }
        video.play().catch(function () {});
      }
      report();
    }

    function seek(seconds) {
      if (!video || !active) { return; }
      var dur = Number.isFinite(video.duration) ? video.duration : 120;
      video.currentTime = Math.max(0, Math.min(dur - 0.1, seconds));
      report();
    }

    function setMuted(next) {
      muted = Boolean(next);
      if (masterGain && context) {
        applyGains();
      } else if (video) {
        video.muted = muted;
      }
      report();
    }

    return {
      start: start,
      stop: stop,
      pause: pause,
      seek: seek,
      setMode: setMode,
      setMuted: setMuted
    };
  };
})(typeof window === "undefined" ? this : window);
