/* 巴西工作台 · 全局连续视口裁剪渲染器 v2（纯 LF）
   - 取消按 Band ctx.clip() 硬切：全可见实体按全局 wy = band * BH + y 统一 Y-Sort
   - 动态水波高光 + 温泉白雾 + 烟囱炊烟 + 灯塔光束 + 预缓存暖光晕贴图
   - 精绘载具（多节地铁 / 冰淇淋车 / 乌篷船 / UFO / 雪橇）
   - 高清 1× 屏幕分辨率防重叠中文气泡（告别 4px 像素噪点字）
   - 天气粒子按视口高度均匀生成，颜色锁定绝不闪烁
*/
(function () {
  "use strict";
  if (window.DW_RENDER) return;
  const C = window.DW_CORE;
  const S = window.DW_SPR;
  const M = window.DW_MAP;
  const BH = (M && M.BH) || 240;

  function makeGlowTex(color) {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const g = cv.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grd.addColorStop(0, C.alpha(color, 0.42));
    grd.addColorStop(0.45, C.alpha(color, 0.14));
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return cv;
  }

  function makeRenderer(canvas, world, sim, events) {
    const ctx = canvas.getContext("2d");
    const glowCache = new Map();
    const r = {
      canvas, ctx, world, sim, events,
      pixelScale: 2, cssW: 0, slow: 1,
      weatherP: [], visibleBands: [], centerBand: 0, ambientT: 0
    };

    function getGlow(color) {
      if (!glowCache.has(color)) glowCache.set(color, makeGlowTex(color));
      return glowCache.get(color);
    }

    function resize(cssW) {
      const w = Math.max(320, cssW || 800);
      const scale = Math.max(1, Math.min(2, Math.floor(w / 420)));
      const logicalW = Math.max(320, Math.floor(w / scale));
      const changedW = logicalW !== world.W;
      const targetW = Math.round(logicalW * scale);
      const targetH = Math.round(world.bands.length * BH * scale);
      r.pixelScale = scale;
      r.cssW = w;
      canvas.style.width = Math.round(w) + "px";
      canvas.style.height = targetH + "px";
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (changedW) {
        world.W = logicalW;
        M.rebuildTerrain(world, sim ? sim.t : 0);
        for (const a of (sim ? sim.agents : [])) a.x = Math.min(a.x, world.W - 14);
      }
      ctx.imageSmoothingEnabled = false;
      drawVisible(true);
    }

    function viewRange() {
      const rect = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const top = Math.max(0, -rect.top);
      const bottom = Math.min(rect.height, vh - rect.top);
      const scale = r.pixelScale;
      const b0 = Math.max(0, Math.floor(top / (BH * scale)));
      const b1 = Math.min(world.bands.length - 1, Math.floor(Math.max(0, bottom) / (BH * scale)));
      const midY = (top + bottom) / 2;
      r.centerBand = Math.max(0, Math.min(world.bands.length - 1, Math.floor(midY / (BH * scale))));
      return { top, bottom, b0, b1 };
    }

    /* ---------- 精绘大型载具 ---------- */
    function drawBig(p, wy) {
      const x = Math.round(p.x), y = Math.round(wy);
      ctx.save();
      if (p.type === "train") {
        // 两节精致像素地铁
        for (let c = 0; c < 2; c++) {
          const tx = x + c * 62;
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.fillRect(tx + 2, y + 6, 58, 5);
          ctx.fillStyle = "#241a24";
          ctx.fillRect(tx - 1, y - 13, 60, 20);
          ctx.fillStyle = "#e6eaf0";
          ctx.fillRect(tx, y - 12, 58, 18);
          ctx.fillStyle = "#3ba8c4";
          ctx.fillRect(tx, y - 2, 58, 4);
          // 发光车窗
          for (let wx = 4; wx < 52; wx += 11) {
            ctx.fillStyle = "#2b384c";
            ctx.fillRect(tx + wx, y - 9, 8, 6);
            ctx.fillStyle = "#ffe596";
            ctx.fillRect(tx + wx + 1, y - 8, 6, 4);
          }
          // 车头灯
          if (c === 1) { ctx.fillStyle = "#fff5b8"; ctx.fillRect(tx + 56, y - 4, 2, 3); }
        }
      } else if (p.type === "icecream") {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(x - 16, y + 3, 36, 4);
        ctx.fillStyle = "#241a24";
        ctx.fillRect(x - 17, y - 13, 36, 17);
        ctx.fillStyle = "#fff8ee";
        ctx.fillRect(x - 16, y - 12, 34, 15);
        ctx.fillStyle = "#f27ca0";
        ctx.fillRect(x - 16, y - 12, 34, 4);
        ctx.fillStyle = "#7cc8e8";
        ctx.fillRect(x - 12, y - 7, 14, 6);
        ctx.fillStyle = "#2e3440";
        ctx.fillRect(x - 12, y + 2, 5, 4);
        ctx.fillRect(x + 8, y + 2, 5, 4);
      } else if (p.type === "boat") {
        ctx.fillStyle = "rgba(180,235,255,0.45)";
        ctx.fillRect(x - 8, y + 6, 16, 2);
        ctx.fillStyle = "#241a24";
        ctx.fillRect(x - 7, y - 9, 14, 16);
        ctx.fillStyle = "#6e462c";
        ctx.fillRect(x - 6, y - 8, 12, 14);
        ctx.fillStyle = "#3a2e2e"; // 乌篷
        ctx.fillRect(x - 5, y - 4, 10, 7);
        ctx.fillStyle = "#e8543c";
        ctx.fillRect(x - 1, y + 5, 2, 2);
      } else if (p.type === "ufo") {
        ctx.fillStyle = "rgba(120,255,190,0.16)";
        ctx.beginPath();
        ctx.moveTo(x - 6, y + 2); ctx.lineTo(x + 6, y + 2);
        ctx.lineTo(x + 18, y + 36); ctx.lineTo(x - 18, y + 36);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#241a24";
        ctx.fillRect(x - 12, y - 4, 24, 7);
        ctx.fillStyle = "#98a8bc";
        ctx.fillRect(x - 11, y - 3, 22, 5);
        ctx.fillStyle = "#72f2c8";
        ctx.fillRect(x - 6, y - 7, 12, 4);
        ctx.fillRect(x - 8, y, 2, 2); ctx.fillRect(x + 6, y, 2, 2);
      } else if (p.type === "sleigh") {
        ctx.fillStyle = "#241a24"; ctx.fillRect(x - 14, y - 6, 28, 10);
        ctx.fillStyle = "#c43e38"; ctx.fillRect(x - 13, y - 5, 26, 8);
        ctx.fillStyle = "#f2c84b"; ctx.fillRect(x - 14, y + 3, 28, 2);
      }
      ctx.restore();
    }

    /* ---------- 地形画笔特效 ---------- */
    function drawPaint(p, wy) {
      const x = Math.round(p.x), y = Math.round(wy);
      if (p.paint === "water") {
        ctx.fillStyle = "rgba(70,165,215,0.62)";
        ctx.beginPath(); ctx.ellipse(x, y, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(220,248,255,0.45)";
        ctx.fillRect(x - 5, y - 2, 4, 1);
      } else if (p.paint === "ice") {
        ctx.fillStyle = "rgba(180,232,255,0.75)";
        ctx.beginPath(); ctx.ellipse(x, y, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - 6, y - 2, 8, 1);
      } else if (p.paint === "flowers") {
        const cols = ["#f47aa0", "#f8d85c", "#a0e078", "#f8f4ed"];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(x - 8 + i * 3, y - 2 + (i % 2) * 3, 2, 2);
        }
      } else if (p.paint === "fire") {
        const fl = Math.floor(r.ambientT * 10) % 2;
        ctx.fillStyle = "#5c3f28"; ctx.fillRect(x - 5, y, 10, 3);
        ctx.fillStyle = "#ff6a2c"; ctx.fillRect(x - 4, y - 5 - fl, 8, 6);
        ctx.fillStyle = "#ffe066"; ctx.fillRect(x - 2, y - 3 - fl, 4, 4);
      }
    }

    /* ---------- 持续环境微动（动态水波 / 烟囱炊烟 / 温泉白雾 / 暖光晕） ---------- */
    function drawBandAmbience(band, top) {
      const t = r.ambientT;
      // 河道流动波光
      if (band.hasRiver) {
        ctx.fillStyle = world.light ? "rgba(255,255,255,0.42)" : "rgba(185,235,255,0.28)";
        for (let i = 0; i < 6; i++) {
          const ry = (t * 14 + i * 38) % BH;
          if (ry > M.MAIN_Y0 - 4 && ry < M.MAIN_Y1 + 4) continue;
          const rx = M.riverXAt(band, ry) + Math.sin(t * 2 + i) * 10 - 4;
          ctx.fillRect(Math.round(rx), Math.round(top + ry), 7, 1);
        }
      }
      // 锚点动态特效
      const isDark = !world.light;
      for (const em of (band.emitters || [])) {
        const ey = top + em.y;
        if (em.kind === "smoke") {
          for (let k = 0; k < 3; k++) {
            const p = ((t * 0.45 + k * 0.33) % 1);
            ctx.fillStyle = "rgba(240,244,248," + ((1 - p) * 0.45).toFixed(2) + ")";
            const sz = 3 + p * 4;
            ctx.fillRect(Math.round(em.x + p * 8 - sz / 2), Math.round(ey - p * 18), Math.round(sz), Math.round(sz));
          }
        } else if (em.kind === "steam") {
          for (let k = 0; k < 4; k++) {
            const p = ((t * 0.35 + k * 0.25) % 1);
            ctx.fillStyle = "rgba(245,252,255," + ((1 - p) * 0.38).toFixed(2) + ")";
            const ox = Math.sin(k * 2.1 + t) * (em.w * 0.28);
            ctx.fillRect(Math.round(em.x + ox - 3), Math.round(ey - p * 14), 6 + Math.round(p * 4), 3);
          }
        } else if (em.kind === "glow" && (isDark || (sim.weather && sim.weather.lamp > 0.5))) {
          const tex = getGlow(em.color || "#ffd270");
          const rad = em.r || 20;
          ctx.drawImage(tex, em.x - rad, ey - rad, rad * 2, rad * 2);
        } else if (em.kind === "beacon") {
          const ang = t * 1.4;
          ctx.save();
          ctx.translate(em.x, ey);
          ctx.rotate(ang);
          ctx.fillStyle = "rgba(255,244,180,0.22)";
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(54, -9); ctx.lineTo(54, 9); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }

    /* ---------- 高清 1× 屏幕层中文防重叠气泡 ---------- */
    function drawBubblesHD(scale, y0, y1) {
      if (!sim.bubbles || !sim.bubbles.length) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = '500 11px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = "middle";
      const placed = [];
      const light = !!world.light;

      for (const bu of sim.bubbles) {
        const wy = bu.band * BH + bu.y;
        if (wy < y0 - 20 || wy > y1 + 20) continue;
        const txt = String(bu.text || "").slice(0, 16);
        const tw = ctx.measureText(txt).width;
        const bw = Math.max(28, tw + 14);
        const bh = 20;
        let sx = Math.round(bu.x * scale - bw / 2);
        let sy = Math.round((wy - 30) * scale - bh);
        sx = Math.max(8, Math.min(canvas.width - bw - 8, sx));
        // 防重叠轻推
        for (const r2 of placed) {
          if (sx < r2.x + r2.w + 4 && sx + bw + 4 > r2.x && Math.abs(sy - r2.y) < bh + 3) {
            sy = r2.y - bh - 4;
          }
        }
        placed.push({ x: sx, y: sy, w: bw, h: bh });

        const alpha = Math.min(1, bu.ttl * 1.8);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = light ? "rgba(255,255,255,0.92)" : "rgba(18,22,32,0.88)";
        ctx.strokeStyle = light ? "rgba(30,41,59,0.18)" : "rgba(244,232,204,0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const rad = 7;
        ctx.roundRect ? ctx.roundRect(sx, sy, bw, bh, rad) : ctx.rect(sx, sy, bw, bh);
        ctx.fill(); ctx.stroke();

        // 小三角
        ctx.fillStyle = light ? "rgba(255,255,255,0.92)" : "rgba(18,22,32,0.88)";
        ctx.beginPath();
        ctx.moveTo(sx + bw / 2 - 4, sy + bh);
        ctx.lineTo(sx + bw / 2 + 4, sy + bh);
        ctx.lineTo(sx + bw / 2, sy + bh + 4);
        ctx.closePath(); ctx.fill();

        ctx.fillStyle = light ? "#1e293b" : "#f4f1ea";
        ctx.fillText(txt, sx + 7, sy + bh / 2 + 0.5);
      }
      ctx.restore();
    }

    /* ---------- 稳定不闪烁的天气粒子（按可见视口均匀分布） ---------- */
    function drawWeather(y0, y1) {
      const w = sim.weather;
      if (!w || w.particle === "none") return;
      const count = Math.min(110, Math.max(12, Math.round((w.count || 30) * 0.6)));
      const hSpan = Math.max(BH, y1 - y0);
      while (r.weatherP.length < count) {
        r.weatherP.push({
          x: Math.random() * world.W, y: Math.random() * hSpan,
          sp: 0.7 + Math.random() * 0.7,
          col: w.particle === "petal" ? (Math.random() < 0.5 ? "#f8c8da" : "#f2a0bc")
            : w.particle === "leaf" ? (Math.random() < 0.5 ? "#e8a848" : "#d87a38")
            : w.particle === "firefly" ? "#e8ff88" : "#ffffff"
        });
      }
      if (w.tintA > 0) {
        ctx.fillStyle = C.alpha(w.tint, world.light ? w.tintA * 0.45 : w.tintA * 0.7);
        ctx.fillRect(0, y0, world.W, hSpan);
      }
      for (let i = 0; i < count; i++) {
        const p = r.weatherP[i];
        p.y += (w.particle === "rain" ? 130 : w.particle === "snow" ? 20 : 18) * p.sp * 0.016;
        p.x += (w.particle === "rain" ? -26 : Math.sin(r.ambientT + i) * 8) * 0.016;
        if (p.y > hSpan) { p.y = 0; p.x = Math.random() * world.W; }
        if (p.x < 0) p.x += world.W;
        if (p.x > world.W) p.x -= world.W;
        ctx.fillStyle = p.col;
        const px = Math.round(p.x), py = Math.round(y0 + p.y);
        if (w.particle === "rain") { ctx.globalAlpha = 0.42; ctx.fillRect(px, py, 1, 5); }
        else if (w.particle === "snow") { ctx.globalAlpha = 0.85; ctx.fillRect(px, py, 2, 2); }
        else if (w.particle === "firefly") { ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(r.ambientT * 2 + i)); ctx.fillRect(px, py, 2, 2); }
        else { ctx.globalAlpha = 0.8; ctx.fillRect(px, py, 2, 2); }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- 全局连续主绘制（零 Band clip 硬切！） ---------- */
    function drawVisible(force) {
      const v = viewRange();
      if (!force && v.bottom <= 0) return;
      const scale = r.pixelScale;
      const y0 = Math.max(0, v.top / scale - 16);
      const y1 = Math.min(world.bands.length * BH, v.bottom / scale + 16);
      if (y1 <= y0) return;

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, y0, world.W, y1 - y0);

      // 1. 静态地形层（按可见 Band 贴出离屏缓存）
      r.visibleBands = [];
      for (let b = v.b0; b <= v.b1; b++) {
        const band = world.bands[b];
        if (!band) continue;
        r.visibleBands.push(b);
        if (band.terrain) ctx.drawImage(band.terrain, 0, b * BH, world.W, BH);
      }

      // 2. 地面画笔与掉落道具
      for (const p of (sim.props || [])) {
        const wy = p.band * BH + p.y;
        if (wy < y0 - 20 || wy > y1 + 20) continue;
        if (p.paint) drawPaint(p, wy);
        else S.drawPropIcon(ctx, p.id, p.x, wy, 1);
      }

      // 3. 全局统一 Y-Sort 实体层（跨层无缝行走不切平！）
      const ents = [];
      for (const a of sim.agents) {
        const wy = a.band * BH + a.y;
        if (wy >= y0 - 34 && wy <= y1 + 34) ents.push({ wy, kind: "p", ref: a });
      }
      for (const n of sim.animals) {
        const wy = n.band * BH + n.y;
        if (wy >= y0 - 26 && wy <= y1 + 26) ents.push({ wy, kind: "a", ref: n });
      }
      for (const bg of (events && events.props) || []) {
        const wy = bg.band * BH + bg.y;
        if (wy >= y0 - 50 && wy <= y1 + 50) ents.push({ wy, kind: "b", ref: bg });
      }
      ents.sort((p, q) => p.wy - q.wy);

      for (const e of ents) {
        if (e.kind === "p") {
          const a = e.ref;
          if (a.possessed) {
            ctx.strokeStyle = "rgba(255,220,130,0.85)";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(a.x, e.wy + 1, 8, 3.5, 0, 0, Math.PI * 2); ctx.stroke();
          }
          // 柔和 45° 脚底投影
          if (a.state !== "onsen") {
            ctx.fillStyle = "rgba(10,14,20,0.28)";
            ctx.beginPath(); ctx.ellipse(a.x + (a.grabbed ? 2 : 0), e.wy + (a.grabbed ? 8 : 0.5), 5.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
          }
          const origY = a.y;
          a.y = e.wy;
          S.drawPerson(ctx, a, r.ambientT);
          a.y = origY;
        } else if (e.kind === "a") {
          const n = e.ref;
          if (n.kind !== "water") {
            ctx.fillStyle = "rgba(10,14,20,0.24)";
            ctx.beginPath(); ctx.ellipse(n.x, e.wy + 0.5, 4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
          }
          const origY = n.y;
          n.y = e.wy;
          S.drawAnimal(ctx, n, r.ambientT);
          n.y = origY;
        } else {
          drawBig(e.ref, e.wy);
        }
      }

      // 4. 环境微动（水波、烟囱炊烟、温泉白雾、暖光晕）
      for (const b of r.visibleBands) {
        const band = world.bands[b];
        if (band) drawBandAmbience(band, b * BH);
      }

      // 5. 粒子层
      for (const pt of (sim.particles || [])) {
        const wy = pt.band * BH + pt.y;
        if (wy < y0 - 10 || wy > y1 + 10) continue;
        ctx.fillStyle = pt.color || "#ffffff";
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.ttl));
        const sz = pt.kind === "steam" || pt.kind === "smoke" ? 3 : 2;
        ctx.fillRect(Math.round(pt.x), Math.round(wy), sz, sz);
      }
      ctx.globalAlpha = 1;

      // 6. 天气层
      drawWeather(y0, y1);

      // 7. 高清 1× 防重叠中文气泡
      drawBubblesHD(scale, y0, y1);
    }

    r.resize = resize;
    r.draw = drawVisible;
    r.render = function (dt) {
      const use = dt * r.slow;
      r.ambientT += use;
      sim.update(use);
      if (events && events.update) events.update(use);
      drawVisible(false);
    };
    r.setSlow = function (v) { r.slow = v; };
    r.scrollToBand = function (idx) {
      const rect = canvas.getBoundingClientRect();
      const target = window.scrollY + rect.top + idx * BH * r.pixelScale - 60;
      window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
    };
    return r;
  }

  window.DW_RENDER = { makeRenderer };
})();
