/* 07 negative, 08 screening. One repeatable family history per cut.
 * No playback clock, renderer or station storage lives in the story model. */
(function (root) {
  "use strict";
  const DEPTH = 24;
  const DIRECTOR = "20261211-oriole-07-thread";
  const SLOT = "madrid.stain3.earned.v1";
  const SCENES = ["opening", "field", "talk", "ride", "cinema", "end", "home", "sane"];
  const validFile = name => typeof name === "string" && /^[a-z\d_-]+\.mp4$/i.test(name);
  // Exact reel lengths and commentary ownership are part of the edition.
  const clocks = [[3240,3114,3121],[2592,2592,2592],[1069,1055,1041],[994,994,994],
    [735,738,739],[3746],[2876,2905,2817],[618,677,668]];
  const levels = [[2,5],[6,15],[16,17],[18,20],[21,24]];
  function validate(manifest) {
    const {fps, edition, core, tail} = manifest;
    if (fps !== 24 || !edition || typeof edition !== "string" || !Array.isArray(core) ||
        !Array.isArray(tail) || core.length !== 5 || tail.length !== 3) {
      throw new Error("Invalid STAIN 3 edition");
    }
    for (const [i, scene] of [...core, ...tail].entries()) {
      if (scene.id !== SCENES[i] || !Array.isArray(scene.choices) || !scene.choices.length) {
        throw new Error("Missing scene " + SCENES[i]);
      }
      if (edition === DIRECTOR && (scene.choices.length !== (scene.id === "end" ? 1 : 3) ||
          (scene.id === "end" && scene.choices[0].frames !== 3746) ||
          (scene.id === "field" && scene.choices.some(o => o.frames !== 2592)))) {
        throw new Error("Incorrect director’s print for " + scene.id);
      }
      for (const [version, option] of scene.choices.entries()) {
        if (edition === DIRECTOR) {
          const name = scene.id + version;
          if (option.frames !== clocks[i][version] || option.file !== name + ".mp4" ||
              (i === 0 && option.nested !== "nested" + version + ".mp4")) {
            throw new Error("Wrong edition clock or camera roll for " + name);
          }
          if (i < core.length) {
            const [from, to] = levels[i];
            const map = option.screens;
            if (!map || Object.keys(map).length !== to - from + 2 || map[1] !== "first" + option.file) {
              throw new Error("Missing first screen or conversation for " + name);
            }
            for (let depth = from; depth <= to; depth++) {
              if (map[depth] !== "d" + String(depth).padStart(2, "0") + option.file) {
                throw new Error("Wrong conversation at screen " + depth);
              }
            }
          } else if (option.screens) throw new Error("The ending has no projection");
        }
        if (!validFile(option.file) || (i === 0 && !validFile(option.nested)) ||
            !Number.isSafeInteger(option.frames) || option.frames < 1) {
          throw new Error("Invalid print for " + scene.id);
        }
      }
    }
    return manifest;
  }

  // 0 = original, 1 = save Sister a seat, 2 = Papa needs company.
  // A tiny conditional story model. The children can leave a trail for one
  // another even on a night when the person afraid to go alone is Papa.
  function decide(manifest, cycle) {
    if (!Number.isSafeInteger(cycle) || cycle < 0) throw new Error("Invalid screening");
    const scenes = [...manifest.core, ...manifest.tail];
    const picks = Object.create(null);
    let seed = (cycle ^ 0x9e3779b9) >>> 0;
    function draw(weights) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      let ticket = (seed / 4294967296) * weights.reduce((a, b) => a + b, 0);
      return weights.findIndex(weight => (ticket -= weight) < 0);
    }
    const lead = !cycle ? 0 : cycle % 2 ? 1 : 2;
    const follow = (motive, weight) => draw([0, motive === 1 ? weight : 1, motive === 2 ? weight : 1]);
    // Grow from two linked changes to a fully rewritten cut. Later screenings
    // can diverge at the clearing, the ride or the computer's misremembering.
    for (const {id, choices} of scenes) {
      let role = 0;
      if (cycle && id !== "end") {
        switch (id) {
          case "opening": case "home": role = lead; break;
          case "field": role = cycle === 2 ? 0 : cycle < 4 ? lead : follow(lead, 3); break;
          case "talk": role = cycle < 4 ? lead : follow(picks.field, 4); break;
          case "ride": role = cycle < 2 ? 0 : cycle < 4 ? lead : follow(picks.talk, 3); break;
          case "cinema": role = picks.ride; break;
          case "sane": role = cycle < 2 ? 0 : cycle < 4 ? lead : follow(picks.home, 1); break;
        }
      }
      // Some sequences (the return to the first screen in particular) have
      // just one master and no alternative performance.
      picks[id] = Math.min(choices.length - 1, role);
    }
    // The cut persists one compact score seed. Its director never uses wall
    // time, recursion depth, playback position or browser randomness.
    const scoreSeed = (Math.imul(cycle, 0x85ebca6b) ^ Math.floor(cycle / 4294967296) ^ 0x396135) >>> 0;
    return Object.freeze({cycle, seed: scoreSeed, picks: Object.freeze(picks)});
  }

  // The last frame of the children's printer leaves one punched ticket for
  // tomorrow. It can be reconstructed directly, even after a million plays.
  const cache = new WeakMap();
  function mix(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return (n ^ (n >>> 16)) >>> 0;
  }
  const mark = cycle => mix(Math.imul(cycle, 0x91e10da5) ^ Math.floor(cycle / 4294967296) ^ 0x51ce);
  function thread(cut, depth) {
    if (!Number.isInteger(depth) || depth < 0 || depth > DEPTH) throw Error("Bad screen");
    if (!cut.cycle) return null;
    if (!cache.has(cut)) {
      const path = [];
      const {seed, cycle, picks} = cut;
      const range = 1 - 1 / (1 + Math.sqrt(cycle / 12));
      const previous = cycle === 1 ? 0 : mark(cycle-1);
      let parent = previous, motive = picks.opening, seal = previous % 12;
      for (let d=0; d<=DEPTH; d++) {
        const key = mix(seed ^ Math.imul(d+1,0x9e3779b9) ^ parent);
        const turn = d && (key & 65535) / 65536 < range * (.55 + .45*d/DEPTH);
        if (turn) motive = 3 - motive;
        const inherited = seal;
        // They keep the parent's punch, change it, or recover the punch from
        // last night's film. The new stamp controls the following screen.
        const recall = cycle>1 && d>1 && (key >>> 16) % 9 === 0;
        if (recall) seal = previous % 12;
        else if (!d || turn || key % 4 === 0) seal = (seal + 1 + (key >>> 12)%11) % 12;
        const story = (key >>> 6) % 4;
        const fate = (story + motive + seal + (parent & 3)) % 4;
        const output = mix(key ^ Math.imul(fate+1,0xd168aaad) ^ seal);
        const take = d && cycle>2 && (key >>> 24)/256 < range ? motive : 0;
        path.push(Object.freeze({key, parent, output, seal, inherited, recall, story, fate, motive,
          take, range, previous, imprint:mark(cycle), depth:d}));
        parent = output;
      }
      cache.set(cut, path);
    }
    return cache.get(cut)[depth];
  }

  function length(manifest) {
    return manifest.core.length * (1 + DEPTH) + manifest.tail.length;
  }
  function at(manifest, cut, index) {
    if (!Number.isInteger(index) || index < 0 || index >= length(manifest)) throw new Error("Invalid reel");
    const count = manifest.core.length;
    const end = count * (1 + DEPTH);
    const depth = index < end ? Math.floor(index / count) : 0;
    const scene = index < end ? manifest.core[index % count] : manifest.tail[index - end];
    // An old partial save keeps the exact camera rolls it was watching.
    const branch = manifest.edition === DIRECTOR && depth && cut.cycle && !cut.legacy ?
      thread(cut, depth).take : 0;
    const choice = branch || cut.picks[scene.id];
    const print = scene.choices[choice];
    // The nested opening is the same running film, photographed on the
    // auditorium screen and through the reverse. Its sound never restarts.
    const alternate = manifest.edition === DIRECTOR && depth && print.screens[depth];
    const file = alternate || (depth && scene.id === "opening" ? print.nested : print.file);
    return {id: scene.id, file, choice, frames: print.frames, index, depth, cycle: cut.cycle};
  }
  function next(manifest, cut, index) {
    if (index + 1 < length(manifest)) return {cut, index: index + 1, frame: 0};
    return {cut: decide(manifest, cut.cycle + 1), index: 0, frame: 0};
  }
  // A checksum detects accidental damage to a valid-looking position too.
  // This is local recovery, not an authentication or anti-tamper boundary.
  function checksum(edition, cut, index, frame, version) {
    const data = JSON.stringify([edition, cut.cycle, cut.seed, SCENES.map(id => cut.picks[id]), index, frame]);
    let value = version === 8 ? (cut.legacy ? 0x71c99119 : 0xbe6ae317) : 2166136261;
    for (let i = 0; i < data.length; i++) value = Math.imul(value ^ data.charCodeAt(i), 16777619);
    return (value >>> 0).toString(16).padStart(8, "0");
  }
  function snapshot(manifest, {cut, index, frame}) {
    return JSON.stringify({edition: manifest.edition, version:8, ...cut, index, frame,
      guard: checksum(manifest.edition, cut, index, frame, 8)});
  }
  function restore(manifest, data) {
    try {
      const item = typeof data === "string" && data.length <= 512 && JSON.parse(data);
      if (item && item.edition === manifest.edition) {
        const {cycle, index, frame, picks} = item;
        if (item.version !== undefined && item.version !== 8) throw Error("Unknown save");
        const base = decide(manifest, cycle);
        if ("legacy" in item && (item.version!==8 || !cycle || item.legacy!==true)) throw Error("Bad migration");
        const old = cycle && (item.version === undefined || item.legacy === true);
        const cut = old ? Object.freeze({...base, legacy:true}) : base;
        if (item.seed === cut.seed && item.guard === checksum(manifest.edition, cut, index, frame, item.version) &&
            SCENES.every(id => picks[id] === cut.picks[id]) && Number.isInteger(frame) &&
            frame >= 0 && frame < at(manifest, cut, index).frames) return {cut, index, frame};
      }
    } catch (_) { /* A truncated save cannot unlock another cut. */ }
    return {cut: decide(manifest, 0), index: 0, frame: 0};
  }

  // Require a continuous, normally played media range from the resume point.
  // Neither wall time nor a seek to the end is evidence of that interval.
  function covers(ranges, start, end, fps) {
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= start + 0.5 / fps && ranges.end(i) >= end - 0.5 / fps) return true;
    }
    return false;
  }

  const api = Object.freeze({DEPTH, SLOT, DIRECTOR, validate, decide, thread, length, at, next, snapshot, restore, covers});
  if (typeof module !== "undefined") module.exports = api;
  else root.Stain3Cut = api;
})(globalThis);
