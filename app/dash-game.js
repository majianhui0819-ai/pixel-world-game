/* 巴西工作台 · 纵向延展像素微缩大世界桥接层 v2（纯 LF · 零依赖）
   对外暴露 window.DashGame = { mount(host), destroy() }
   验证钩子：?gametest=1&scene=<id>&weather=<id>&bands=1..6
*/
(function () {
  "use strict";
  if (window.DashGame) return;

  const C = window.DW_CORE;
  const M = window.DW_MAP;
  const S = window.DW_SIM;
  const E = window.DW_EVENTS;
  const R = window.DW_RENDER;
  const U = window.DW_UI;
  const BH = (M && M.BH) || 240;
  const QS = new URLSearchParams(location.search);
  const TEST = QS.get("gametest") === "1";
  const REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  let inst = null;

  function isLight() {
    const root = document.documentElement;
    const style = root.getAttribute("data-style") || "";
    return root.getAttribute("data-theme") === "light"
      || style === "porcelain" || style === "cobalt"
      || document.body.classList.contains("light");
  }

  function buildScenes(startId, n) {
    const list = [];
    const start = Math.max(0, C.SCENES.findIndex((s) => s.id === startId));
    // 精选视觉反差鲜明的多层主题序列：烟火街区 → 古风水乡 → 雪国木屋 → 森林温泉 → 海滨度假 → 樱花学园
    const featured = ["hood", "watertown", "snow", "onsen", "seaside", "sakura"];
    for (let i = 0; i < n; i++) {
      if (i === 0 && startId && C.SCENE_MAP[startId]) list.push(C.SCENE_MAP[startId]);
      else {
        const fid = featured[i % featured.length];
        list.push(C.SCENE_MAP[fid] || C.SCENES[(start + i * 3) % C.SCENES.length]);
      }
    }
    return list;
  }

  function mount(host) {
    if (!host) return;
    destroy();
    if (!C || !M || !S || !E || !R || !U) {
      console.warn("[dash-world] 模块未全部加载，跳过挂载");
      return;
    }
    const canvas = host.querySelector(".dw-cv");
    if (!canvas) return;

    const cssW = Math.max(320, host.clientWidth || canvas.parentNode.clientWidth || 900);
    const scale = Math.max(1, Math.min(2, Math.floor(cssW / 420)));
    const logicalW = Math.max(320, Math.floor(cssW / scale));
    const bandsParam = Math.max(1, Math.min(6, parseInt(QS.get("bands") || "1", 10) || 1));
    const light = isLight();
    const scenes = buildScenes(QS.get("scene"), bandsParam);

    const world = M.makeWorld({ W: logicalW, bands: bandsParam, light, sceneList: scenes });
    M.rebuildTerrain(world, 0);

    const sim = S.makeSim(world, {
      population: Math.max(12, world.bands.length * 10),
      weather: C.WEATHER_MAP[QS.get("weather")] || null
    });
    const events = E.makeEvents(sim, world, { weather: !!QS.get("weather") });
    sim.encounterHook = function (kind, band) {
      if (kind === "brawl") sim.startBrawl(band | 0);
      else if (kind === "cupid") sim.cupid(band | 0);
      else if (kind === "fireworks") events.trigger("fireworks", band | 0);
    };
    if (QS.get("weather") && C.WEATHER_MAP[QS.get("weather")]) {
      events.setWeather(QS.get("weather"), true);
    }

    const renderer = R.makeRenderer(canvas, world, sim, events);
    const uiApi = {
      resizeCanvas: function () {
        const w = Math.max(320, host.clientWidth || cssW);
        renderer.resize(w);
        renderer.draw(true);
      }
    };
    const ui = U.makeUI(host, canvas, world, sim, events, renderer, uiApi);
    renderer.resize(cssW);
    ui.mount();
    renderer.draw(true); // 首帧同步绘制防黑屏

    let ro = null, mo = null;
    const state = {
      host, canvas, world, sim, events, renderer, ui,
      cssW, light, raf: 0, acc: 0, last: 0, destroyed: false, ro: null, mo: null
    };
    inst = state;
    if (TEST || QS.get("debug")) window.__DW = state;

    let pending = 0;
    function scheduleResize() {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        if (state.destroyed) return;
        const w = Math.max(320, host.clientWidth || cssW);
        const sc = Math.max(1, Math.min(2, Math.floor(w / 420)));
        const wantW = Math.round(Math.max(320, Math.floor(w / sc)) * sc);
        const wantH = Math.round(world.bands.length * BH * sc);
        if (Math.abs(canvas.width - wantW) <= 1 && Math.abs(canvas.height - wantH) <= 1) return;
        renderer.resize(w);
      });
    }
    if (window.ResizeObserver) {
      ro = new ResizeObserver(scheduleResize);
      ro.observe(host);
      state.ro = ro;
    }
    // 监听工作台在线主题切换（黑金 / 浅金 / 石墨 / 钴蓝）
    if (window.MutationObserver) {
      mo = new MutationObserver(() => {
        if (state.destroyed) return;
        const nl = isLight();
        if (nl !== world.light) {
          world.light = nl;
          state.light = nl;
          M.rebuildTerrain(world, sim.t);
          renderer.draw(true);
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-style"] });
      state.mo = mo;
    }

    const fpsCap = () => (world.bands.length > 1 ? 60 : 30);
    function frame(ts) {
      if (state.destroyed) return;
      if (!state.last) state.last = ts;
      let dt = (ts - state.last) / 1000;
      state.last = ts;
      if (dt > 0.12) dt = 0.12;
      state.acc += dt;
      const step = 1 / fpsCap();
      if (state.acc >= step) {
        const use = Math.min(state.acc, 0.1);
        state.acc = 0;
        renderer.render(REDUCE ? use * 0.5 : use);
        ui.tick(use);
      }
      state.raf = requestAnimationFrame(frame);
    }
    state.raf = requestAnimationFrame(frame);

    if (TEST) {
      window.__DW_TEST_READY = true;
      window.__DW_STATS = function () {
        const st = sim.stats();
        return {
          bands: world.bands.length,
          pop: st.pop,
          animals: st.animals,
          canvasW: canvas.width,
          canvasH: canvas.height,
          scale: renderer.pixelScale,
          visibleBands: renderer.visibleBands.length,
          weather: sim.weather ? sim.weather.id : null,
          light: world.light,
          onWaterLandEntities: st.onWaterLandEntities,
          maxZoneOccupants: st.maxZoneOccupants,
          archetypes: world.bands.map((b) => b.scene.archetype)
        };
      };
    }
    return state;
  }

  function destroy() {
    if (!inst) return;
    const s = inst;
    s.destroyed = true;
    inst = null;
    try { cancelAnimationFrame(s.raf); } catch (e) {}
    if (s.ro) { try { s.ro.disconnect(); } catch (e) {} }
    if (s.mo) { try { s.mo.disconnect(); } catch (e) {} }
    if (s.ui) { try { s.ui.destroy(); } catch (e) {} }
    if (window.__DW === s) window.__DW = null;
    window.__DW_TEST_READY = false;
  }

  window.DashGame = { mount, destroy };
})();
