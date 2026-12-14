/* CH 39, The errand. A finite vocabulary, a seeded cause-and-effect grammar,
 * a word sampler and a camera. Only score the reel about to go on screen.
 * The 20261211-oriole-07-thread cue windows are in exposure numbers at 24 fps. */
(function (root) {
  "use strict";
  const RATE = 18000;
  const objects = "marble button star bell flower penny feather key leaf acorn shell moon".split(" ");
  const instructions = ["catch", "guard", "hide", "save", "take", "keep"];
  const pockets = ["hat", "cup", "pocket", "boot"];
  const scenes = ["opening", "field", "talk", "ride", "cinema", "end", "home", "sane"];
  const unlock = [1, 2, 4, 2, 3, 4, 1, 3];
  const clamp = x => Math.max(0, Math.min(1, x));
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function score(cut, reel) {
    const {cycle, picks, seed} = cut;
    const {id, choice, frames} = reel;
    const part = scenes.indexOf(id);
    if (part < 0 || cycle < unlock[part]) return null;
    const n = cycle - 1, round = Math.floor(n / 12), local = n % 12;
    // Each errand introduces one keepsake and one intention. Sister lends
    // hers for the trail or sends Papa's along as a good-luck charm.
    const object = objects[(local * 5 + round * 7) % objects.length];
    const verb = instructions[((local >> 1) + round) % instructions.length];
    const stash = pockets[hash(seed ^ 0x4517) % pockets.length];
    const sister = picks.opening === 1;
    const owner = sister ? "my" : "his";
    const trouble = ["catch", "save"].includes(verb) ? "bounce" :
      ["guard", "keep"].includes(verb) ? "gust" : "escape";
    const key = hash(seed ^ Math.imul(part + 1, 0xc2b2ae35));
    const pick = (...list) => list[key % list.length];
    const motion = (key >>> 5) / 134217728;
    let start, end, actor, text, stress, action;
    switch (id) {
      case "opening":
        start = 1352 + 14; end = 1352 + 81; actor = "sister"; stress = object; action = verb;
        text = pick("duck, ", "please, ", "") + verb + " " + owner + " " + object + "!";
        break;
      case "field":
        // The original wheat follows the entire 72-second neighbourhood run.
        start = 2196 + Math.floor(motion * 41); end = start + 66;
        actor = "brother"; stress = object; action = trouble;
        text = pick("wait! come back, " + object + "!", "there goes " + (sister ? "her " : "his ") + object + "!",
          "stop! catch the " + object + "!", "hey, slow down, " + object + "!");
        break;
      case "talk":
        start = 2; end = 44; actor = "papa";
        action = "rescue"; stress = pick("got", "caught", "careful", "easy");
        text = {got: "got it!", caught: "caught you!", careful: "careful, son!", easy: "easy, duck!"}[stress];
        break;
      case "ride":
        start = 748 + Math.floor(motion * 12); end = start + 73; actor = "papa";
        action = "stow"; stress = stash;
        text = pick("quick! try my ", "hide it in my ", "in my ", "try the ") + stash + "!";
        break;
      case "cinema":
        start = 420; end = start + 69; actor = "brother";
        action = "admit"; stress = object;
        text = pick("one ticket for the " + object + ", please.", "a seat for the " + object + "?",
          "the " + object + " gets in free?", "two tickets and a " + object + "!");
        break;
      case "end":
        // After the credits, restroom, lobby reunion and return to the Jeep.
        start = 3483; end = 3558; actor = "papa"; action = "unpack"; stress = object;
        text = pick("home we go, " + object + ".", "hold on, " + object + "!", "next stop, home!");
        if (!text.includes(object)) stress = "home";
        break;
      case "home":
        start = [2428, 2437, 2358][choice]; end = start + 71; actor = "sister";
        action = "return"; stress = object;
        text = pick("you saved " + owner + " " + object + "!", "you found " + owner + " " + object + "!",
          owner + " " + object + " came back!", "you brought " + owner + " " + object + " home!");
        break;
      case "sane":
        start = [181, 206, 200][choice]; end = start + 35; actor = "machine";
        action = pick("deny", "copy", "squash", "tax"); stress = object;
        text = {deny: "no " + object + "!", copy: "more " + object + "!",
          squash: object + ", sit!", tax: object + " tax!"}[action];
        break;
    }
    if (start < 0 || end > frames || !(end > start)) throw new Error("Wrong errand window for " + id);
    return Object.freeze({id, key, start, end, actor, text, stress, action, object, verb, stash, trouble, motion, sister});
  }

  // The old eight phrases remain an instrument, including the original
  // cartoon errand. The player consumes sequence(), never a single phrase.
  const director = typeof module !== "undefined" ? require("./cut.js") : root.Stain3Cut;
  const plots = ["messenger", "torn ticket", "lost letter", "empty seat"];
  const endings = ["deny","copy","squash","tax"];
  const names = ["refused","doubled","folded","pocketed"];
  const intentions = [
    ["catch","guard","take","keep"], ["save","take","hide","keep"],
    ["hide","guard","catch","save"], ["save","keep","guard","take"]
  ];
  // These are half-open exposure slots, in the edit07 clock. Reserve the
  // union of every print's close microphones, including the first 29 whispers.
  // In-picture passages can coexist with dialogue. They contain no speech.
  const margins = {
    opening:[[1446,1640],[1660,1900],[1940,2130],[2180,2460],[2500,2620]],
    field:[[20,295],[310,596],[765,885],[1040,1270],[1280,1600],[1745,1950],[1960,2178]],
    talk:[[124,275],[310,455],[490,681],[705,894]],
    ride:[[25,211],[304,424],[455,673],[844,919]],
    cinema:[[23,97],[156,242],[315,404],[504,614],[630,710]],
    end:[[3466,3480],[3570,3695]],
    home:[[54,185],[201,300],[2139,2275],[2530,2644]],
    sane:[[40,119],[268,331],[389,460]]
  };
  // A fixed permutation distributes new passages evenly across 25 screens.
  // A longer lifespan changes probability and usable length, never loop cost.
  function sequence(cut, reel) {
    if (!cut.cycle) return [];
    const {cycle, seed} = cut, {id, depth, choice, frames} = reel;
    const region = scenes.indexOf(id);
    if (region < 0) throw Error("Unknown reel");
    const arc = director.thread(cut, region>=5 ? 24 : depth);
    const {key,story,fate,motive,inherited,seal,range} = arc;
    const rank = (i, salt=0) => ((depth*37 + i*29 + region*17 + salt)%101)/101;
    const growth = 1 - Math.pow(1 + (cycle-1)/21,-.82);
    const object = objects[seal], ancestor = objects[inherited], next = objects[arc.imprint%12];
    const stash = pockets[(seal+fate)%4], sister = motive===1;
    const owner = sister ? "my " : "his ", who = sister ? "her " : "his ";
    const verb = intentions[story][fate];
    const plot = plots[story], trouble = ["bounce","gust","escape","gust"][fate];
    const scoreKey = hash(key ^ Math.imul(region+1,0xda942043));
    const shots = [];
    function add(start,end,action,actor="",text="",stress="",kind="passage",prop=object) {
      // Increase the number of full camera substitutions independently of
      // the foreground passes. Keep recognition and the echoed stamp over
      // the visible prompt and running film. All replies are in speech gaps.
      if (kind==="detail" && !["recognize","echo"].includes(action) &&
          growth > .11+.88*rank(start,67)) kind="cutaway";
      const k = hash(scoreKey ^ start ^ Math.imul(end,8191));
      if (start<0 || end>frames || end<=start) throw Error("Bad exposure " + id);
      shots.push(Object.freeze({id,depth,start,end,action,actor,text,stress,object:prop,ancestor,next,
        kind,plot,story,fate,sister,verb,trouble,stash,key:k,motion:k/4294967296,
        range,camera:(k>>>9)%4,returning:arc.recall,stamp:seal,from:arc.parent,to:arc.output}));
    }
    const base = score(cut,reel);
    const pick = choices => choices[scoreKey % choices.length];
    // Sister's ticket carries the punch from the previous screen. The E falls
    // through its hole, a wing catches it, or Papa keeps a place for it.
    if (base) {
      const {start,end,actor} = base;
      const say = (action,text,accent=object) => add(start,end,action,actor,text,accent,"insert");
      if (!story && id!=="sane") {
        // Revoice the messenger with this screen's cargo. Preserve the
        // recorded function words, stresses and reaction choreography.
        const swap = word => word === base.object ? object : word === base.stash ? stash : word;
        const text = base.text.replace(/[a-z]+/g, swap)
          .replace(/^(duck, |please, )?(catch|guard|hide|save|take|keep) (my|his) /,
            (_,lead)=> (lead||"")+verb+" "+owner)
          .replace(/^there goes (his|her) /,"there goes "+who)
          .replace("stop! catch the ","catch the ").replace(", please.",".");
        say(id==="opening"?verb:id==="field"?trouble:base.action,text,swap(base.stress));
      } else switch (id) {
        case "opening":
          say(["send","tear","unpick","reserve"][story],
            pick([verb+" "+owner+object+"!", "please, "+verb+" "+owner+object+"!", "duck, "+verb+" "+owner+object+"!"])); break;
        case "field":
          say(["bounce","scatter","drift","pursue"][story],
            pick(["there goes "+who+object+"!", "catch the "+object+"!", "come back, "+object+"!", "wait! "+who+object+"!"])); break;
        case "talk":
          say(["rescue","mend","find","offer"][story],["careful, son!","got it!","caught you!","easy, son!"][fate],
            ["careful","got","caught","easy"][fate]); break;
        case "ride":
          say("conceal",pick(["in my ","try the ","hide it in my "])+stash+"!",stash); break;
        case "cinema":
          say(["admit","punch","read","seat"][story],
            ["one ticket for the "+object+"?", "two tickets and a "+object+"!", "the "+object+" gets in free?", "a seat for the "+object+"?"][fate]); break;
        case "end":
          say("retrieve",pick(["hold on, "+object+"!","home we go, "+object+"."])); break;
        case "home":
          say(["return","join","sew","share"][story],
            ["you found "+owner+object+"!",owner+object+" came back!", "you saved "+owner+object+"!", "you brought "+owner+object+" home!"][fate]); break;
        case "sane":
          say(endings[fate],["no "+object+"!","more "+object+"!",object+", sit!",object+" tax!"][fate]); break;
      }
    }
    // Counterlines answer one another. Never use a field whisper as a free
    // slot just because a particular screen happens to have a different dub.
    if (cycle>=3 && id==="field") {
      const calls = [
        [633,707,"trail","brother","hey, "+who+object+"!",object],
        [923,998,"echo","brother",ancestor+"? wait!",ancestor],
        [1650,1714,"snag","brother",["stop! ","hey! ","wait! ","slow down, "][fate]+object+"!",object]
      ];
      for (const [i,[a,b,act,role,line,word]] of calls.entries()) {
        if (growth > rank(i,41)*.94) add(a,b,act,role,line,word,"detail",word);
      }
    }
    if (cycle>=3 && id==="ride") {
      if (growth > rank(2,7)*.96) add(241,294,"search","papa","try my "+stash+"!",stash,"detail");
      if (growth > rank(1,86)*.98) add(933,987,"click","papa",fate%2?"got it!":"hold on!",fate%2?"got":"hold","detail");
    }
    if (cycle>=8 && id==="opening" && ![1,3].includes(depth) && growth>rank(4,13)) {
      add(1964,2033,"promise","sister",pick(["keep my ","please, save my ","guard my "])+object+"!",object,"detail");
    }
    if (cycle>=8 && id==="talk" && ![1,16].includes(depth) && growth>rank(5,2)) {
      add(134,205,"answer","papa",fate%2?"quick! hide it!":"careful, son!",fate%2?"hide":"careful","detail");
    }
    if (cycle>=8 && id==="cinema" && ![1,22,23,24].includes(depth) && growth>rank(7,91)) {
      add(518,582,"count","brother",fate%2?"two tickets!":"one seat?",fate%2?"tickets":"seat","detail");
    }
    if (cycle>=5 && id==="home") {
      // This is a small moving foreground detail, leaving the typed prompt visible.
      if (growth>.38) add([2540,2549,2470][choice],[2602,2611,2532][choice],"recognize",
        "sister", "you saved "+ancestor+"!",ancestor,"detail",ancestor);
    }
    const verbs = {
      opening:["trace","snip","loose","fold","hide"],
      field:["flutter","bury","rise","tangle","ride the wind","lose","recover"],
      talk:["listen","recognize","catch","wrap"],
      ride:["check","tuck","roll","slip"],
      cinema:["weigh","stamp","reject","admit","project"],
      end:["reach","unwind"], home:["knock","thread","match","unfold"],
      sane:["jam","reverse","reprint"]
    };
    // Silent consequences take place over the running picture. A spoke of
    // the ticket wheel becomes the moon, a fold becomes a seat, etc.
    if (cycle>=2) for (const [i,[a,b]] of margins[id].entries()) {
      const essential = (id==="sane" && i===2) || (id==="opening" && i===0 && (!depth || (depth===24 && cycle>=24)));
      if (!essential && growth <= rank(i,19)) continue;
      const size = Math.max(essential ? 39 : 0, Math.floor((b-a)*(.30+.69*growth)));
      if (size<26) continue;
      const offset = Math.floor(((b-a)-size)*((hash(scoreKey^i)>>>8)/16777216));
      const start = a+offset, end = start+size;
      if (shots.some(s=>s.start<end+5 && s.end>start-5)) continue;
      add(start,end,verbs[id][i],"","","","passage",id==="sane" && i===2 ? next : object);
    }
    return Object.freeze(shots.sort((a,b)=>a.start-b.start));
  }

  function wear(cut,reel) {
    if (!cut.cycle || !reel.depth || reel.id!=="opening") return null;
    const arc=director.thread(cut,reel.depth);
    return {start:1352,end:reel.frames-8, key:arc.key,
      amount:Math.sqrt(reel.depth/24)*arc.range, ghost:arc.inherited};
  }

  // Small int16 units are decoded strictly on demand. Join at a tapered edge,
  // speak function words lightly and turn up at the end of a question.
  function voice(cue, dictionary = root.Stain3Words) {
    const {actor, text, stress, key, start, end} = cue;
    const count = (end - start) * RATE / 24;
    const samples = new Float32Array(count);
    const units = text.split(" ").map((token, i, line) => {
      const word = token.replace(/[.,!?]/g, "");
      const raw = atob(dictionary[actor][word]);
      const wave = new Int16Array(raw.length / 2);
      for (let z = 0; z < wave.length; z++) wave[z] = raw.charCodeAt(2*z) | (raw.charCodeAt(2*z+1) << 8);
      const accent = word === stress;
      const speed = (accent ? .965 : 1.013) * (.964 + (hash(key ^ i) % 780) / 10000);
      const rise = token.endsWith("?") ? .185 : i === line.length - 1 ? -.088 : accent ? .04 : -.026;
      const span = Math.round(wave.length / speed);
      const gap = /[!,]/.test(token) ? Math.round(RATE * .116) : -Math.round(RATE * .012);
      return {word, wave, accent, span, rise, gap};
    });
    const total = units.reduce((a, x) => a + x.span + x.gap, -units.at(-1).gap);
    const fit = Math.min(1, (count - RATE * .19) / total);
    let cursor = Math.floor((count - fit * total) * .42), hit = 0;
    const beats = [];
    for (const {word, wave, span, gap, accent, rise} of units) {
      const n = Math.floor(span * fit);
      if (accent) hit = cursor + Math.round(n * .46);
      beats.push({word, at: cursor / RATE, duration: n / RATE});
      for (let j = 0; j < n; j++) {
        const t = j / n;
        const at = (t + rise * (t*t - t) * .5) * (wave.length - 1);
        const lo = Math.floor(at);
        const value = wave[lo] + (wave[lo+1] - wave[lo]) * (at - lo);
        samples[cursor+j] += value * (accent ? .997 : .856) / 32768;
      }
      cursor += n + Math.round(gap * fit);
    }
    // The impact sound and drawing share a sample, even when seeking back in.
    const base = cue.object === "bell" ? 990 : 342 + key % 216;
    for (let j=0; j < Math.min(count-hit, RATE*.32); j++) {
      const t = j / RATE, x = t * 6.2831853 * base;
      const tap = (.048*Math.sin(x) + .025*Math.sin(2.82*x)) * Math.exp(-16*t) * Math.min(1, t*600);
      samples[hit+j] += tap * Math.min(1, (count-hit-j)/188);
    }
    // A small answer to the actual 07 piano intervals. Each stamp brings
    // its own inversion back. The projector takes a little top off the unit,
    // never the negative's music or the original actors.
    if (cue.kind) {
      const notes=cue.story===2?[329.63,293.66,392]:[293.66,369.99,440];
      const start=Math.floor(hit*.89), spread=Math.floor(RATE*(.093+.017*cue.fate));
      for(let i=0;i<3;i++){
        const pitch=notes[(i+cue.stamp)%3]*(cue.story===3?.5:1);
        const at=start+i*spread;
        for(let j=0;j<Math.min(count-at,RATE*.39);j++){
          const t=j/RATE, a=6.2831853*t*pitch;
          samples[at+j]+=.021*Math.min(1,t*132,(count-at-j)/220)*Math.exp(-10*t)*
            (Math.sin(a)+.21*Math.sin(2.006*a));
        }
      }
      const loss=.22*(cue.depth/24)*cue.range;
      for(let i=1;i<count;i++)samples[i]+=loss*(samples[i-1]-samples[i]);
    }
    // Leave headroom for the continuous score and Foley. The duck in the
    // computer film speaks. Its bill follows the stressed syllables, with
    // preparation before an attack and a closed rest between words.
    let peak = 0;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    const gain = Math.min(1, (cue.kind ? .49 : .57) / peak);
    if (gain < 1) for (let i=0; i<count; i++) samples[i] *= gain;
    const bill = [];
    for (let f=0; f<end-start; f++) {
      const at = f / 24, word = beats.find(b => at+.025 >= b.at && at < b.at+b.duration);
      if (!word) { bill.push(0); continue; }
      const a = Math.max(0, Math.round((at+.008)*RATE)), z = Math.min(count, a+RATE/24);
      let sum = 0;
      for (let i=a; i<z; i++) sum += samples[i]*samples[i];
      const closure = /^[mbp]/.test(word.word) && at < word.at+.045;
      bill.push(closure ? 0 : clamp(Math.sqrt(sum / (z-a)) * 6.8));
    }
    return {samples, hit: hit / count, beats, fit, bill};
  }
  const api = Object.freeze({RATE, score, sequence, wear, voice, hash, clamp, objects, plots, names});
  if (typeof module !== "undefined") module.exports = api;
  else root.Stain3Living = api;
})(globalThis);
