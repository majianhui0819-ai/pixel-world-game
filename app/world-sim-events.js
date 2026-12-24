/* 巴西工作台 · 奇遇 / 天气 / 节日 / 动态大件 v2（纯 LF）
   修复：统一 M.BH（240）；杜绝每阶段重复 spawnBig 与双倍速；打通图鉴存储。 */
(function () {
  "use strict";
  if (window.DW_EVENTS) return;
  const C = window.DW_CORE;
  const D = window.DW_PROPS;
  const M = window.DW_MAP;
  const BH = (M && M.BH) || 240;
  const LS_KEY = "dw_pixel_world_v2";

  const pick = (a) => a[(Math.random() * a.length) | 0];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

  function loadStore() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return { names: {}, seenWeather: {}, seenAnimal: {}, seenChain: {}, seenEvent: {}, days: [] };
  }
  function saveStore(s) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }

  function makeEvents(sim, world, opts) {
    const store = loadStore();
    const ev = {
      sim, world, store, active: [], props: [], cooldown: 6, t: 0,
      weatherHold: !!(opts && opts.weather), weatherTimer: rnd(55, 95),
      festivalDone: {}, onToast: null, codex: store
    };

    sim.onCodex = function (kind, id) {
      if (kind === "animal") store.seenAnimal[id] = true;
      else if (kind === "chain") store.seenChain[id] = true;
      saveStore(store);
    };

    function toast(t) { if (ev.onToast) ev.onToast(t); }

    function setWeather(id, quiet) {
      const w = C.WEATHER_MAP[id] || pick(C.WEATHERS);
      sim.weather = w;
      world.snowCover = !!w.snowCover;
      world.wet = !!w.wet;
      M.rebuildTerrain(world, sim.t);
      store.seenWeather[w.id] = true;
      saveStore(store);
      if (!quiet) toast("天气：" + w.icon + " " + w.name);
      return w;
    }
    function rollWeather() {
      const w = pick(C.WEATHERS.filter((x) => (x.rare ? Math.random() < 0.25 : true)));
      setWeather(w.id);
    }

    function spawnBig(type, band, x, y, ttl, vx, encId) {
      ev.props.push({
        type, band, x, y, ttl,
        vx: vx || (type === "train" ? 48 : type === "boat" ? 10 : 18),
        t: 0, encId: encId || ""
      });
    }

    function trigger(defId, bandIdx) {
      const def = D.ENCOUNTERS.find((e) => e.id === defId) || pick(D.ENCOUNTERS);
      const band = clamp(bandIdx === undefined ? (Math.random() * world.bands.length) | 0 : bandIdx, 0, world.bands.length - 1);
      // 烟花允许连续触发
      if (def.id !== "fireworks" && ev.active.find((e) => e.def.id === def.id)) return null;
      const bObj = world.bands[band];
      const z = bObj.zones[Math.min(2, bObj.zones.length - 1)];
      const pt = M.zonePoint(world, z, Math.random);
      const e = {
        def, band, x: pt.x, y: pt.y, stage: 0, t: 0, stageT: 0,
        stageDur: Math.max(3, def.dur / Math.max(1, def.stages.length)),
        spawned: false, done: false
      };
      ev.active.push(e);
      store.seenEvent[def.id] = true;
      saveStore(store);
      sim.log(def.icon, "奇遇 · " + def.name, def.id !== "fireworks");
      if (def.id !== "fireworks") toast(def.icon + " " + def.name);
      stageEffect(e, 0);
      return e;
    }

    function stageEffect(e, stage) {
      const d = e.def;
      const band = e.band;
      const bObj = world.bands[band];
      if (!bObj) return;
      if (stage === 0) {
        const s = d.stages[0] || d.name;
        sim.pushBubble({ band, x: e.x, y: e.y - 20 }, s, 2.6, 0);
      }
      // 仅在第 0 阶段刷出大型载具，杜绝 3 重叠
      if (!e.spawned && stage === 0) {
        e.spawned = true;
        if (d.id === "subway") {
          const ty = bObj.trackY || (M.MAIN_Y0 + 18);
          spawnBig("train", band, -60, ty, 14, 52, d.id);
        } else if (d.id === "icecream") {
          spawnBig("icecream", band, -24, M.MAIN_Y0 + 16, 16, 22, d.id);
        } else if (d.id === "boat_race" && bObj.hasRiver) {
          spawnBig("boat", band, bObj.riverEntryX, 20, 14, 0, d.id);
        } else if (d.id === "ufo") {
          spawnBig("ufo", band, -20, 68, 12, 26, d.id);
        } else if (d.id === "santa") {
          spawnBig("sleigh", band, -30, 56, 12, 34, d.id);
        }
      }
      if (d.id === "fireworks") {
        sim.pushParticles(band, rnd(40, world.W - 40), rnd(40, 120), "confetti", 24);
      } else if (d.id === "parcel" && stage === 0) {
        sim.dropProp("chest", band, e.x, e.y);
      } else if (d.id === "magic_rabbit" && stage === 0) {
        sim.spawnAnimal("rabbit", band, e.x, e.y);
      } else if (d.id === "hotspring" && stage === 0) {
        sim.spawnAnimal("capybara", band, e.x, e.y);
      }
    }

    function update(dt) {
      ev.t += dt;
      if (!ev.weatherHold) {
        ev.weatherTimer -= dt;
        if (ev.weatherTimer <= 0) { ev.weatherTimer = rnd(60, 110); rollWeather(); }
      }
      ev.cooldown -= dt;
      if (ev.cooldown <= 0) {
        ev.cooldown = rnd(12, 22);
        trigger(pick(D.ENCOUNTERS).id);
      }
      for (let i = ev.active.length - 1; i >= 0; i--) {
        const e = ev.active[i];
        e.t += dt; e.stageT += dt;
        if (e.stageT >= e.stageDur) {
          e.stageT = 0; e.stage++;
          if (e.stage >= e.def.stages.length) e.done = true;
          else stageEffect(e, e.stage);
        }
        if (e.done) ev.active.splice(i, 1);
      }
      // 载具仅在此处单次推进（修复双倍速！）
      for (let i = ev.props.length - 1; i >= 0; i--) {
        const p = ev.props[i];
        p.t += dt; p.ttl -= dt;
        if (p.type === "boat") {
          p.y += 14 * dt;
          const bObj = world.bands[p.band];
          if (bObj && bObj.hasRiver) p.x = M.riverXAt(bObj, p.y);
        } else {
          p.x += (p.vx || 18) * dt;
          if (p.type === "ufo") p.y += Math.sin(p.t * 2.5) * 8 * dt;
        }
        if (p.ttl <= 0) ev.props.splice(i, 1);
      }
    }

    function newspaper() {
      const day = new Date();
      const ds = day.getFullYear() + "-" + (day.getMonth() + 1) + "-" + day.getDate();
      const stats = sim.stats();
      const entries = sim.journal.slice(0, 8).map((e) => e.icon + " " + e.text);
      const w = sim.weather || C.WEATHER_MAP.sunny;
      return {
        date: ds,
        banner: w.icon + " " + w.name + " ｜ 小镇人口 " + stats.pop,
        headline: entries[0] || "街区风和日丽，大家正在广场喝咖啡",
        entries, stats
      };
    }

    function setResidentName(agentId, name) {
      store.names[agentId] = name;
      const a = sim.agents.find((x) => x.id === agentId);
      if (a && name) a.name = name;
      saveStore(store);
    }

    ev.update = update;
    ev.setWeather = setWeather;
    ev.rollWeather = rollWeather;
    ev.trigger = trigger;
    ev.spawnBig = spawnBig;
    ev.newspaper = newspaper;
    ev.setResidentName = setResidentName;
    ev.save = () => saveStore(store);
    return ev;
  }

  window.DW_EVENTS = { makeEvents };
})();
