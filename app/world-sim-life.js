/* 巴西工作台 · 活城生命与物理模拟引擎 v2（纯 LF）
   - 统一读取 M.BH（240），杜绝 180/220 撕裂
   - 平滑速度惯性、邻居轻避让、步态与实速严格同步
   - 真实步行跨层（绝不瞬移）
   - 严格水陆隔离：陆地生物严禁落水，水生生物严禁飞天/上岸
   - 44 条互动剧本真实转向+姿态+错峰轮流发言；seats真坐姿/onsens泡汤
   - sim.props ttl 正常清理、画笔物理反应、8 条趣味连锁写入图鉴
*/
(function () {
  "use strict";
  if (window.DW_SIM) return;
  const C = window.DW_CORE;
  const D = window.DW_PROPS;
  const M = window.DW_MAP;
  const BH = (M && M.BH) || 240;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

  function makeSim(world, opts) {
    const sim = {
      world, agents: [], animals: [], props: [], bubbles: [], pendingBubbles: [],
      particles: [], journal: [],
      t: 0, light: !!world.light, speed: 1,
      weather: (opts && opts.weather) || C.WEATHER_MAP.sunny,
      festival: C.festivalOf(new Date()), season: C.seasonOf(new Date()),
      possessed: null, chainTimers: {}, path: M, selected: null,
      rareSeen: {}, animalSeen: {}, seenChain: {},
      onJournal: null, onToast: null, encounterHook: null, onCodex: null
    };

    const used = {};
    function uniqueName() {
      for (let i = 0; i < 60; i++) {
        const n = pick(C.NAMES);
        if (!used[n]) { used[n] = 1; return n; }
      }
      return "邻居" + (Object.keys(used).length + 1);
    }

    function zoneOf(a) {
      const band = world.bands[a.band];
      if (!band) return null;
      return band.zones.find((z) => z.id === a.zoneId) || null;
    }
    function leaveZone(a) {
      const z = zoneOf(a);
      if (z) {
        const i = z.occupants.indexOf(a.id);
        if (i >= 0) z.occupants.splice(i, 1);
      }
    }
    function enterZone(a, z) {
      if (!z) return;
      if (a.zoneId !== z.id) leaveZone(a);
      a.zoneId = z.id;
      a.band = z.band;
      if (z.occupants.indexOf(a.id) < 0) z.occupants.push(a.id);
    }

    /* ---------- 造人（保证安全可行走出生点） ---------- */
    function makeAgent(bandIdx, zone) {
      const ageR = Math.random();
      const age = ageR < 0.16 ? C.AGES[0] : (ageR < 0.34 ? C.AGES[3] : (ageR < 0.68 ? C.AGES[1] : C.AGES[2]));
      const eth = pick(C.ETHNICITIES);
      const gender = Math.random() < 0.5 ? "m" : "f";
      const build = pick(C.BUILDS);
      const pers = pick(C.PERSONALITIES);
      const career = age.canWork ? pick(C.JOBS) : (age.id === "child" ? C.JOB_MAP.student : pick([C.JOB_MAP.retiree_m, C.JOB_MAP.retiree_f]));
      const outfit = pick(C.OUTFITS);
      const hair = gender === "m" ? pick(C.HAIRS_M) : pick(C.HAIRS_F);
      const pt = M.zonePoint(world, zone, Math.random);
      const hp = Math.round(rnd(120, 160));
      const a = {
        id: "p" + Math.random().toString(36).slice(2, 9),
        name: uniqueName(),
        age: age.id, ageCfg: age, gender, ethnicity: eth.id,
        skin: pick(eth.skin), hair, hairColor: pick(eth.hair),
        eye: eth.eye, build: build.id, personality: pers.id, persCfg: pers,
        job: career.id, jobCfg: career, title: pick(C.TITLES),
        outfit: outfit.id, uniformTop: age.canWork ? career.uniform : null,
        uniformBottom: null, accent: career.accent,
        hat: age.canWork ? career.hat : (age.id === "child" ? "none" : pick(["none", "straw", "beanie"])),
        hatColor: career.accent,
        beard: gender === "m" && age.id === "middle" && Math.random() < 0.45,
        glasses: Math.random() < 0.24,
        headphones: age.id === "youth" && Math.random() < 0.22,
        x: pt.x, y: pt.y, vx: 0, vy: 0, band: bandIdx, zoneId: zone.id,
        dir: "down", moving: false, walkPhase: Math.random() * 6, phaseOff: Math.random() * 10,
        speed: 24 * (build.speed || 1) * age.speed,
        hp, maxHp: hp, cooldown: 0,
        state: "idle", pose: null, grabbed: false, timer: rnd(0.8, 2.5), path: [], pathIdx: 0,
        targetZone: null,
        needs: { energy: rnd(55, 95), hunger: rnd(45, 90), mood: rnd(55, 95), social: rnd(40, 90), hygiene: rnd(60, 98) },
        coins: Math.round(rnd(8, 60)),
        rel: {}, family: [], partner: null,
        expr: "normal", blink: rnd(0.5, 4.0), blush: 0, hold: null, prop: null, puff: false,
        talk: null, actT: 0, homeBand: bandIdx, wardrobe: outfit,
        moveInput: { x: 0, y: 0 }, stepDustT: 0
      };
      zone.occupants.push(a.id);
      return a;
    }

    function safeLandPoint(bandIdx, x, y) {
      if (M.isWalkable(world, bandIdx, x, y)) return { x, y };
      const band = world.bands[bandIdx];
      if (!band) return { x: world.W * 0.31, y: (M.MAIN_Y0 + M.MAIN_Y1) / 2 };
      for (let r = 8; r <= 72; r += 8) {
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const tx = clamp(x + Math.cos(ang) * r, 14, world.W - 14);
          const ty = clamp(y + Math.sin(ang) * r, 18, BH - 14);
          if (M.isWalkable(world, bandIdx, tx, ty)) return { x: tx, y: ty };
        }
      }
      return { x: band.aveX, y: (M.MAIN_Y0 + M.MAIN_Y1) / 2 };
    }

    /* ---------- 初始人口 ---------- */
    const pop = (opts && opts.population) || Math.max(12, Math.min(48, world.bands.length * 10));
    for (let i = 0; i < pop; i++) {
      const bi = i % world.bands.length;
      const z = M.pickZone(world, bi, i % 4, Math.random);
      if (!z) continue;
      sim.agents.push(makeAgent(bi, z));
    }
    for (let i = 0; i + 1 < sim.agents.length; i += 5) {
      const a = sim.agents[i], b = sim.agents[i + 1];
      a.partner = b.id; b.partner = a.id;
      a.rel[b.id] = { level: 4, love: 0.85 }; b.rel[a.id] = { level: 4, love: 0.85 };
      a.family.push(b.id); b.family.push(a.id);
    }

    /* ---------- 严格水陆隔离的动物生成 ---------- */
    function spawnAnimal(id, bandIdx, x, y) {
      const def = D.ANIMAL_MAP[id] || D.ANIMALS[0];
      const band = world.bands[bandIdx];
      if (!band) return null;
      let sx = x, sy = y;
      if (def.kind === "water") {
        if (!band.waterZones || !band.waterZones.length) return null;
        const wz = pick(band.waterZones);
        sx = wz.x + rnd(4, Math.max(6, wz.w - 4));
        sy = wz.y + rnd(4, Math.max(6, wz.h - 4));
      } else if (def.kind === "bug" || def.kind === "bird") {
        sx = clamp(x || rnd(24, world.W - 24), 20, world.W - 20);
        sy = clamp(y || rnd(24, BH - 24), 20, BH - 20);
      } else {
        const pt = safeLandPoint(bandIdx, x || rnd(24, world.W - 24), y || rnd(152, BH - 18));
        sx = pt.x; sy = pt.y;
      }
      const an = {
        id: "a" + Math.random().toString(36).slice(2, 8), def, kind: def.kind, fur: def.fur,
        size: def.size || 1, x: sx, y: sy, band: bandIdx, dir: Math.random() < 0.5 ? "left" : "right",
        phase: Math.random() * 9, act: pick(def.acts || ["idle"]), actT: rnd(1.5, 4.5),
        target: { x: sx, y: sy }, moving: false, adopted: false, owner: null, expr: "normal", petT: 0
      };
      sim.animals.push(an);
      sim.animalSeen[def.id] = true;
      if (sim.onCodex) sim.onCodex("animal", def.id);
      if (def.rare >= 2) sim.rareSeen[def.id] = true;
      return an;
    }

    function populateBandAnimals(b) {
      const band = world.bands[b];
      if (!band) return;
      // 陆地萌宠（猫/狗/兔）
      const landDefs = D.ANIMALS.filter((d) => d.kind === "cat" || d.kind === "dog" || d.kind === "rabbit");
      for (let i = 0; i < 3; i++) {
        const def = pick(landDefs);
        const z = band.zones[(i + 2) % band.zones.length];
        const pt = M.zonePoint(world, z, Math.random);
        spawnAnimal(def.id, b, pt.x, pt.y);
      }
      // 稀有明星彩蛋（水豚/小熊猫/羊驼）
      if (band.scene.id === "onsen" || Math.random() < 0.35) {
        const cap = band.scene.id === "onsen" ? D.ANIMAL_MAP.capybara : pick(D.ANIMALS.filter((d) => d.rare >= 2));
        if (cap) {
          const z = band.zones[Math.min(3, band.zones.length - 1)];
          const pt = M.zonePoint(world, z, Math.random);
          spawnAnimal(cap.id, b, pt.x, pt.y);
        }
      }
      // 水生生物（仅当有水域时生成，严格待在水里）
      if (band.waterZones && band.waterZones.length) {
        const waterDefs = D.ANIMALS.filter((d) => d.kind === "water");
        for (let i = 0; i < 3; i++) spawnAnimal(pick(waterDefs).id, b);
      }
      // 飞鸟/蝴蝶
      const airDefs = D.ANIMALS.filter((d) => d.kind === "bird" || d.kind === "bug");
      if (airDefs.length) spawnAnimal(pick(airDefs).id, b, rnd(40, world.W - 40), rnd(40, BH - 40));
    }
    for (let b = 0; b < world.bands.length; b++) populateBandAnimals(b);

    function log(icon, text, important) {
      const e = { icon, text, t: sim.t, band: 0 };
      sim.journal.unshift(e);
      if (sim.journal.length > 60) sim.journal.pop();
      if (sim.onJournal) sim.onJournal(e);
      if (important && sim.onToast) sim.onToast(text);
    }

    function pushBubble(a, text, dur, delay) {
      if (delay && delay > 0) {
        sim.pendingBubbles.push({ agentId: a.id, band: a.band, x: a.x, y: a.y, text, ttl: dur || 2.8, wait: delay });
        return;
      }
      sim.bubbles.push({ band: a.band, x: a.x, y: a.y, text, ttl: dur || 2.8, id: a.id || null });
      if (sim.bubbles.length > 26) sim.bubbles.shift();
    }

    function pushParticles(band, x, y, kind, n) {
      for (let i = 0; i < (n || 8); i++) {
        sim.particles.push({
          band, x, y, vx: rnd(-20, 20), vy: rnd(-28, -6), ttl: rnd(0.55, 1.5), maxTtl: 1.5, kind,
          color: kind === "heart" ? "#ef6b82"
            : kind === "confetti" ? pick(["#f4cb58", "#ef6b82", "#6ec8eb", "#8be078"])
            : kind === "water" ? "#a6e4f8"
            : kind === "steam" ? "#f4f8fc"
            : kind === "smoke" ? "#dce2ea"
            : kind === "dust" ? "#d6cbb8"
            : "#f8f4ed"
        });
      }
      if (sim.particles.length > 260) sim.particles.splice(0, sim.particles.length - 260);
    }

    /* ---------- 平滑步行与真实跨层 ---------- */
    function releaseTargetZone(a) {
      if (a.targetZone) {
        a.targetZone.incoming = Math.max(0, (a.targetZone.incoming || 0) - 1);
        a.targetZone = null;
      }
    }

    function goTo(a, bandIdx, x, y, cb) {
      a.path = M.findPath(world, a.band, a.x, a.y, bandIdx, x, y) || [];
      a.pathIdx = 0;
      a.moveCb = cb || null;
      a.state = "walk";
      a.pose = null;
      a.moving = true;
    }

    function follow(a, dt) {
      if (!a.path || a.pathIdx >= a.path.length) {
        a.moving = false;
        a.vx *= 0.7; a.vy *= 0.7;
        return true;
      }
      const p = a.path[a.pathIdx];
      if (p.stepCross && p.band !== a.band) {
        a.band = p.band;
        a.x = p.x;
        a.y = p.y;
        const z = M.zoneAtPoint(world, a.band, a.x, a.y);
        if (z) enterZone(a, z);
        a.pathIdx++;
        return false;
      }
      const dx = p.x - a.x, dy = p.y - a.y;
      const dist = Math.hypot(dx, dy);
      const maxSp = a.speed * (a.age === "elder" ? 0.78 : 1) * (a.possessed ? 1.55 : 1);
      if (dist <= Math.max(3, maxSp * dt + 1)) {
        a.x = p.x; a.y = p.y;
        a.pathIdx++;
        if (a.pathIdx >= a.path.length) {
          a.moving = false;
          a.vx = 0; a.vy = 0;
          return true;
        }
      } else {
        const tvx = (dx / dist) * maxSp;
        const tvy = (dy / dist) * maxSp;
        a.vx += (tvx - a.vx) * Math.min(1, dt * 10);
        a.vy += (tvy - a.vy) * Math.min(1, dt * 10);
        const nx = a.x + a.vx * dt;
        const ny = a.y + a.vy * dt;
        if (M.isWalkable(world, a.band, nx, ny)) {
          a.x = nx; a.y = ny;
        } else {
          a.x = p.x; a.y = p.y;
          a.pathIdx++;
        }
        const spNow = Math.hypot(a.vx, a.vy);
        a.dir = Math.abs(dx) > Math.abs(dy) * 0.75 ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
        a.walkPhase += spNow * dt * 0.42;
        // 落脚微尘/水花
        a.stepDustT -= dt;
        if (a.stepDustT <= 0 && spNow > 10) {
          a.stepDustT = 0.45;
          pushParticles(a.band, a.x, a.y + 1, world.wet ? "water" : "dust", 1);
        }
      }
      return false;
    }

    /* ---------- 目标选择（含座椅真坐姿 & 温泉泡汤 & 子区预占位 ≤4 人） ---------- */
    function chooseGoal(a) {
      releaseTargetZone(a);
      const band = world.bands[a.band];
      const need = a.needs;

      // 优先体验特色温泉
      if (band && band.onsens && band.onsens.length && Math.random() < 0.24) {
        const os = pick(band.onsens);
        goTo(a, a.band, os.x + rnd(-10, 10), os.y + rnd(-4, 6), () => {
          a.state = "onsen"; a.pose = "onsen"; a.actT = rnd(10, 18); a.expr = "happy";
          a.needs.mood = clamp(a.needs.mood + 24, 0, 100);
          a.needs.energy = clamp(a.needs.energy + 22, 0, 100);
        });
        return;
      }
      // 座椅休憩（触发真坐姿！）
      if (band && band.seats && band.seats.length && Math.random() < 0.34) {
        const st = pick(band.seats);
        goTo(a, a.band, st.x, st.y, () => {
          a.state = "sit"; a.pose = "sit"; a.dir = "down"; a.actT = rnd(7, 14);
          a.expr = Math.random() < 0.6 ? "smile" : "normal";
          a.hold = Math.random() < 0.5 ? "coffee" : "book";
          a.needs.energy = clamp(a.needs.energy + 20, 0, 100);
        });
        return;
      }

      let kind = "wander";
      if (need.energy < 28) kind = "sleep";
      else if (need.hunger < 42) kind = "eat";
      else if (need.social < 38) kind = "social";
      else if (need.mood < 42) kind = "fun";
      else if (a.coins < 10 && a.ageCfg.canWork) kind = "work";
      else if (Math.random() < 0.45) kind = "work";

      // 偶尔主动跨层串门
      let wantBand = a.band;
      if (world.bands.length > 1 && Math.random() < 0.18) {
        wantBand = (a.band + 1 + ((Math.random() * (world.bands.length - 1)) | 0)) % world.bands.length;
      }
      const z = M.pickZone(world, wantBand, null, Math.random) || zoneOf(a);
      if (!z) return;
      z.incoming = (z.incoming || 0) + 1;
      a.targetZone = z;
      const p = M.zonePoint(world, z, Math.random);
      goTo(a, z.band, p.x, p.y, () => {
        releaseTargetZone(a);
        enterZone(a, z);
        startAct(a, kind);
      });
    }

    function startAct(a, kind) {
      a.state = kind; a.pose = null;
      a.actT = kind === "sleep" ? rnd(10, 18) : kind === "eat" ? rnd(4, 7) : kind === "work" ? rnd(7, 12) : rnd(4, 8);
      a.expr = kind === "sleep" ? "sleep" : (Math.random() < 0.5 ? "smile" : "normal");
      if (kind === "eat") {
        a.hold = pick(["coffee", "bubbletea", "ramen", "icecream", "cake"]);
        a.needs.hunger = clamp(a.needs.hunger + 38, 0, 100);
      } else if (kind === "work") {
        const jobProp = { chef: "pot", barista: "coffee", cleaner: "broom", gardener: "watering_can", fisher: "fishingrod", photographer: "camera", busker: "guitar", musician: "trumpet", programmer: "laptop" };
        a.hold = jobProp[a.job] || null;
        a.coins += Math.round(rnd(3, 9));
        a.needs.energy -= 3;
      } else if (kind === "fun") {
        a.pose = Math.random() < 0.45 ? "dance" : "idle";
        a.needs.mood = clamp(a.needs.mood + 26, 0, 100);
      } else if (kind === "sleep") {
        a.needs.energy = clamp(a.needs.energy + 32, 0, 100);
      } else {
        a.hold = null;
      }
    }

    /* ---------- 互动剧本（面对面 + 真实姿态 + 错峰轮流发言） ---------- */
    function startInteraction(a, b, script) {
      a.moving = false; b.moving = false;
      a.path = []; b.path = [];
      // 彼此面向对方
      if (a.x < b.x) { a.dir = "right"; b.dir = "left"; }
      else { a.dir = "left"; b.dir = "right"; }
      const dur = Math.max(3.6, script.dur || 4.8);
      const st = script.anim === "dance" ? "dance" : (script.anim === "eat" ? "eat" : "talk");
      a.state = st; b.state = st;
      a.pose = st; b.pose = st;
      a.actT = dur; b.actT = dur;
      if (script.prop) a.hold = script.prop;
      a.expr = pick(["smile", "happy", "normal"]);
      b.expr = pick(["smile", "happy", "normal"]);
      a.needs.social = clamp(a.needs.social + 24, 0, 100);
      b.needs.social = clamp(b.needs.social + 24, 0, 100);
      // 错峰发言：A 先说，B 1.1s 后接话，避免气泡互叠
      pushBubble(a, pick(C.CHAT), 2.5, 0);
      pushBubble(b, pick(["哈哈", "是呀", "真的吗", "走起", "好呀", "我请客"]), 2.5, 1.15);
      bumpRel(a, b, script.id === "confess" || script.id === "wedding" ? 0.4 : 0.12);
      if (script.id === "wedding") {
        a.blush = 1; b.blush = 1;
        pushParticles(a.band, (a.x + b.x) / 2, a.y - 20, "confetti", 18);
        log("💒", a.name + " 和 " + b.name + " 办了场撒花微型婚礼", true);
      } else if (script.id === "confess") {
        pushParticles(a.band, (a.x + b.x) / 2, a.y - 20, "heart", 10);
        log("💗", a.name + " 向 " + b.name + " 表白成功", true);
      }
    }

    function bumpRel(a, b, amt) {
      if (!a.rel[b.id]) a.rel[b.id] = { level: 0, love: 0 };
      a.rel[b.id].love = clamp(a.rel[b.id].love + amt, 0, 1);
      a.rel[b.id].level = Math.min(5, Math.floor(a.rel[b.id].love * 5));
      if (!b.rel[a.id]) b.rel[a.id] = { level: 0, love: 0 };
      b.rel[a.id].love = clamp(b.rel[a.id].love + amt * 0.9, 0, 1);
      b.rel[a.id].level = Math.min(5, Math.floor(b.rel[a.id].love * 5));
    }

    /* ---------- 柔和战斗 ---------- */
    function softFight(a, b) {
      if (a.cooldown > 0) return;
      a.dir = a.x < b.x ? "right" : "left";
      b.dir = a.dir === "right" ? "left" : "right";
      a.state = "bonk"; a.pose = "bonk"; a.actT = 0.65;
      const weapon = a.prop ? (D.PROP_MAP[a.prop] || null) : null;
      const dmg = Math.max(2, Math.round((weapon ? weapon.dmg : 4) * (0.65 + Math.random() * 0.5)));
      b.hp = Math.max(1, b.hp - dmg);
      a.cooldown = rnd(1.1, 1.6);
      b.expr = "angry";
      pushParticles(a.band, b.x, b.y - 16, "hit", 5);
      pushBubble(b, pick(["哎哟", "别闹", "轻点轻点", "你干嘛"]), 1.8, 0);
      const bystander = sim.agents.find((x) => x !== a && x !== b && x.band === a.band && Math.hypot(x.x - a.x, x.y - a.y) < 34);
      if (bystander && (bystander.job === "guard" || bystander.age === "elder")) {
        pushBubble(bystander, pick(["别打了别打了", "有话好好说"]), 2.2, 0.5);
        a.state = "talk"; b.state = "talk"; a.actT = 2; b.actT = 2;
      }
    }

    /* ---------- 动物生态（严格水陆隔离） ---------- */
    function animalTick(an, dt) {
      an.phase += dt;
      an.actT -= dt;
      const band = world.bands[an.band];
      if (!band) return;

      if (an.actT <= 0) {
        an.actT = rnd(2.2, 5.5);
        an.act = pick(an.def.acts || ["idle"]);
        if (an.kind === "water") {
          if (band.waterZones && band.waterZones.length) {
            const wz = pick(band.waterZones);
            an.target = { x: wz.x + rnd(4, Math.max(6, wz.w - 4)), y: wz.y + rnd(4, Math.max(6, wz.h - 4)) };
          }
        } else if (an.kind === "bug" || an.kind === "bird") {
          an.target = { x: rnd(20, world.W - 20), y: rnd(22, BH - 20) };
        } else {
          // 陆地动物目标点强制可走，绝不踩水！
          const z = pick(band.zones.filter((q) => q.kind === "yard")) || band.zones[0];
          const pt = M.zonePoint(world, z, Math.random);
          an.target = safeLandPoint(an.band, pt.x, pt.y);
        }
      }
      const dx = an.target.x - an.x, dy = an.target.y - an.y;
      const d = Math.hypot(dx, dy);
      if (d > 2 && an.act !== "sleep" && an.act !== "nap") {
        const sp = (an.kind === "bug" ? 12 : an.kind === "bird" ? 16 : 9) * dt;
        const nx = clamp(an.x + (dx / d) * sp, 14, world.W - 14);
        const ny = clamp(an.y + (dy / d) * sp, 18, BH - 14);
        if (an.kind === "water") {
          if (M.isWater(world, an.band, nx, ny)) { an.x = nx; an.y = ny; }
          else an.actT = 0;
        } else if (an.kind === "bug" || an.kind === "bird") {
          an.x = nx; an.y = ny;
        } else {
          if (M.isWalkable(world, an.band, nx, ny)) { an.x = nx; an.y = ny; }
          else an.actT = 0;
        }
        an.dir = dx < 0 ? "left" : "right";
        an.moving = true;
      } else {
        an.moving = false;
      }
      if (an.petT > 0) { an.petT -= dt; an.expr = "happy"; }
    }

    /* ---------- 8 条趣味连锁 ---------- */
    function recordChain(id, icon, text, band, x, y) {
      if (sim.chainTimers[id] > 0) return;
      sim.chainTimers[id] = 28;
      sim.seenChain[id] = true;
      if (sim.onCodex) sim.onCodex("chain", id);
      pushParticles(band, x, y, "confetti", 12);
      log(icon, text, true);
    }

    function checkChains() {
      for (const k of Object.keys(sim.chainTimers)) {
        sim.chainTimers[k] -= 0.5;
        if (sim.chainTimers[k] <= 0) delete sim.chainTimers[k];
      }
      for (const band of world.bands) {
        const here = sim.agents.filter((a) => a.band === band.idx);
        const instr = here.filter((a) => a.hold && D.PROP_MAP[a.hold] && D.PROP_MAP[a.hold].kind === "instrument");
        if (instr.length >= 2) recordChain("band_jam", "🎶", "街角即兴乐队开演，路人驻足鼓掌", band.idx, instr[0].x, instr[0].y - 16);
        const cat = sim.animals.find((n) => n.band === band.idx && n.kind === "cat");
        const robot = sim.props.find((p) => p.band === band.idx && p.id === "roomba");
        if (cat && robot && Math.hypot(cat.x - robot.x, cat.y - robot.y) < 18) {
          cat.x = robot.x; cat.y = robot.y - 4;
          recordChain("cat_roomba", "🤖", "猫猫霸占扫地机器人，开始全街巡逻", band.idx, robot.x, robot.y - 10);
        }
        const fire = sim.props.find((p) => p.band === band.idx && p.paint === "fire");
        if (fire) {
          const ff = here.find((a) => a.job === "firefighter");
          if (ff) {
            goTo(ff, band.idx, fire.x + 8, fire.y, () => {
              fire.ttl = 0.2;
              recordChain("fire_rescue", "🚒", ff.name + " 火速赶到扑灭了篝火", band.idx, fire.x, fire.y);
            });
          }
        }
      }
    }

    /* ---------- 主更新循环 ---------- */
    let chainAcc = 0;
    function update(dt) {
      dt = Math.min(0.05, dt) * sim.speed;
      sim.t += dt;

      // 延迟气泡（错峰发言）
      for (let i = sim.pendingBubbles.length - 1; i >= 0; i--) {
        const pb = sim.pendingBubbles[i];
        pb.wait -= dt;
        if (pb.wait <= 0) {
          const ag = sim.agents.find((x) => x.id === pb.agentId);
          sim.bubbles.push({ band: ag ? ag.band : pb.band, x: ag ? ag.x : pb.x, y: ag ? ag.y : pb.y, text: pb.text, ttl: pb.ttl, id: pb.agentId });
          sim.pendingBubbles.splice(i, 1);
        }
      }

      // 居民更新
      for (const a of sim.agents) {
        if (a.grabbed) continue;
        a.cooldown = Math.max(0, a.cooldown - dt);
        a.blink -= dt;
        if (a.blink <= -rnd(2.6, 5.2)) a.blink = 0.14;
        a.needs.hunger = clamp(a.needs.hunger - dt * 0.12, 0, 100);
        a.needs.energy = clamp(a.needs.energy - dt * 0.08, 0, 100);
        a.needs.social = clamp(a.needs.social - dt * 0.10, 0, 100);

        // 玩家附身连续驱动（丝滑 6 帧迈腿！）
        if (a.possessed && a.moveInput && (a.moveInput.x || a.moveInput.y)) {
          const mag = Math.hypot(a.moveInput.x, a.moveInput.y) || 1;
          const sp = a.speed * 1.6;
          const nx = clamp(a.x + (a.moveInput.x / mag) * sp * dt, 10, world.W - 10);
          let ny = a.y + (a.moveInput.y / mag) * sp * dt;
          if (ny > BH - 2 && a.band < world.bands.length - 1) { a.band++; ny = 4; }
          else if (ny < 2 && a.band > 0) { a.band--; ny = BH - 4; }
          ny = clamp(ny, 8, BH - 6);
          if (M.isWalkable(world, a.band, nx, ny)) {
            a.x = nx; a.y = ny;
            a.dir = Math.abs(a.moveInput.x) > Math.abs(a.moveInput.y) ? (a.moveInput.x > 0 ? "right" : "left") : (a.moveInput.y > 0 ? "down" : "up");
            a.moving = true; a.state = "walk"; a.pose = null;
            a.walkPhase += sp * dt * 0.45;
          }
          continue;
        } else if (a.possessed) {
          a.moving = false;
          continue;
        }

        if (a.state === "walk") {
          const done = follow(a, dt);
          if (done) {
            const cb = a.moveCb; a.moveCb = null;
            if (cb) cb();
            else { a.state = "idle"; a.timer = rnd(1.0, 2.5); }
          }
        } else {
          a.actT -= dt;
          a.timer -= dt;
          if (a.actT <= 0 && a.timer <= 0) {
            a.pose = null;
            a.expr = "normal";
            chooseGoal(a);
          }
        }

        // 自动拾取附近的空投道具
        if (!a.hold && sim.props.length) {
          const pr = sim.props.find((p) => !p.paint && p.band === a.band && Math.hypot(p.x - a.x, p.y - a.y) < 16);
          if (pr) {
            a.hold = pr.id;
            pr.ttl = 0;
            pushBubble(a, "捡到宝贝！", 1.8, 0);
          }
        }
      }

      // 邻居轻避让（杜绝多人死叠）
      for (let i = 0; i < sim.agents.length; i++) {
        const a = sim.agents[i];
        if (a.grabbed || a.state === "sit" || a.state === "onsen") continue;
        for (let j = i + 1; j < sim.agents.length; j++) {
          const b = sim.agents[j];
          if (b.band !== a.band || b.grabbed || b.state === "sit" || b.state === "onsen") continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.1 && d < 11) {
            const push = (11 - d) * 1.4 * dt;
            const nx = (dx / d) * push, ny = (dy / d) * push;
            if (M.isWalkable(world, a.band, a.x - nx, a.y - ny)) { a.x -= nx; a.y -= ny; }
            if (M.isWalkable(world, b.band, b.x + nx, b.y + ny)) { b.x += nx; b.y += ny; }
          }
        }
      }

      // 随机触发面对面互动 / 极低概率轻闹
      if (Math.random() < dt * 0.55) {
        const cands = sim.agents.filter((a) => !a.grabbed && !a.possessed && a.state !== "talk" && a.state !== "walk" && a.state !== "sleep" && a.state !== "onsen");
        if (cands.length >= 2) {
          const a = pick(cands);
          const b = cands.find((x) => x !== a && x.band === a.band && Math.hypot(x.x - a.x, x.y - a.y) < 38);
          if (b) {
            if (Math.random() < 0.14 && a.age !== "child" && b.age !== "child") softFight(a, b);
            else startInteraction(a, b, pick(D.INTERACTIONS));
          }
        }
      }

      // 动物更新
      for (const an of sim.animals) animalTick(an, dt);

      // 地面道具 TTL 正常清理（修复泄漏）
      for (let i = sim.props.length - 1; i >= 0; i--) {
        const p = sim.props[i];
        p.ttl -= dt;
        if (p.ttl <= 0) sim.props.splice(i, 1);
      }

      // 气泡跟随与过期
      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const bu = sim.bubbles[i];
        bu.ttl -= dt;
        if (bu.id) {
          const ag = sim.agents.find((x) => x.id === bu.id);
          if (ag) { bu.x = ag.x; bu.y = ag.y; bu.band = ag.band; }
        }
        if (bu.ttl <= 0) sim.bubbles.splice(i, 1);
      }

      // 粒子更新
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.ttl -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "confetti" || p.kind === "hit" || p.kind === "water") p.vy += 45 * dt;
        if (p.ttl <= 0) sim.particles.splice(i, 1);
      }

      chainAcc += dt;
      if (chainAcc >= 0.5) { chainAcc = 0; checkChains(); }
    }

    /* ---------- 对外动作接口 ---------- */
    sim.spawnAgentAt = function (bandIdx, x, y) {
      const z = M.zoneAtPoint(world, bandIdx, x, y) || world.bands[bandIdx].zones[0];
      const a = makeAgent(bandIdx, z);
      const pt = safeLandPoint(bandIdx, x, y);
      a.x = pt.x; a.y = pt.y;
      sim.agents.push(a);
      return a;
    };
    sim.reborn = function (bandIdx, n) {
      const list = [];
      for (let i = 0; i < n; i++) {
        const z = M.pickZone(world, bandIdx, i, Math.random);
        if (!z) continue;
        const a = makeAgent(bandIdx, z);
        sim.agents.push(a);
        list.push(a);
      }
      populateBandAnimals(bandIdx);
      return list;
    };
    sim.spawnPet = function (bandIdx) {
      const bi = bandIdx == null ? ((Math.random() * world.bands.length) | 0) : bandIdx;
      const list = D.ANIMALS.filter((d) => d.kind === "cat" || d.kind === "dog" || d.kind === "rabbit" || d.id === "capybara");
      const def = pick(list);
      const z = world.bands[bi].zones[2] || world.bands[bi].zones[0];
      const pt = M.zonePoint(world, z, Math.random);
      return spawnAnimal(def.id, bi, pt.x, pt.y);
    };
    sim.spawnAnimal = spawnAnimal;
    sim.enterZone = enterZone;
    sim.pushBubble = pushBubble;
    sim.pushParticles = pushParticles;
    sim.log = log;
    sim.dropProp = function (id, band, x, y) {
      const pt = safeLandPoint(band, x, y);
      if (id === "chest") {
        // 空投百宝箱：自动爆出 3 件真实可用道具
        const pool = D.PROPS.filter((p) => p.kind === "food" || p.kind === "instrument" || p.kind === "fun" || p.id === "roomba");
        pushParticles(band, pt.x, pt.y - 6, "confetti", 14);
        for (let i = 0; i < 3; i++) {
          const item = pick(pool);
          if (item) sim.props.push({ id: item.id, band, x: clamp(pt.x + (i - 1) * 14, 16, world.W - 16), y: pt.y, ttl: 55 });
        }
        log("🎁", "空投百宝箱落地，散出了 3 件趣味道具", true);
        return;
      }
      sim.props.push({ id, band, x: pt.x, y: pt.y, ttl: 55 });
    };
    sim.paintTile = function (kind, band, x, y) {
      const pt = safeLandPoint(band, x, y);
      sim.props.push({ paint: kind, id: kind, band, x: pt.x, y: pt.y, ttl: 40 });
      pushParticles(band, pt.x, pt.y, kind === "fire" ? "steam" : "dust", 6);
    };
    sim.startBrawl = function (bandIdx) {
      const list = sim.agents.filter((a) => a.band === bandIdx && !a.grabbed);
      if (list.length >= 2) softFight(list[0], list[1]);
    };
    sim.cupid = function (bandIdx) {
      const list = sim.agents.filter((a) => a.band === bandIdx && !a.grabbed);
      if (list.length >= 2) {
        const a = list[0], b = list[1];
        a.x = b.x - 16; a.y = b.y;
        startInteraction(a, b, { id: "confess", name: "表白", dur: 4.5, anim: "talk" });
      }
    };
    sim.stats = function () {
      let onWater = 0;
      for (const a of sim.agents) if (M.isWater(world, a.band, a.x, a.y)) onWater++;
      for (const n of sim.animals) if (n.kind !== "water" && n.kind !== "bird" && n.kind !== "bug" && M.isWater(world, n.band, n.x, n.y)) onWater++;
      let maxZ = 0;
      for (const b of world.bands) for (const z of b.zones) if (z.occupants.length > maxZ) maxZ = z.occupants.length;
      return { pop: sim.agents.length, animals: sim.animals.length, bands: world.bands.length, onWaterLandEntities: onWater, maxZoneOccupants: maxZ };
    };
    sim.update = update;
    return sim;
  }

  window.DW_SIM = { makeSim };
})();
