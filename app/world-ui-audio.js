/* 巴西工作台 · 紧凑单行毛玻璃悬浮条 / 拖拽 / 附身 / 浮层 / 双轨音频 v2（纯 LF） */
(function () {
  "use strict";
  if (window.DW_UI) return;
  const C = window.DW_CORE;
  const M = window.DW_MAP;
  const BH = (M && M.BH) || 240;

  function makeAudio() {
    let ctx = null, noiseNode = null, gain = null, on = false;
    function toggle(flag) {
      on = !!flag;
      if (on && !ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          ctx = new AC();
          const len = ctx.sampleRate * 2;
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = buf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
          noiseNode = ctx.createBufferSource();
          noiseNode.buffer = buf; noiseNode.loop = true;
          const flt = ctx.createBiquadFilter();
          flt.type = "lowpass"; flt.frequency.value = 620;
          gain = ctx.createGain(); gain.gain.value = 0.05;
          noiseNode.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
          noiseNode.start();
        } catch (e) { /* ignore */ }
      }
      if (gain && ctx) gain.gain.value = on ? 0.05 : 0;
      if (ctx && on && ctx.state === "suspended") ctx.resume().catch(() => {});
    }
    return { toggle, stop() { try { if (noiseNode) noiseNode.stop(); if (ctx) ctx.close(); } catch (e) {} } };
  }

  function makeUI(root, canvas, world, sim, events, renderer, api) {
    const ui = { grab: false, paint: null, dragging: null, slow: 1, audioOn: false, panel: null, listeners: [] };
    const audio = makeAudio();
    const resizeCanvas = (api && api.resizeCanvas) || (() => renderer.resize(canvas.clientWidth || 800));
    const el = (tag, cls, html) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (html != null) n.innerHTML = html;
      return n;
    };
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); ui.listeners.push([t, ev, fn, o]); };

    /* ---------- 紧凑单行右上角粘性毛玻璃工具条 ---------- */
    const barWrap = el("div", "dw-bar-wrap");
    const bar = el("div", "dw-bar");
    barWrap.appendChild(bar);
    bar.setAttribute("role", "toolbar");

    const status = el("span", "dw-hud");
    bar.appendChild(el("span", "dw-dot"));
    bar.appendChild(status);
    const sep = () => bar.appendChild(el("span", "dw-sep"));
    sep();

    function mkBtn(label, title, fn, cls) {
      const b = el("button", "dw-btn" + (cls ? " " + cls : ""), label);
      b.type = "button";
      b.title = title;
      b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); fn(b); });
      bar.appendChild(b);
      return b;
    }

    const flashEl = el("div", "dw-flash");
    barWrap.appendChild(flashEl);
    function flash(msg) {
      flashEl.textContent = msg;
      flashEl.classList.add("show");
      clearTimeout(flash.t);
      flash.t = setTimeout(() => flashEl.classList.remove("show"), 2000);
    }

    function refreshBar() {
      const cb = renderer.centerBand || 0;
      const band = world.bands[cb] || world.bands[0];
      const w = sim.weather ? sim.weather.name : "晴";
      status.textContent = (band ? band.label : "小镇") + " · " + world.bands.length + "层 · " + sim.agents.length + "人 · " + w;
    }

    function addBand() {
      if (world.bands.length >= 6) { flash("已是最多 6 层大世界"); return; }
      const b = M.addBand(world, sim.t);
      if (!b) return;
      sim.reborn(world.bands.length - 1, 4);
      resizeCanvas();
      renderer.scrollToBand(world.bands.length - 1);
      flash("延伸第 " + world.bands.length + " 层 · " + b.label);
      refreshBar();
    }

    function foldToggle() {
      if (world.bands.length > 1) {
        while (world.bands.length > 1) world.bands.pop();
        world.height = BH;
        resizeCanvas();
        bFold.textContent = "⤢ 展开";
        bFold.classList.remove("on");
        flash("已收拢回第 1 层");
      } else {
        addBand();
        addBand();
        bFold.textContent = "⤢ 收起";
        bFold.classList.add("on");
      }
      refreshBar();
    }

    mkBtn("⬇ +1层", "向下无缝延伸一个全新主题街区（最多 6 层）", addBand, "dw-strong");
    const bFold = mkBtn("⤢ 展开", "展开 / 收起大世界", foldToggle);
    sep();
    mkBtn("✋", "抓人模式（拖拽跨层，悬空挣扎）", (b) => {
      ui.grab = !ui.grab;
      b.classList.toggle("on", ui.grab);
      canvas.classList.toggle("dw-grabbing", ui.grab);
    });
    mkBtn("🖌", "地形画笔：水洼/冰面/花草/篝火", (b) => {
      const modes = [null, "water", "ice", "flowers", "fire"];
      const names = { water: "水洼", ice: "冰面", flowers: "花草", fire: "篝火" };
      ui.paint = modes[(modes.indexOf(ui.paint) + 1) % modes.length];
      b.classList.toggle("on", !!ui.paint);
      flash(ui.paint ? "画笔：" + names[ui.paint] : "已关闭画笔");
    });
    mkBtn("🐾", "放一只萌宠", () => {
      const an = sim.spawnPet(renderer.centerBand);
      if (an) flash("新萌宠：" + an.def.name);
    });
    mkBtn("🎁", "空投百宝箱（爆出 3 件趣味道具）", () => {
      const cb = renderer.centerBand || 0;
      sim.dropProp("chest", cb, 40 + Math.random() * (world.W - 80), M.MAIN_Y0 + 18);
    });
    mkBtn("🎆", "放烟花", () => {
      const cb = renderer.centerBand || 0;
      for (let i = 0; i < 3; i++) events.trigger("fireworks", cb);
    });
    mkBtn("💘", "牵线", () => sim.cupid(renderer.centerBand || 0));
    mkBtn("⚡", "切换天象", () => { events.rollWeather(); refreshBar(); });
    mkBtn("⏱", "慢动作 0.25x / 1x", (b) => {
      ui.slow = ui.slow === 1 ? 0.25 : 1;
      renderer.setSlow(ui.slow);
      b.classList.toggle("on", ui.slow !== 1);
      flash("速度：" + ui.slow + "x");
    });
    mkBtn("🔇", "环境白噪音开关（默认静音）", (b) => {
      ui.audioOn = !ui.audioOn;
      audio.toggle(ui.audioOn);
      b.textContent = ui.audioOn ? "🔊" : "🔇";
      b.classList.toggle("on", ui.audioOn);
    });
    sep();
    mkBtn("📖", "居民档案 / 小镇日报 / 收藏图鉴", () => openPanel("people"));

    /* ---------- 浮层面板 ---------- */
    let panelEl = null;
    function closePanel() { if (panelEl) { panelEl.remove(); panelEl = null; } }
    function openPanel(tab, person) {
      closePanel();
      panelEl = el("div", "dw-panel");
      const xBtn = el("button", "dw-panel-x", "✕");
      xBtn.onclick = closePanel;
      panelEl.appendChild(xBtn);
      const nav = el("div", "dw-p-actions");
      [["people", "档案"], ["news", "日报"], ["codex", "图鉴"]].forEach(([k, lb]) => {
        const bt = el("button", "dw-mini", lb);
        bt.onclick = () => openPanel(k);
        nav.appendChild(bt);
      });
      panelEl.appendChild(nav);

      if (tab === "person" && person) {
        panelEl.appendChild(el("div", "dw-p-title", person.name + " <span>" + person.jobCfg.name + " · " + person.ageCfg.name + "</span>"));
        panelEl.appendChild(el("div", "dw-p-meta", person.persCfg.name + " · " + person.title + " · 🪙" + person.coins));
        const acts = el("div", "dw-p-actions");
        const renameB = el("button", "dw-mini", "改名");
        renameB.onclick = () => {
          const nn = prompt("给住民起个新名字：", person.name);
          if (nn && nn.trim()) { events.setResidentName(person.id, nn.trim()); openPanel("person", person); }
        };
        const posB = el("button", "dw-mini", person.possessed ? "交还 AI" : "附身操控(WASD)");
        posB.onclick = () => {
          if (sim.possessed && sim.possessed !== person) sim.possessed.possessed = false;
          person.possessed = !person.possessed;
          sim.possessed = person.possessed ? person : null;
          flash(person.possessed ? "WASD 操控 " + person.name : "已交还 AI");
          openPanel("person", person);
        };
        acts.appendChild(renameB); acts.appendChild(posB);
        panelEl.appendChild(acts);
        const bars = el("div", "dw-bars");
        [["体力", person.needs.energy], ["饱腹", person.needs.hunger], ["心情", person.needs.mood], ["社交", person.needs.social]].forEach(([k, v]) => {
          bars.appendChild(el("div", "dw-bar-line", "<b>" + k + "</b><i><u style='width:" + Math.round(v) + "%'></u></i>"));
        });
        panelEl.appendChild(bars);
      } else if (tab === "news") {
        const np = events.newspaper();
        panelEl.appendChild(el("div", "dw-news-h", "《小镇日报》 " + np.date));
        panelEl.appendChild(el("div", "dw-p-meta", np.banner));
        const ul = el("ul");
        np.entries.forEach((s) => ul.appendChild(el("li", "", s)));
        panelEl.appendChild(ul);
      } else if (tab === "codex") {
        panelEl.appendChild(el("div", "dw-news-h", "收藏图鉴"));
        const st = events.store;
        panelEl.appendChild(el("div", "dw-p-sub", "已发现天气 (" + Object.keys(st.seenWeather).length + ")"));
        const wt = el("div", "dw-tags"); Object.keys(st.seenWeather).forEach((k) => wt.appendChild(el("span", "", (C.WEATHER_MAP[k] && C.WEATHER_MAP[k].name) || k)));
        panelEl.appendChild(wt);
        panelEl.appendChild(el("div", "dw-p-sub", "已遇见动物 (" + Object.keys(st.seenAnimal).length + ")"));
        const at = el("div", "dw-tags"); Object.keys(st.seenAnimal).forEach((k) => at.appendChild(el("span", "", (window.DW_PROPS.ANIMAL_MAP[k] && window.DW_PROPS.ANIMAL_MAP[k].name) || k)));
        panelEl.appendChild(at);
        panelEl.appendChild(el("div", "dw-p-sub", "触发连锁 (" + Object.keys(st.seenChain).length + ")"));
        const ct = el("div", "dw-tags"); Object.keys(st.seenChain).forEach((k) => ct.appendChild(el("span", "", k)));
        panelEl.appendChild(ct);
      } else {
        const list = el("div", "dw-people");
        sim.agents.slice(0, 24).forEach((a) => {
          const row = el("button", "dw-row", a.name + " <span>" + a.jobCfg.name + " · " + a.ageCfg.name + "</span>");
          row.onclick = () => openPanel("person", a);
          list.appendChild(row);
        });
        panelEl.appendChild(list);
      }
      document.body.appendChild(panelEl);
    }

    /* ---------- 坐标转换与鼠标互动 ---------- */
    function toWorld(ev) {
      const rect = canvas.getBoundingClientRect();
      const s = renderer.pixelScale;
      const x = (ev.clientX - rect.left) / s;
      const wy = (ev.clientY - rect.top) / s;
      const band = Math.max(0, Math.min(world.bands.length - 1, Math.floor(wy / BH)));
      return { x, y: wy - band * BH, band, wy };
    }
    function pickAgent(pt) {
      return sim.agents.find((a) => a.band === pt.band && Math.hypot(a.x - pt.x, a.y - 10 - pt.y) < 14);
    }

    on(root, "mouseenter", () => bar.classList.add("show"));
    on(root, "mouseleave", () => { bar.classList.remove("show"); ui.dragging = null; });
    on(canvas, "mousedown", (ev) => {
      const pt = toWorld(ev);
      if (ui.paint) { sim.paintTile(ui.paint, pt.band, pt.x, pt.y); return; }
      const ag = pickAgent(pt);
      if (ag && ui.grab) {
        ui.dragging = ag;
        ag.grabbed = true;
        ag.moving = false;
        return;
      }
      // 点击撸宠
      const pet = sim.animals.find((n) => n.band === pt.band && Math.hypot(n.x - pt.x, n.y - pt.y) < 14);
      if (pet) {
        pet.petT = 2.5;
        sim.pushParticles(pet.band, pet.x, pet.y - 8, "heart", 4);
      }
    });
    on(window, "mousemove", (ev) => {
      if (!ui.dragging) return;
      const pt = toWorld(ev);
      ui.dragging.x = Math.max(12, Math.min(world.W - 12, pt.x));
      ui.dragging.y = Math.max(16, Math.min(BH - 10, pt.y));
      ui.dragging.band = pt.band;
    });
    on(window, "mouseup", () => {
      if (ui.dragging) {
        ui.dragging.grabbed = false;
        ui.dragging = null;
      }
    });
    on(canvas, "dblclick", (ev) => {
      const ag = pickAgent(toWorld(ev));
      if (ag) openPanel("person", ag);
    });

    /* ---------- 连续 WASD / 方向键附身控制（丝滑 6 帧迈腿！） ---------- */
    const keys = {};
    function syncMove() {
      const a = sim.possessed;
      if (!a) return;
      a.moveInput = {
        x: (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
        y: (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0)
      };
    }
    on(window, "keydown", (e) => {
      if (!sim.possessed) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        keys[k] = true; syncMove(); e.preventDefault();
      }
    });
    on(window, "keyup", (e) => {
      const k = e.key.toLowerCase();
      if (keys[k]) { keys[k] = false; syncMove(); }
    });

    sim.onToast = flash;
    events.onToast = flash;

    return {
      mount() {
        root.insertBefore(barWrap, canvas);
        refreshBar();
      },
      tick() {
        refreshBar();
      },
      destroy() {
        closePanel();
        audio.stop();
        barWrap.remove();
        for (const [t, ev, fn, o] of ui.listeners) t.removeEventListener(ev, fn, o);
        ui.listeners.length = 0;
      }
    };
  }

  window.DW_UI = { makeUI };
})();
