/* 巴西工作台 · 高精像素精灵库 v2（纯 LF）
   核心升级：
   - 4 邻域自动像素完美 1px 外轮廓管线（LRU 离屏缓存，零脱框、零鬼影）
   - 2.5 头身《星露谷》比例：16×26~19×29 精致分层人物 + 2×2 眼神高光双眸
   - 真·三朝向（正 down / 背 up / 真侧 right + left 镜像）
   - 6 帧自然步态 + 13 套清晰骨骼姿态（idle/walk/sit/sleep/onsen/talk/eat/work/pet/dance/bonk/grabbed/skate）
   - 全 33 种动物（补齐垂耳兔 rabbit）统一 1px 描边 + 动态步态/摇尾/拍翅/游水
   - 完整保留 100+ drawPropIcon 与 drawFurniture 资产
*/
(function () {
  "use strict";
  if (window.DW_SPR) return;
  const C = window.DW_CORE;
  const OUT = "#231a24";
  const OUT_R = 35, OUT_G = 26, OUT_B = 36;

  function rect(g, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function circle(g, cx, cy, r, c) {
    const rr = Math.ceil(r);
    const r2 = r * r;
    g.fillStyle = c;
    for (let y = -rr; y <= rr; y++) {
      const w = Math.sqrt(Math.max(0, r2 - y * y));
      if (w <= 0.08) continue;
      const x0 = Math.round(cx - w), x1 = Math.round(cx + w);
      g.fillRect(x0, Math.round(cy + y), Math.max(1, x1 - x0), 1);
    }
  }
  function roundRect(g, x, y, w, h, r, c) {
    rect(g, x + r, y, w - r * 2, h, c);
    rect(g, x, y + r, w, h - r * 2, c);
    circle(g, x + r, y + r, r, c);
    circle(g, x + w - r, y + r, r, c);
    circle(g, x + r, y + h - r, r, c);
    circle(g, x + w - r, y + h - r, r, c);
  }

  /* ---------- 自动 4 邻域 1px 轮廓渲染器（LRU 缓存） ---------- */
  const cache = new Map();
  const MAX_CACHE = 420;
  let scratch = null, scratchCtx = null;

  function ensureScratch(w, h) {
    if (!scratch) {
      scratch = document.createElement("canvas");
      scratch.width = w; scratch.height = h;
      scratchCtx = scratch.getContext("2d", { willReadFrequently: true });
    } else if (scratch.width < w || scratch.height < h) {
      scratch.width = Math.max(scratch.width, w);
      scratch.height = Math.max(scratch.height, h);
    }
    scratchCtx.clearRect(0, 0, w, h);
    scratchCtx.imageSmoothingEnabled = false;
    return scratchCtx;
  }

  function applyOutline(ctx, w, h) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] > 140) solid[i] = 1;
    }
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        if (solid[i]) continue;
        if (solid[i - 1] || solid[i + 1] || solid[i - w] || solid[i + w]) {
          const o = i * 4;
          d[o] = OUT_R; d[o + 1] = OUT_G; d[o + 2] = OUT_B; d[o + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function drawOutlined(key, w, h, drawFn) {
    if (key && cache.has(key)) {
      const c = cache.get(key);
      cache.delete(key);
      cache.set(key, c);
      return c;
    }
    const g = ensureScratch(w, h);
    drawFn(g);
    applyOutline(g, w, h);
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    out.getContext("2d").drawImage(scratch, 0, 0, w, h, 0, 0, w, h);
    if (key) {
      if (cache.size >= MAX_CACHE) {
        const oldest = cache.keys().next().value;
        cache.delete(oldest);
      }
      cache.set(key, out);
    }
    return out;
  }

  /* ---------- 身体比例 ---------- */
  function bodyMetrics(ageId, build) {
    const base = { child: 19, youth: 25, middle: 26, elder: 24 }[ageId] || 25;
    const bH = build ? (0.96 + (build.h - 1) * 0.55) : 1;
    const bW = build ? (0.96 + (build.w - 1) * 0.65) : 1;
    const headW = Math.round((ageId === "child" ? 11 : 10) * (ageId === "child" ? 1 : (0.95 + bW * 0.05)));
    const headH = ageId === "child" ? 9 : 10;
    const torsoW = Math.round((ageId === "child" ? 8 : 9) * bW);
    const torsoH = Math.round((ageId === "child" ? 5 : 7) * bH);
    const legH = Math.round((ageId === "child" ? 4 : 6) * bH);
    return { H: base, headW, headH, torsoW, torsoH, legH };
  }

  /* ---------- 高精发型 ---------- */
  function paintHair(g, style, cx, topY, hw, hh, color, dir, ageId) {
    const c = ageId === "elder" ? C.mix(color, "#edeae4", 0.72) : color;
    const dk = C.mix(c, "#1a141c", 0.28);
    const hi = C.mix(c, "#fff5e6", 0.32);
    const x0 = Math.round(cx - hw / 2);

    if (style === "bald") {
      rect(g, x0 + 2, topY + 1, 3, 2, C.alpha("#ffffff", 0.32));
      return;
    }
    if (dir === "up") {
      rect(g, x0 - 1, topY - 1, hw + 2, hh - 1, c);
      rect(g, x0, topY, hw, 2, hi);
      rect(g, x0 - 1, topY + hh - 3, hw + 2, 2, dk);
      if (style === "pony" || style === "manbun") rect(g, cx - 2, topY + hh - 2, 4, 5, dk);
      if (style === "twin") {
        rect(g, x0 - 3, topY + 3, 3, 7, dk);
        rect(g, x0 + hw, topY + 3, 3, 7, dk);
      }
      if (style === "bun") rect(g, cx - 2, topY - 4, 4, 3, c);
      if (style === "long" || style === "wave" || style === "braid") rect(g, x0 - 1, topY + 4, hw + 2, 9, dk);
      return;
    }
    if (dir === "right") {
      rect(g, x0 - 1, topY - 1, hw + 1, 4, c);
      rect(g, x0 - 2, topY + 2, 5, hh - 2, c);
      rect(g, x0 + 1, topY, hw - 2, 1, hi);
      if (style === "pony") rect(g, x0 - 4, topY + 3, 3, 6, dk);
      if (style === "bun") rect(g, x0 - 4, topY - 2, 4, 4, c);
      if (style === "long" || style === "wave" || style === "braid") rect(g, x0 - 2, topY + 4, 4, 9, dk);
      if (style === "afro") { circle(g, cx - 1, topY + 1, 6, c); rect(g, cx - 2, topY - 3, 3, 1, hi); }
      return;
    }
    // 正面分层发型 + 顶部高光丝
    rect(g, x0 - 1, topY - 1, hw + 2, 4, c);
    rect(g, x0 - 1, topY + 2, 2, 5, c);
    rect(g, x0 + hw - 1, topY + 2, 2, 5, c);
    rect(g, x0 + 1, topY, hw - 3, 1, hi);
    if (style === "messy") {
      rect(g, x0 - 1, topY - 2, 2, 2, c);
      rect(g, cx, topY - 3, 2, 2, c);
      rect(g, x0 + hw - 2, topY - 2, 2, 2, dk);
    } else if (style === "long" || style === "wave") {
      rect(g, x0 - 2, topY + 3, 3, 10, dk);
      rect(g, x0 + hw - 1, topY + 3, 3, 10, dk);
      rect(g, x0 - 1, topY + 2, hw + 2, 2, c);
    } else if (style === "bob") {
      rect(g, x0 - 2, topY + 3, 2, 7, c);
      rect(g, x0 + hw, topY + 3, 2, 7, c);
      rect(g, x0 - 2, topY + 9, 2, 1, dk);
      rect(g, x0 + hw, topY + 9, 2, 1, dk);
    } else if (style === "twin") {
      rect(g, x0 - 3, topY + 3, 2, 7, c);
      rect(g, x0 + hw + 1, topY + 3, 2, 7, c);
      rect(g, x0 - 2, topY + 2, 2, 1, "#e8647c");
      rect(g, x0 + hw, topY + 2, 2, 1, "#e8647c");
    } else if (style === "pony") {
      rect(g, x0 + hw - 1, topY + 2, 3, 6, dk);
      rect(g, x0 + hw - 1, topY + 1, 2, 1, "#e8647c");
    } else if (style === "bun" || style === "manbun") {
      rect(g, cx - 2, topY - 4, 4, 3, c);
      rect(g, cx - 1, topY - 3, 2, 1, hi);
    } else if (style === "afro") {
      // 蓬松爆炸头只围在额头上方与两侧，绝不遮脸！
      circle(g, cx, topY - 1, hw * 0.56, c);
      circle(g, cx - 5, topY + 2, 2.8, c);
      circle(g, cx + 5, topY + 2, 2.8, c);
      rect(g, cx - 2, topY - 4, 3, 1, hi);
    } else if (style === "dread" || style === "curly") {
      for (let ox = -1; ox <= hw; ox += 2) {
        rect(g, x0 + ox, topY + 2, 1, style === "dread" ? 9 : 4, ox % 4 === 0 ? dk : c);
      }
    } else if (style === "braid") {
      rect(g, x0 - 2, topY + 4, 2, 9, dk);
    } else if (style === "slick") {
      rect(g, x0, topY - 1, hw, 3, dk);
      rect(g, x0 + 1, topY - 1, hw - 3, 1, hi);
    }
    // 刘海缺口增加立体感
    rect(g, cx - 2, topY + 2, 2, 1, c);
    rect(g, cx + 1, topY + 2, 2, 1, c);
  }

  /* ---------- 帽子 ---------- */
  function paintHat(g, hat, cx, topY, hw, color, accent) {
    if (!hat || hat === "none") return;
    const x0 = Math.round(cx - hw / 2);
    if (hat === "chef") {
      rect(g, x0, topY - 6, hw, 5, "#f8f6f0");
      rect(g, x0 + 1, topY - 7, hw - 2, 2, "#ffffff");
      rect(g, x0, topY - 1, hw, 2, "#e2ddd2");
    } else if (hat === "cap") {
      rect(g, x0 - 1, topY - 2, hw + 2, 4, color);
      rect(g, x0 + 1, topY + 1, hw + 2, 1, C.mix(color, "#000000", 0.3));
      rect(g, x0, topY - 2, hw - 2, 1, C.alpha("#ffffff", 0.28));
    } else if (hat === "helmet") {
      rect(g, x0 - 1, topY - 3, hw + 2, 5, color);
      rect(g, x0, topY - 1, hw, 1, "#ffe868");
    } else if (hat === "straw") {
      rect(g, x0 - 3, topY, hw + 6, 2, "#e6c373");
      rect(g, x0, topY - 3, hw, 3, "#e6c373");
      rect(g, x0, topY - 1, hw, 1, accent || "#c9463c");
    } else if (hat === "beanie") {
      rect(g, x0 - 1, topY - 3, hw + 2, 5, color);
      rect(g, cx - 1, topY - 5, 2, 2, accent || "#fff5e6");
    } else if (hat === "beret") {
      rect(g, x0 - 2, topY - 3, hw + 3, 4, color);
      rect(g, x0 + 2, topY - 4, 3, 1, C.alpha("#ffffff", 0.25));
    } else if (hat === "top") {
      rect(g, x0 - 2, topY, hw + 4, 1, "#2a2733");
      rect(g, x0 + 1, topY - 6, hw - 2, 6, "#2f2c3a");
      rect(g, x0 + 1, topY - 2, hw - 2, 1, accent || "#d4af37");
    } else if (hat === "hood") {
      rect(g, x0 - 2, topY - 2, hw + 4, 6, color);
    }
  }

  /* ---------- 五官与表情 ---------- */
  function paintFace(g, p, cx, topY, hw, hh, dir, expr) {
    const eyeY = topY + 4;
    const eyeC = p.eye || "#241a20";
    const blushC = C.alpha("#ef7e8e", expr === "blush" || p.blush > 0.2 ? 0.72 : 0.36);

    if (dir === "right") {
      // 侧面鼻子 + 单眼高光
      rect(g, cx + 4, eyeY + 1, 1, 2, p.skin);
      if (expr === "blink" || expr === "sleep") {
        rect(g, cx + 1, eyeY + 1, 2, 1, eyeC);
      } else {
        rect(g, cx + 1, eyeY, 2, 2, eyeC);
        rect(g, cx + 1, eyeY, 1, 1, "#ffffff");
      }
      rect(g, cx, eyeY + 2, 2, 1, blushC);
      if (p.beard) rect(g, cx + 1, eyeY + 3, 3, 2, p.hairColor);
      return;
    }

    const ex1 = cx - 3, ex2 = cx + 1;
    if (expr === "blink" || expr === "sleep") {
      rect(g, ex1, eyeY + 1, 2, 1, eyeC);
      rect(g, ex2, eyeY + 1, 2, 1, eyeC);
    } else if (expr === "dizzy") {
      rect(g, ex1, eyeY, 2, 2, "#241a20");
      rect(g, ex2, eyeY, 2, 2, "#241a20");
      rect(g, ex1 + 1, eyeY + 1, 1, 1, "#ffffff");
      rect(g, ex2, eyeY + 1, 1, 1, "#ffffff");
    } else if (expr === "happy" || expr === "smile") {
      rect(g, ex1, eyeY, 2, 2, eyeC);
      rect(g, ex2, eyeY, 2, 2, eyeC);
      rect(g, ex1, eyeY, 1, 1, "#ffffff");
      rect(g, ex2, eyeY, 1, 1, "#ffffff");
      rect(g, cx - 1, eyeY + 3, 2, 1, "#a8524f");
    } else if (expr === "angry") {
      rect(g, ex1, eyeY - 1, 2, 1, eyeC);
      rect(g, ex2, eyeY - 1, 2, 1, eyeC);
      rect(g, ex1, eyeY, 2, 2, eyeC);
      rect(g, ex2, eyeY, 2, 2, eyeC);
      rect(g, cx - 1, eyeY + 3, 2, 1, "#7c2e2e");
    } else if (expr === "surprised" || expr === "grabbed") {
      rect(g, ex1, eyeY, 2, 2, eyeC);
      rect(g, ex2, eyeY, 2, 2, eyeC);
      rect(g, ex1, eyeY, 1, 1, "#ffffff");
      rect(g, ex2, eyeY, 1, 1, "#ffffff");
      rect(g, cx - 1, eyeY + 3, 2, 2, "#7c2e2e");
    } else {
      rect(g, ex1, eyeY, 2, 2, eyeC);
      rect(g, ex2, eyeY, 2, 2, eyeC);
      rect(g, ex1, eyeY, 1, 1, "#ffffff");
      rect(g, ex2, eyeY, 1, 1, "#ffffff");
    }
    // 软萌腮红
    rect(g, cx - 4, eyeY + 2, 2, 1, blushC);
    rect(g, cx + 2, eyeY + 2, 2, 1, blushC);

    if (p.beard) {
      rect(g, cx - 3, topY + hh - 3, 6, 3, C.mix(p.hairColor, "#1e161c", 0.15));
    }
    if (p.glasses) {
      // 精致半透细镜框，透出清晰 2×2 眼神高光
      rect(g, ex1 - 1, eyeY - 1, 4, 1, "#4c5870");
      rect(g, ex2 - 1, eyeY - 1, 4, 1, "#4c5870");
      rect(g, cx - 1, eyeY, 2, 1, "#4c5870");
      rect(g, ex1 - 1, eyeY, 1, 2, "#4c5870");
      rect(g, ex2 + 2, eyeY, 1, 2, "#4c5870");
      rect(g, ex1, eyeY, 2, 2, eyeC);
      rect(g, ex2, eyeY, 2, 2, eyeC);
      rect(g, ex1, eyeY, 1, 1, "#e8f6ff");
      rect(g, ex2, eyeY, 1, 1, "#e8f6ff");
    }
    if (p.headphones) {
      rect(g, cx - hw / 2 - 2, topY + 3, 2, 4, "#303646");
      rect(g, cx + hw / 2, topY + 3, 2, 4, "#303646");
      rect(g, cx - hw / 2 - 1, topY - 1, hw + 2, 1, "#4a5368");
    }
  }

  /* ---------- 人物主绘制（13 套姿态 + 6 帧步态 + 自动 1px 外轮廓） ---------- */
  function drawPerson(ctx, p, t) {
    const build = C.BUILD_MAP[p.build] || C.BUILDS[0];
    const m = bodyMetrics(p.age, build);
    const dir = p.dir || "down";
    const pose = p.grabbed ? "grabbed"
      : p.pose ? p.pose
      : p.state === "sleep" ? "sleep"
      : p.state === "sit" ? "sit"
      : p.state === "onsen" ? "onsen"
      : p.state === "talk" ? "talk"
      : p.state === "eat" ? "eat"
      : p.state === "work" ? "work"
      : p.state === "pet" ? "pet"
      : p.state === "dance" ? "dance"
      : p.state === "bonk" ? "bonk"
      : p.state === "skate" ? "skate"
      : p.moving ? "walk" : "idle";

    // 量化帧号（高缓存命中率且丝滑 6 帧）
    const wFrame = pose === "walk" ? (Math.floor((p.walkPhase || 0) * 1.4) % 6) : 0;
    const iFrame = (pose === "idle" || pose === "talk" || pose === "eat" || pose === "work" || pose === "dance" || pose === "grabbed")
      ? (Math.floor((t || 0) * 4 + (p.phaseOff || 0)) % 4) : 0;
    const expr = p.grabbed ? "grabbed"
      : pose === "sleep" ? "sleep"
      : (p.expr && p.expr !== "normal") ? p.expr
      : (p.blink > 0 && p.blink < 0.14) ? "blink" : "normal";
    const faceDir = dir === "left" ? "right" : dir;

    const outfit = C.OUTFITS.find((o) => o.id === p.outfit) || C.OUTFITS[0];
    const top = p.uniformTop || outfit.top;
    const bot = p.uniformBottom || outfit.bottom;
    const accent = p.accent || C.shade(top, 0.28);

    const key = [
      p.age, p.gender, p.skin, p.hair, p.hairColor, p.build,
      top, bot, accent, p.hat || "", p.hatColor || "", p.job || "",
      p.glasses ? 1 : 0, p.beard ? 1 : 0, p.headphones ? 1 : 0,
      pose, faceDir, wFrame, iFrame, expr, p.blush > 0.2 ? 1 : 0, outfit.style
    ].join("|");

    const CW = 38, CH = 44;
    const ax = 19, ay = 38; // 锚点（足底中心）

    const sprite = drawOutlined(key, CW, CH, (g) => {
      const cx = ax;
      const base = ay;
      const topD = C.mix(top, "#1b141c", 0.22);
      const topH = C.mix(top, "#fff5e6", 0.22);
      const botD = C.mix(bot, "#1b141c", 0.24);
      const shoe = C.mix(bot, "#1e1612", 0.55);
      const skin = p.skin;
      const skinD = C.mix(skin, "#6a3a28", 0.18);

      // 步态偏移量
      const stride = [0, 2, 3, 0, -2, -3][wFrame];
      const bob = pose === "walk" ? [0, -1, 0, 0, -1, 0][wFrame]
        : pose === "idle" ? (iFrame === 2 ? -1 : 0)
        : pose === "dance" ? (iFrame % 2 ? -2 : 0)
        : pose === "pet" ? 2
        : pose === "sit" ? 3
        : 0;
      const legY = base - m.legH + (pose === "sit" ? 2 : 0);
      const torsoY = legY - m.torsoH + bob + (p.age === "elder" ? 1 : 0);
      const headY = torsoY - m.headH + 1;
      const tw = faceDir === "right" ? Math.max(6, m.torsoW - 2) : m.torsoW;
      const tx0 = Math.round(cx - tw / 2);

      // --- 卧睡姿态 ---
      if (pose === "sleep") {
        // 横躺铺垫枕头 + 被褥 + 闭眼侧头
        rect(g, cx - 10, base - 6, 20, 6, "#e8e0d4");
        rect(g, cx - 9, base - 8, 5, 4, "#ffffff");
        rect(g, cx - 2, base - 7, 12, 6, top);
        rect(g, cx - 2, base - 7, 12, 2, topH);
        circle(g, cx - 6, base - 9, 4.2, skin);
        rect(g, cx - 9, base - 12, 6, 3, p.age === "elder" ? "#e8e4dc" : p.hairColor);
        rect(g, cx - 5, base - 9, 2, 1, "#241a20");
        return;
      }

      // --- 泡温泉姿态（下半身水下隐去，头顶小白毛巾） ---
      if (pose === "onsen") {
        rect(g, cx - 5, base - 8, 10, 5, skin);
        rect(g, cx - 4, base - 5, 8, 2, C.alpha("#70d0cc", 0.5));
        rect(g, cx - 5, base - 17, 10, 9, skin);
        paintHair(g, p.hair, cx, base - 17, 10, 9, p.hairColor, "down", p.age);
        paintFace(g, p, cx, base - 17, 10, 9, "down", "happy");
        rect(g, cx - 3, base - 19, 6, 2, "#fcfaf4"); // 温泉白毛巾
        return;
      }

      // --- 滑板 ---
      if (pose === "skate") {
        rect(g, cx - 8, base - 2, 16, 2, "#f09040");
        rect(g, cx - 6, base, 2, 2, "#2e3440");
        rect(g, cx + 4, base, 2, 2, "#2e3440");
      }

      // --- 双腿与鞋 ---
      const legW = Math.max(2, Math.floor(tw * 0.36));
      if (pose === "sit") {
        // 真坐姿：深色短凳 + 前屈双腿 + 鞋底高光
        rect(g, tx0 - 1, base - 4, tw + 2, 3, "#6b4829");
        rect(g, tx0 + 1, base - 3, legW, 3, bot);
        rect(g, tx0 + tw - legW - 1, base - 3, legW, 3, botD);
        rect(g, tx0 + 1, base - 1, legW + 1, 2, shoe);
        rect(g, tx0 + tw - legW - 1, base - 1, legW + 1, 2, shoe);
      } else if (pose === "grabbed") {
        const kick = iFrame % 2 ? 2 : -2;
        rect(g, cx - 4, legY + kick * 0.5, 3, m.legH - 1, bot);
        rect(g, cx + 1, legY - kick * 0.5, 3, m.legH - 1, botD);
        rect(g, cx - 4, legY + m.legH - 2 + kick * 0.5, 3, 2, shoe);
        rect(g, cx + 1, legY + m.legH - 2 - kick * 0.5, 3, 2, shoe);
      } else if (faceDir === "right") {
        // 真侧面前后交叉步
        rect(g, cx - 1 - stride, legY, 3, m.legH, botD);
        rect(g, cx - 1 - stride, base - 2, 4, 2, shoe);
        rect(g, cx - 1 + stride, legY, 3, m.legH, bot);
        rect(g, cx - 1 + stride, base - 2, 4, 2, shoe);
      } else {
        const liftL = pose === "walk" ? Math.max(0, stride * 0.7) : 0;
        const liftR = pose === "walk" ? Math.max(0, -stride * 0.7) : 0;
        rect(g, tx0 + 1, legY - liftL, legW, m.legH, bot);
        rect(g, tx0 + tw - legW - 1, legY - liftR, legW, m.legH, botD);
        rect(g, tx0 + 1, base - 2 - liftL, legW, 2, shoe);
        rect(g, tx0 + tw - legW - 1, base - 2 - liftR, legW, 2, shoe);
      }

      // --- 躯干与服饰细节 ---
      rect(g, tx0, torsoY, tw, m.torsoH, top);
      rect(g, tx0, torsoY, tw, 1, topH);
      rect(g, tx0, torsoY + m.torsoH - 1, tw, 1, topD);
      // 领口 / 翻领 / 腰带扣
      if (faceDir !== "up") {
        rect(g, cx - 2, torsoY, 4, 1, skin);
        rect(g, tx0, torsoY + m.torsoH - 2, tw, 1, botD);
        rect(g, cx - 1, torsoY + m.torsoH - 2, 2, 1, accent);
      }
      if (outfit.style === "dress" || outfit.style === "qipao") {
        rect(g, tx0 - 1, torsoY + m.torsoH - 2, tw + 2, 3, top);
        rect(g, tx0 - 1, torsoY + m.torsoH, tw + 2, 1, topD);
      } else if (outfit.style === "apron") {
        rect(g, tx0 + 1, torsoY + 2, tw - 2, m.torsoH - 1, accent);
      } else if (outfit.style === "suit") {
        rect(g, cx - 1, torsoY + 1, 2, 4, accent);
      } else if (outfit.style === "overall") {
        rect(g, tx0 + 1, torsoY, 1, m.torsoH - 1, bot);
        rect(g, tx0 + tw - 2, torsoY, 1, m.torsoH - 1, bot);
      }
      // 幼童小书包
      if (p.age === "child") {
        if (faceDir === "up") rect(g, cx - 4, torsoY + 1, 8, 5, "#df5c46");
        else if (faceDir === "right") rect(g, tx0 - 3, torsoY + 1, 3, 5, "#df5c46");
      }

      // --- 手臂动画 ---
      const armSwing = pose === "walk" ? stride * 0.65 : 0;
      const armL_up = pose === "grabbed" || pose === "dance" && iFrame % 2 === 0;
      const armR_up = pose === "grabbed" || pose === "dance" && iFrame % 2 === 1 || pose === "talk" && iFrame % 2 === 0 || pose === "eat" || pose === "bonk";
      const alY = armL_up ? torsoY - 3 : torsoY + 1 + armSwing;
      const arY = armR_up ? torsoY - 2 : torsoY + 1 - armSwing;
      rect(g, tx0 - 2, alY, 2, 4, top);
      rect(g, tx0 - 2, alY + 4, 2, 2, skin);
      rect(g, tx0 + tw, arY, 2, 4, topD);
      rect(g, tx0 + tw, arY + 4, 2, 2, skinD);

      // --- 长者拐杖 ---
      if (p.age === "elder") {
        const caneX = faceDir === "right" ? tx0 + tw + 2 : tx0 + tw + 2;
        rect(g, caneX, torsoY + 2, 1, base - torsoY - 2, "#8f6239");
        rect(g, caneX - 1, torsoY + 2, 2, 1, "#c48a54");
      }

      // --- 头部、五官、发型、帽子（afro先画外圈避免遮脸） ---
      const hx0 = Math.round(cx - m.headW / 2);
      if (p.hair === "afro" && faceDir !== "up") {
        const ac = p.age === "elder" ? C.mix(p.hairColor, "#edeae4", 0.72) : p.hairColor;
        circle(g, cx, headY + 1, m.headW * 0.68, ac);
        rect(g, cx - 2, headY - 4, 3, 1, C.mix(ac, "#fff5e6", 0.30));
      }
      roundRect(g, hx0, headY, m.headW, m.headH, 2, skin);
      rect(g, hx0 + 1, headY + m.headH - 2, m.headW - 2, 2, skinD);
      if (faceDir !== "up") {
        paintFace(g, p, cx, headY, m.headW, m.headH, faceDir, expr);
      }
      if (p.hair !== "afro" || faceDir === "up") {
        paintHair(g, p.hair, cx, headY, m.headW, m.headH, p.hairColor, faceDir, p.age);
      } else {
        // afro 前额柔和碎刘海
        const ac = p.age === "elder" ? C.mix(p.hairColor, "#edeae4", 0.72) : p.hairColor;
        rect(g, hx0, headY - 1, m.headW, 3, ac);
      }
      paintHat(g, p.hat, cx, headY, m.headW, p.hatColor || accent, accent);
    });

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    if (dir === "left") ctx.scale(-1, 1);
    ctx.drawImage(sprite, -ax, -ay);

    // 真实手持道具（全部 100+ 道具均可手持显示！）
    const holdId = p.hold || p.prop;
    if (holdId && holdId !== "fist" && pose !== "sleep" && pose !== "onsen") {
      const hy = pose === "eat" ? -16 : (pose === "bonk" ? -18 : -11);
      const hx = dir === "left" ? 6 : 7;
      drawPropIcon(ctx, holdId, hx, hy, 0.85);
    }

    // 睡意 Zzz / 冬日白气
    if (pose === "sleep") {
      const rise = ((t || 0) * 6) % 8;
      ctx.fillStyle = "rgba(235,244,255,0.85)";
      ctx.font = "bold 6px monospace";
      ctx.fillText("z", 6, -10 - rise);
    } else if (p.puff) {
      const r2 = ((t || 0) * 5) % 6;
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(Math.round(5 + r2 * 0.4), Math.round(-17 - r2 * 0.5), 2, 2);
    }
    ctx.restore();
  }

  /* ---------- 精致 1px 描边动物王国（含补齐的垂耳兔 rabbit 与卡皮巴拉） ---------- */
  function drawAnimal(ctx, a, t) {
    const def = a.def || {};
    const kind = a.kind || def.kind || "cat";
    const fur = a.fur || def.fur || "#e0a058";
    const sc = (a.size || def.size || 1);
    const frame = Math.floor((t || 0) * (a.moving ? 6 : 2) + (a.phase || 0)) % 4;
    const key = ["an", def.id || kind, fur, kind, a.moving ? 1 : 0, frame, a.act || ""].join("|");
    const CW = 28, CH = 24, ax = 14, ay = 20;

    const spr = drawOutlined(key, CW, CH, (g) => {
      const cx = ax, by = ay;
      const step = a.moving ? (frame % 2 ? 1 : -1) : 0;
      const dk = C.mix(fur, "#1b141c", 0.25);
      const hi = C.mix(fur, "#fff6ea", 0.35);

      if (kind === "cat") {
        if (a.act === "sleep" || a.act === "nap") {
          rect(g, cx - 5, by - 4, 10, 4, fur);
          rect(g, cx - 4, by - 5, 8, 2, hi);
          rect(g, cx + 2, by - 7, 2, 2, fur); // 小猫耳
          rect(g, cx + 5, by - 6, 2, 2, fur);
          rect(g, cx + 2, by - 3, 2, 1, "#d8a888");
          rect(g, cx - 5, by - 1, 5, 1, dk);
        } else {
          rect(g, cx - 4, by - 6, 8, 4, fur);
          rect(g, cx - 3, by - 6, 6, 1, hi);
          rect(g, cx + 2, by - 10, 5, 5, fur);
          rect(g, cx + 2, by - 12, 2, 2, fur); // 耳
          rect(g, cx + 5, by - 12, 2, 2, fur);
          rect(g, cx + 4, by - 8, 1, 1, "#241a20");
          rect(g, cx + 6, by - 8, 1, 1, "#241a20");
          rect(g, cx - 4 + step, by - 2, 2, 2, dk);
          rect(g, cx + 2 - step, by - 2, 2, 2, dk);
          // 摇尾
          rect(g, cx - 6, by - 9 + (frame % 2), 2, 4, dk);
        }
      } else if (kind === "dog") {
        rect(g, cx - 5, by - 7, 9, 5, fur);
        rect(g, cx - 4, by - 7, 7, 1, hi);
        rect(g, cx + 2, by - 11, 5, 5, fur);
        rect(g, cx + 1, by - 10, 2, 3, dk); // 垂耳
        rect(g, cx + 6, by - 9, 2, 2, "#f8efe4"); // 吻部
        rect(g, cx + 7, by - 9, 1, 1, "#241a20"); // 鼻
        rect(g, cx + 4, by - 10, 1, 1, "#241a20"); // 眼
        rect(g, cx - 4 + step, by - 2, 2, 2, dk);
        rect(g, cx + 2 - step, by - 2, 2, 2, dk);
        rect(g, cx - 7, by - 9 + (frame % 2 ? 1 : -1), 2, 3, fur);
      } else if (kind === "rabbit") {
        // 补齐的垂耳兔 / 蹦跳兔！
        const hop = a.moving ? (frame % 2 ? -2 : 0) : 0;
        rect(g, cx - 4, by - 5 + hop, 7, 5, fur);
        rect(g, cx + 1, by - 9 + hop, 5, 5, fur);
        rect(g, cx + 1, by - 14 + hop, 2, 5, fur);
        rect(g, cx + 4, by - 13 + hop, 2, 4, "#f4a8b8");
        rect(g, cx + 4, by - 7 + hop, 1, 1, "#241a20");
        rect(g, cx - 5, by - 3 + hop, 2, 2, "#ffffff"); // 圆球尾
      } else if (kind === "capybara") {
        // 顶橘子卡皮巴拉明星！
        rect(g, cx - 6, by - 8, 12, 6, "#a67549");
        rect(g, cx - 5, by - 8, 10, 2, "#c89768");
        rect(g, cx + 3, by - 11, 6, 5, "#a67549");
        rect(g, cx + 6, by - 9, 1, 1, "#241a20");
        rect(g, cx + 4, by - 13, 3, 2, "#ff922e"); // 头顶橘子
        rect(g, cx + 5, by - 14, 1, 1, "#4e9a50"); // 橘子叶
        rect(g, cx - 5 + step, by - 2, 2, 2, "#7a5230");
        rect(g, cx + 3 - step, by - 2, 2, 2, "#7a5230");
      } else if (kind === "water") {
        // 鸭子 / 天鹅 / 锦鲤 / 乌龟
        if (def.id === "koi" || def.id === "fish") {
          rect(g, cx - 4, by - 4, 7, 3, "#f8f4ed");
          rect(g, cx - 2, by - 4, 3, 2, "#e8543c");
          rect(g, cx - 6 + (frame % 2), by - 4, 2, 3, "#f07c58");
        } else if (def.id === "turtle") {
          circle(g, cx, by - 3, 3.6, "#4a7a4f");
          rect(g, cx + 3, by - 4, 3, 2, "#7aa86a");
        } else if (def.id === "frog") {
          rect(g, cx - 3, by - 4, 6, 4, "#5cb85c");
          rect(g, cx - 2, by - 5, 1, 1, "#241a20");
          rect(g, cx + 1, by - 5, 1, 1, "#241a20");
        } else {
          // 鸭 / 天鹅
          rect(g, cx - 4, by - 4, 8, 4, def.id === "swan" ? "#ffffff" : "#f4d048");
          rect(g, cx + 2, by - 8, 4, 5, def.id === "swan" ? "#ffffff" : "#f4d048");
          rect(g, cx + 5, by - 6, 3, 2, "#f0882e");
          rect(g, cx + 4, by - 7, 1, 1, "#241a20");
        }
      } else if (kind === "bird") {
        const wing = frame % 2 ? -2 : 0;
        rect(g, cx - 3, by - 6, 6, 4, fur);
        rect(g, cx + 2, by - 8, 3, 3, hi);
        rect(g, cx + 5, by - 7, 2, 1, "#e89a38");
        rect(g, cx - 2, by - 7 + wing, 4, 2, dk);
        rect(g, cx - 1, by - 2, 1, 2, "#d88a38");
        rect(g, cx + 1, by - 2, 1, 2, "#d88a38");
      } else if (kind === "bug") {
        const flap = frame % 2 ? -2 : 0;
        rect(g, cx - 3, by - 5 + flap, 3, 3, fur);
        rect(g, cx + 1, by - 5 + flap, 3, 3, fur);
        rect(g, cx, by - 5, 1, 4, "#241a20");
      } else {
        // 羊驼 / 小熊猫 / 狐狸 / 松鼠 / 刺猬
        rect(g, cx - 5, by - 6, 9, 4, fur);
        rect(g, cx + 2, by - 10, 4, 5, fur);
        rect(g, cx + 2, by - 12, 2, 2, hi);
        rect(g, cx + 4, by - 9, 1, 1, "#241a20");
        rect(g, cx - 4 + step, by - 2, 2, 2, dk);
        rect(g, cx + 2 - step, by - 2, 2, 2, dk);
        rect(g, cx - 7, by - 7, 3, 3, hi);
      }
    });

    ctx.save();
    ctx.translate(Math.round(a.x), Math.round(a.y));
    if (a.dir === "left") ctx.scale(-1, 1);
    const drawW = CW * sc, drawH = CH * sc;
    ctx.drawImage(spr, -ax * sc, -ay * sc, drawW, drawH);
    ctx.restore();
  }

  /* ---------- 100+ 道具图标（按形状族） ---------- */
  const PROP_SHAPE = {
    coffee: "cup", tea: "cup", bubbletea: "cup", ramen: "bowl", dumpling: "bun", cake: "cake",
    icecream: "cone", marshmallow: "stick", hotwine: "cup", watermelon_slice: "slice", sugarfigure: "stick",
    veggie: "leafy", meat: "meat", flour: "sack", spicy_noodle: "bowl",
    fishdried: "fish", bone: "bone", catnip: "leaf", carrot: "carrot", birdseed: "seed",
    featherwand: "wand", ball_pet: "ball", catbed: "basket",
    guitar: "guitar", ukulele: "guitar", violin: "violin", trumpet: "brass", drum: "drum",
    accordion: "box", flute: "flute", sax: "brass", piano: "piano", triangle: "tri",
    skate: "board", bike: "bike", scooter: "scooter", boat: "boat", sled: "sled", cart: "cart",
    roomba: "disc", drone: "drone", balloon_pack: "balloons", rubberduck: "duck",
    snowglobe: "globe", camera: "camera", camera_tripod: "camera", megaphone: "megaphone",
    laptop: "laptop", book: "book", map: "map", newspaper_prop: "paper", flag: "flag",
    toolbox: "box", medkit: "box", fireext: "cylinder", extinguisher_foam: "cylinder",
    lantern_prop: "lantern", telescope_prop: "telescope", coin_purse: "purse",
    watering_can: "can", seeds: "seed", sweeper: "broom", broom: "broom", towel: "cloth",
    pillow: "cloth", sock: "cloth", cloak: "cloth", mint: "candy", mushroom_big: "mushroom",
    mushroom_small: "mushroom", hotsauce: "bottle", hairdryer: "gun", vacuum: "vac",
    trampoline: "discbig", powerbank: "brick", magnet: "magnet", mirror: "mirror",
    fan: "fan", firecracker: "stickred", fishingrod: "rod", fishingnet: "net", umbrella: "umbrella",
    cane: "cane", ski: "ski", shovel: "shovel", flagpole: "pole", swim_noodle: "noodle",
    poolcue: "pole", guitar_case: "case", lamp_post: "pole", newspaper: "paper",
    pie: "pie", tomato: "tomato", egg: "egg", waterballoon: "ball", boot: "boot",
    papers: "paper", boomerang: "boomerang", frisbee: "discbig", ball: "ball",
    bubblegun: "gun", chalk: "stick", controller: "controller",
    banana: "banana", soap: "soap", marble: "ball", rake: "rake", ice_patch: "ice",
    pot: "pot", crate: "woodbox", typewriter: "typewriter", suitcase: "case",
    trashcan: "bin", microwave: "microwave", anvil: "anvil", treadmill: "treadmill", sofa: "sofa",
    fist: "fist"
  };
  function drawPropIcon(g, id, x, y, scale) {
    const s = scale || 1;
    const shape = PROP_SHAPE[id] || "box";
    const prop = (window.DW_PROPS.PROP_MAP || {})[id];
    const col = propColor(id);
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(s, s);
    const d = "#241a20";
    switch (shape) {
      case "cup":
        rect(g, -3, -6, 6, 6, d); rect(g, -2.4, -5.4, 4.8, 5.0, col);
        rect(g, 3, -5, 1.6, 2.6, d); rect(g, 3.2, -4.6, 1.2, 1.8, col);
        rect(g, -2.4, -6.2, 4.8, 1.0, C.shade(col, 0.3));
        break;
      case "bowl":
        rect(g, -4, -5, 8, 5, d); rect(g, -3.4, -4.4, 6.8, 4.2, col);
        rect(g, -3.0, -4.8, 6.0, 1.2, C.shade(col, 0.35));
        rect(g, -1.6, -7.4, 0.8, 3.0, "#e8d8b8"); rect(g, 0.4, -7.0, 0.8, 2.6, "#e8d8b8");
        break;
      case "bun":
        circle(g, 0, -3, 3.2, d); circle(g, 0, -3, 2.7, col);
        rect(g, -1.2, -4.2, 2.4, 0.8, C.shade(col, 0.3));
        break;
      case "cake":
        rect(g, -3.4, -4.6, 6.8, 4.6, d); rect(g, -2.8, -4.0, 5.6, 3.4, col);
        rect(g, -2.8, -4.6, 5.6, 1.2, "#f8e8e8");
        rect(g, -0.4, -6.2, 0.8, 2.0, "#e8607a");
        break;
      case "cone":
        rect(g, -2.4, -6, 4.8, 3.4, d); rect(g, -1.9, -5.6, 3.8, 2.8, col);
        rect(g, -1.5, -2.4, 3.0, 2.4, d); rect(g, -1.0, -2.2, 2.0, 2.0, "#d8a05a");
        break;
      case "stick":
        rect(g, -0.5, -8, 1.0, 8, d);
        circle(g, 0, -8.4, 2.0, d); circle(g, 0, -8.4, 1.5, col);
        break;
      case "slice":
        rect(g, -3.5, -2, 7, 2, d); rect(g, -3.0, -1.6, 6.0, 1.4, col);
        rect(g, -1.4, -1.4, 1.0, 0.6, "#2a2a32");
        break;
      case "leafy":
        circle(g, 0, -4, 3.4, d); circle(g, 0, -4, 2.9, col);
        rect(g, -0.4, -7.4, 0.9, 2.6, "#4a6a3a");
        break;
      case "meat":
        roundRect(g, -3.6, -4.4, 7.2, 4.4, 1.6, d);
        roundRect(g, -3.0, -3.8, 6.0, 3.4, 1.2, col);
        rect(g, -1.0, -3.4, 2.4, 1.0, "#f0c8b8");
        break;
      case "sack":
        rect(g, -3, -6, 6, 6, d); rect(g, -2.4, -5.4, 4.8, 4.8, col);
        rect(g, -2.2, -6.4, 4.4, 1.2, C.shade(col, 0.3));
        break;
      case "fish":
        rect(g, -4, -3.4, 8, 3.4, d); rect(g, -3.4, -2.8, 6.4, 2.6, col);
        rect(g, -5.0, -3.6, 1.6, 3.4, C.shade(col, 0.25));
        rect(g, 2.2, -2.6, 0.8, 0.8, "#2a2a32");
        break;
      case "bone":
        rect(g, -3.4, -2.4, 6.8, 1.6, d); rect(g, -3.0, -2.0, 6.0, 0.9, col);
        circle(g, -3.4, -2.6, 1.4, col); circle(g, 3.4, -2.6, 1.4, col);
        break;
      case "carrot":
        rect(g, -1.4, -5, 2.8, 5, d); rect(g, -1.0, -4.4, 2.0, 4.0, col);
        rect(g, -1.4, -7.0, 1.0, 2.2, "#5a8a4a"); rect(g, 0.6, -6.8, 1.0, 2.0, "#5a8a4a");
        break;
      case "seed":
        rect(g, -3, -4, 6, 4, d); rect(g, -2.4, -3.4, 4.8, 3.0, col);
        rect(g, -1.2, -5.2, 0.8, 1.6, "#6a8a4a");
        break;
      case "wand":
        rect(g, -0.4, -7, 0.9, 6.4, d);
        circle(g, 0, -7.4, 2.0, col);
        break;
      case "ball":
        circle(g, 0, -3.4, 3.6, d); circle(g, 0, -3.4, 3.0, col);
        rect(g, -1.6, -6.0, 3.2, 0.8, C.shade(col, 0.3));
        break;
      case "basket":
        roundRect(g, -4, -4.4, 8, 4.4, 1.4, d);
        roundRect(g, -3.4, -3.8, 6.8, 3.6, 1.2, col);
        rect(g, -3.4, -5.2, 6.8, 1.0, "#a87a4a");
        break;
      case "guitar":
        circle(g, 0, -3.4, 2.8, d); circle(g, 0, -3.4, 2.3, col);
        rect(g, -0.6, -8, 1.4, 5.0, "#8a5a34");
        rect(g, -0.9, -8.4, 2.0, 1.0, "#5a3a24");
        break;
      case "violin":
        circle(g, 0, -3.4, 2.4, d); circle(g, 0, -3.4, 1.9, col);
        rect(g, -0.5, -7.4, 1.0, 4.2, "#8a5a34");
        break;
      case "brass":
        rect(g, -3.6, -5, 6.2, 2.4, d); rect(g, -3.0, -4.4, 5.4, 1.4, col);
        rect(g, 2.0, -6.2, 2.4, 3.4, d); rect(g, 2.4, -5.8, 1.8, 2.6, col);
        break;
      case "drum":
        rect(g, -3.4, -4.2, 6.8, 4.2, d); rect(g, -2.8, -3.6, 5.6, 3.4, col);
        rect(g, -2.8, -4.6, 5.6, 1.0, "#e8d8b8");
        break;
      case "flute":
        rect(g, -4.4, -2.6, 8.8, 1.2, d); rect(g, -4.0, -2.4, 8.0, 0.7, col);
        break;
      case "piano":
        rect(g, -4.2, -4.6, 8.4, 4.6, d); rect(g, -3.6, -4.0, 7.2, 3.4, "#2a2a34");
        for (let i = 0; i < 6; i++) rect(g, -3.2 + i * 1.2, -2.6, 0.8, 1.6, "#f0ece4");
        break;
      case "tri":
        rect(g, -0.3, -7, 0.6, 7, d); rect(g, -3.4, -1.0, 6.8, 0.8, col);
        break;
      case "board":
        roundRect(g, -4.6, -1.6, 9.2, 1.8, 0.6, d);
        roundRect(g, -4.2, -1.4, 8.4, 1.2, 0.5, col);
        circle(g, -2.4, -0.4, 0.9, "#3a3a44"); circle(g, 2.4, -0.4, 0.9, "#3a3a44");
        break;
      case "bike":
        circle(g, -3.0, -1.4, 1.8, d); circle(g, 3.0, -1.4, 1.8, d);
        circle(g, -3.0, -1.4, 1.2, col); circle(g, 3.0, -1.4, 1.2, col);
        rect(g, -3.0, -3.6, 6.0, 0.7, col);
        rect(g, -0.4, -5.0, 0.8, 1.6, col);
        break;
      case "scooter":
        circle(g, -2.6, -1.4, 1.6, d); circle(g, 2.6, -1.4, 1.6, d);
        circle(g, -2.6, -1.4, 1.0, "#3a3a44"); circle(g, 2.6, -1.4, 1.0, col);
        rect(g, -3.0, -4.2, 5.2, 2.8, col);
        rect(g, 1.8, -5.6, 0.9, 2.0, "#3a3a44");
        break;
      case "boat":
        rect(g, -4.6, -2.6, 9.2, 2.4, d); rect(g, -4.0, -2.2, 8.0, 1.8, col);
        rect(g, -0.4, -6.2, 0.8, 3.6, "#8a5a34");
        break;
      case "sled":
        rect(g, -4.4, -1.6, 8.4, 1.4, d); rect(g, -4.0, -1.4, 7.6, 0.9, col);
        rect(g, -2.6, -3.0, 0.9, 1.6, "#5a4a3a");
        break;
      case "cart":
        rect(g, -3.6, -4.0, 7.2, 3.2, d); rect(g, -3.0, -3.4, 6.0, 2.6, col);
        circle(g, -2.2, -0.6, 1.0, "#3a3a44"); circle(g, 2.2, -0.6, 1.0, "#3a3a44");
        break;
      case "disc":
        circle(g, 0, -1.6, 3.6, d); circle(g, 0, -1.6, 3.0, col);
        circle(g, 0, -2.0, 1.2, C.shade(col, 0.3));
        break;
      case "discbig":
        circle(g, 0, -2.0, 4.4, d); circle(g, 0, -2.0, 3.8, col);
        rect(g, -3.0, -2.6, 6.0, 1.0, C.shade(col, 0.3));
        break;
      case "drone":
        rect(g, -2.2, -3.4, 4.4, 2.0, d); rect(g, -1.7, -3.0, 3.4, 1.3, col);
        rect(g, -4.4, -4.4, 2.6, 0.8, "#8a8a96"); rect(g, 1.8, -4.4, 2.6, 0.8, "#8a8a96");
        break;
      case "balloons":
        circle(g, 0, -6.4, 2.2, "#e8607a"); circle(g, -2.2, -4.4, 1.8, "#5aa8e0");
        circle(g, 2.2, -4.6, 1.8, "#f0c860");
        rect(g, -0.2, -4.2, 0.5, 4.0, "#c8c8d0");
        break;
      case "duck":
        circle(g, 0, -3.0, 3.0, d); circle(g, 0, -3.0, 2.5, col);
        circle(g, 2.0, -5.0, 1.5, col);
        rect(g, 3.2, -5.2, 1.4, 0.7, "#e8a04a");
        break;
      case "globe":
        circle(g, 0, -4.0, 3.6, d); circle(g, 0, -4.0, 3.0, C.alpha("#dfe8f4", 0.8));
        circle(g, 0, -4.0, 1.0, "#e8f0f8");
        rect(g, -2.0, -2.4, 4.0, 1.0, "#8a6a4a");
        break;
      case "camera":
        rect(g, -3.6, -5.0, 7.2, 4.4, d); rect(g, -3.0, -4.4, 6.0, 3.6, "#3a3a44");
        circle(g, 0, -2.8, 1.8, "#2a2a32"); circle(g, 0, -2.8, 1.2, "#8ac8e0");
        rect(g, -1.0, -5.6, 2.0, 1.0, "#5a5a66");
        break;
      case "megaphone":
        rect(g, -3.6, -4.4, 4.0, 3.2, d); rect(g, -3.0, -3.8, 3.2, 2.6, col);
        rect(g, 0.4, -5.6, 3.6, 5.2, d); rect(g, 1.0, -5.0, 2.6, 4.0, col);
        break;
      case "laptop":
        rect(g, -3.6, -5.0, 7.2, 3.6, d); rect(g, -3.0, -4.4, 6.0, 2.6, col);
        rect(g, -3.6, -1.4, 7.2, 0.8, "#5a5a66");
        break;
      case "book":
        rect(g, -3.4, -4.6, 6.8, 4.6, d); rect(g, -2.8, -4.0, 6.0, 3.6, col);
        rect(g, -0.3, -4.0, 0.6, 3.6, "#e8e0d0");
        break;
      case "map":
        rect(g, -3.6, -4.4, 7.2, 4.4, d); rect(g, -3.0, -3.8, 6.0, 3.4, "#e8dcc0");
        rect(g, -1.6, -2.8, 1.2, 1.2, "#c05a4a");
        break;
      case "paper":
        rect(g, -3.2, -4.4, 6.4, 4.4, d); rect(g, -2.6, -3.8, 5.2, 3.4, "#e8e4d8");
        rect(g, -2.0, -3.0, 4.0, 0.5, "#8a8a90");
        break;
      case "flag":
        rect(g, -0.4, -6.4, 0.8, 6.4, d);
        rect(g, 0.4, -6.2, 3.6, 2.6, col);
        break;
      case "box":
        rect(g, -3.4, -4.0, 6.8, 4.0, d); rect(g, -2.8, -3.4, 5.6, 3.0, col);
        rect(g, -2.8, -4.0, 5.6, 0.9, C.shade(col, 0.25));
        break;
      case "cylinder":
        rect(g, -2.4, -6.4, 4.8, 6.4, d); rect(g, -1.8, -5.8, 3.6, 5.2, col);
        rect(g, -1.8, -6.2, 3.6, 1.0, "#5a5a66");
        break;
      case "lantern":
        circle(g, 0, -3.6, 3.0, d); circle(g, 0, -3.6, 2.4, col);
        rect(g, -0.4, -7.0, 0.8, 1.2, "#8a6a4a");
        rect(g, -0.4, -0.8, 0.8, 1.0, "#8a6a4a");
        break;
      case "telescope":
        rect(g, -1.0, -2.0, 1.6, 2.0, d);
        rect(g, -0.6, -2.0, 1.0, 4.4, col);
        rect(g, -4.0, -6.4, 5.4, 2.2, d); rect(g, -3.4, -5.8, 4.4, 1.4, "#c8c8d0");
        break;
      case "purse":
        roundRect(g, -3.2, -3.6, 6.4, 3.6, 1.2, d);
        roundRect(g, -2.6, -3.0, 5.2, 2.8, 1.0, col);
        rect(g, -1.2, -4.4, 2.4, 1.0, "#8a6a4a");
        break;
      case "can":
        rect(g, -3.0, -4.0, 5.2, 4.0, d); rect(g, -2.4, -3.4, 4.0, 3.0, col);
        rect(g, 1.8, -5.0, 2.6, 1.2, d); rect(g, 2.2, -4.6, 2.0, 0.8, col);
        break;
      case "broom":
        rect(g, -0.4, -7.4, 0.9, 6.2, d);
        rect(g, -2.4, -1.6, 4.8, 1.8, col);
        rect(g, -2.0, -1.8, 1.0, 2.4, C.shade(col, 0.2));
        break;
      case "cloth":
        rect(g, -3.4, -3.4, 6.8, 3.4, d); rect(g, -2.8, -2.8, 5.6, 2.8, col);
        rect(g, -2.8, -1.4, 5.6, 0.8, C.shade(col, 0.2));
        break;
      case "candy":
        circle(g, 0, -3.0, 2.4, d); circle(g, 0, -3.0, 1.9, col);
        rect(g, -4.0, -3.4, 1.8, 1.2, col); rect(g, 2.2, -3.4, 1.8, 1.2, col);
        break;
      case "mushroom":
        rect(g, -1.4, -2.6, 2.8, 2.6, d); rect(g, -0.9, -2.2, 1.8, 2.2, "#e8d8b8");
        circle(g, 0, -4.0, 3.2, d); circle(g, 0, -4.0, 2.7, col);
        rect(g, -1.4, -5.2, 1.0, 1.0, "#f0e0e0");
        break;
      case "bottle":
        rect(g, -1.4, -6.0, 2.8, 6.0, d); rect(g, -0.9, -5.4, 1.8, 5.0, col);
        rect(g, -0.5, -7.2, 1.0, 1.4, "#3a2a20");
        break;
      case "gun":
        rect(g, -3.4, -4.0, 5.6, 2.0, d); rect(g, -2.8, -3.4, 4.4, 1.2, col);
        rect(g, 1.6, -4.6, 2.6, 2.6, d); rect(g, 2.0, -4.2, 1.8, 1.8, C.shade(col, 0.2));
        break;
      case "vac":
        circle(g, 0, -2.6, 2.8, d); circle(g, 0, -2.6, 2.2, col);
        rect(g, 2.0, -6.0, 0.8, 3.6, "#5a5a66");
        break;
      case "brick":
        rect(g, -3.0, -4.0, 6.0, 4.0, d); rect(g, -2.4, -3.4, 4.8, 3.0, col);
        rect(g, -1.8, -3.0, 1.2, 0.8, "#8ae08a");
        break;
      case "magnet":
        rect(g, -3.2, -5.0, 1.6, 4.0, d); rect(g, 1.6, -5.0, 1.6, 4.0, d);
        rect(g, -3.0, -0.6, 6.0, 1.2, col);
        rect(g, -2.8, -4.6, 1.0, 3.2, "#c84a4a"); rect(g, 1.8, -4.6, 1.0, 3.2, "#4a6ac8");
        break;
      case "mirror":
        rect(g, -2.8, -5.4, 5.6, 5.4, d); rect(g, -2.2, -4.8, 4.4, 4.2, "#dfe8f0");
        rect(g, -1.2, -4.2, 1.0, 2.0, "#ffffff");
        break;
      case "fan":
        circle(g, 0, -4.0, 3.6, d); circle(g, 0, -4.0, 3.0, col);
        rect(g, -0.4, -5.6, 0.8, 1.6, "#e8e8f0");
        rect(g, -1.2, -4.0, 2.4, 0.8, "#e8e8f0");
        rect(g, -0.4, -1.0, 0.8, 1.4, "#5a5a66");
        break;
      case "stickred":
        rect(g, -0.7, -6.4, 1.4, 6.4, d); rect(g, -0.4, -5.8, 0.8, 5.6, col);
        rect(g, 0.4, -7.2, 1.0, 1.0, "#f0d060");
        break;
      case "rod":
        rect(g, -0.4, -8.0, 0.8, 7.6, d);
        rect(g, 0.4, -8.2, 0.7, 1.0, "#c8c8d0");
        rect(g, 0.6, -8.0, 2.4, 0.5, "#8a8a90");
        break;
      case "net":
        circle(g, 3.0, -4.0, 2.6, d); circle(g, 3.0, -4.0, 2.0, C.alpha("#c8e0f0", 0.5));
        rect(g, -4.0, -4.6, 5.2, 0.9, "#8a6a4a");
        break;
      case "umbrella":
        rect(g, -0.4, -6.0, 0.8, 6.0, d);
        circle(g, 0, -6.4, 3.6, col);
        rect(g, -3.6, -6.4, 7.2, 0.8, C.shade(col, 0.2));
        break;
      case "cane":
        rect(g, -0.4, -6.4, 0.8, 6.4, d); rect(g, -2.0, -6.8, 2.4, 0.9, d);
        break;
      case "pole":
        rect(g, -0.3, -8.0, 0.7, 8.0, d);
        break;
      case "ski":
        rect(g, -1.0, -1.8, 8.0, 1.2, d); rect(g, -0.6, -1.6, 7.2, 0.8, col);
        break;
      case "shovel":
        rect(g, -0.4, -8.0, 0.8, 6.0, "#8a6a4a");
        rect(g, -2.4, -2.4, 4.8, 2.4, d); rect(g, -1.8, -2.0, 3.6, 1.8, "#8a8a96");
        break;
      case "noodle":
        rect(g, -4.2, -2.6, 8.4, 1.6, col);
        break;
      case "case":
        rect(g, -2.6, -6.0, 5.2, 6.0, d); rect(g, -2.0, -5.4, 4.0, 4.8, col);
        rect(g, -1.0, -6.6, 2.0, 0.8, "#3a3a44");
        break;
      case "pie":
        rect(g, -3.6, -3.0, 7.2, 3.0, d); rect(g, -3.0, -2.4, 6.0, 2.4, col);
        circle(g, 0, -2.8, 1.6, "#f8f0e0");
        break;
      case "tomato":
        circle(g, 0, -3.0, 3.0, d); circle(g, 0, -3.0, 2.5, col);
        rect(g, -0.8, -6.2, 1.6, 1.0, "#4a7a3a");
        break;
      case "egg":
        circle(g, 0, -3.4, 2.8, d); circle(g, 0, -3.4, 2.3, col);
        break;
      case "boot":
        rect(g, -2.2, -5.0, 4.0, 5.0, d); rect(g, -1.6, -4.4, 3.0, 3.4, col);
        rect(g, -2.2, -1.6, 5.6, 1.6, d); rect(g, -1.8, -1.2, 4.8, 1.0, C.shade(col, 0.2));
        break;
      case "boomerang":
        rect(g, -3.4, -5.0, 1.4, 4.0, d); rect(g, -3.4, -2.0, 4.6, 1.4, d);
        rect(g, -2.8, -4.4, 0.8, 2.6, col); rect(g, -2.8, -1.4, 3.4, 0.8, col);
        break;
      case "controller":
        roundRect(g, -3.6, -4.2, 7.2, 3.4, 1.2, d);
        roundRect(g, -3.0, -3.6, 6.0, 2.6, 0.9, col);
        rect(g, -2.0, -2.8, 1.0, 1.0, "#2a2a32"); rect(g, 1.0, -2.8, 1.0, 1.0, "#2a2a32");
        break;
      case "banana":
        rect(g, -3.2, -2.4, 6.0, 1.2, d); rect(g, -2.0, -3.6, 1.2, 2.0, d);
        rect(g, -2.6, -2.0, 4.8, 0.7, col); rect(g, -1.6, -3.2, 0.7, 1.6, col);
        break;
      case "soap":
        roundRect(g, -3.0, -3.6, 6.0, 3.0, 1.2, d);
        roundRect(g, -2.4, -3.0, 4.8, 1.8, 0.9, col);
        break;
      case "rake":
        rect(g, -0.3, -6.0, 0.8, 6.0, "#8a6a4a");
        rect(g, -2.6, -1.0, 5.2, 1.2, d);
        for (let i = 0; i < 4; i++) rect(g, -2.4 + i * 1.4, -1.2, 0.6, 2.0, "#8a8a96");
        break;
      case "ice":
        rect(g, -3.6, -1.6, 7.2, 1.6, C.alpha("#bfe8f8", 0.8));
        rect(g, -2.0, -1.4, 2.0, 0.6, "#ffffff");
        break;
      case "pot":
        rect(g, -3.6, -3.6, 7.2, 3.6, d); rect(g, -3.0, -3.0, 6.0, 3.0, col);
        rect(g, 3.0, -3.0, 2.6, 0.9, "#3a3a44");
        break;
      case "woodbox":
        rect(g, -3.6, -4.4, 7.2, 4.4, d); rect(g, -3.0, -3.8, 6.0, 3.2, col);
        rect(g, -3.0, -2.2, 6.0, 0.7, C.shade(col, 0.25));
        break;
      case "typewriter":
        rect(g, -3.6, -4.6, 7.2, 4.6, d); rect(g, -3.0, -4.0, 6.0, 3.4, col);
        for (let i = 0; i < 4; i++) rect(g, -2.4 + i * 1.3, -3.4, 0.9, 1.0, "#e8e0d0");
        break;
      case "bin":
        rect(g, -2.8, -4.6, 5.6, 4.6, d); rect(g, -2.2, -4.0, 4.4, 3.4, col);
        rect(g, -3.2, -5.2, 6.4, 1.0, "#5a5a66");
        break;
      case "microwave":
        rect(g, -3.8, -4.6, 7.6, 4.6, d); rect(g, -3.2, -4.0, 6.4, 3.4, "#c8c8d0");
        rect(g, -2.6, -3.4, 3.6, 2.4, "#5a6a72");
        break;
      case "anvil":
        rect(g, -3.4, -3.6, 6.8, 3.6, d); rect(g, -2.8, -3.0, 5.6, 2.4, "#5a5a66");
        rect(g, -1.4, -1.0, 2.8, 1.0, "#3a3a44");
        break;
      case "treadmill":
        rect(g, -4.2, -2.6, 8.4, 2.6, d); rect(g, -3.6, -2.0, 7.2, 1.6, "#3a3a44");
        rect(g, 2.8, -5.4, 0.8, 3.0, "#8a8a96");
        break;
      case "sofa":
        roundRect(g, -4.2, -4.0, 8.4, 4.0, 1.4, d);
        roundRect(g, -3.6, -3.4, 7.2, 3.0, 1.0, col);
        rect(g, -0.5, -3.2, 1.0, 2.6, C.shade(col, 0.2));
        break;
      case "fist":
        circle(g, 0, -2.6, 2.4, d); circle(g, 0, -2.6, 1.9, col);
        break;
      default:
        rect(g, -3, -4, 6, 4, d); rect(g, -2.4, -3.4, 4.8, 3.0, col);
    }
    g.restore();
  }
  function propColor(id) {
    const map = {
      banana: "#f0d050", soap: "#e8e8f0", fish: "#8ab8c8", meat: "#c05a4a", carrot: "#e8903c",
      tomato: "#d84a3a", egg: "#f0e8d0", watermelon_slice: "#e05a6a", cake: "#f0c8d0",
      coffee: "#8a5a34", tea: "#7aa86a", bubbletea: "#c8a07a", ramen: "#e8c884",
      hotsauce: "#c83a2a", spicy_noodle: "#c84a3a", guitar: "#c08a4a", violin: "#a86a3a",
      trumpet: "#e0c060", drum: "#c05a4a", skate: "#5a5a6a", bike: "#5a8ab0",
      scooter: "#5aa87a", boat: "#8a6a4a", sled: "#a86a4a", roomba: "#5a5a66",
      drone: "#6a7a8a", balloon_pack: "#e8708a", rubberduck: "#f0d858",
      camera: "#3a3a44", megaphone: "#e8d8b8", laptop: "#4a5a6a", book: "#8a5a4a",
      map: "#e8dcc0", telescope_prop: "#c8c8d0", coin_purse: "#c8a04a", watering_can: "#6a8a7a",
      pillow: "#f0ece0", mint: "#a8e8d8", mushroom_big: "#e05a5a", mushroom_small: "#c08a4a",
      firecracker: "#c84a3a", magnet: "#8a8a96", mirror: "#dfe8f0", fan: "#c8d8e0",
      umbrella: "#5a7aa8", cane: "#a87a4a", ski: "#5a8ac8", shovel: "#8a8a96",
      swim_noodle: "#f0d050", pot: "#4a4a54", crate: "#a87a4a", typewriter: "#5a5a66",
      suitcase: "#8a5a3a", trashcan: "#5a6a66", microwave: "#c8c8d0", anvil: "#5a5a66",
      treadmill: "#3a3a44", sofa: "#8a6a5a", pie: "#e8c080", boot: "#6a4a3a",
      boomerang: "#c08a4a", controller: "#5a6a8a", banana_peel: "#f0d050"
    };
    if (map[id]) return map[id];
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
    const palette = ["#e0a050", "#7aa8c0", "#c07a8a", "#8ac08a", "#c8b070", "#a08ac0", "#e08060"];
    return palette[h % palette.length];
  }

  /* ---------- 家具 / 建筑局部 ---------- */
  function drawFurniture(g, kind, w, h, pal, t) {
    const wood = "#8a6a4a", woodD = "#5a4432", cloth = "#c07a7a";
    switch (kind) {
      case "bed":
        rect(g, 0, h - 6, w, 6, woodD);
        rect(g, 1, h - 5, w - 2, 4, "#e8e0d8");
        rect(g, 2, h - 8, w * 0.35, 3, "#f0ece4");
        rect(g, 2, h - 9, w * 0.35, 1.6, "#ffffff");
        rect(g, w * 0.4, h - 7, w * 0.56, 2.4, cloth);
        break;
      case "table":
        rect(g, 1, h - 8, w - 2, 2, wood);
        rect(g, 2, h - 6, 1.4, 6, woodD);
        rect(g, w - 3.4, h - 6, 1.4, 6, woodD);
        break;
      case "counter":
        rect(g, 0, h - 10, w, 10, C.shade(pal.wall, -0.1));
        rect(g, 0, h - 10, w, 2, pal.trim);
        rect(g, 2, h - 7, w - 4, 1, C.alpha("#000000", 0.15));
        break;
      case "shelf":
        rect(g, 0, h - 16, w, 16, woodD);
        for (let i = 0; i < 3; i++) {
          rect(g, 1, h - 15 + i * 5, w - 2, 0.8, wood);
          rect(g, 2, h - 15 + i * 5, w - 4, 3.6, C.alpha("#000000", 0.12));
        }
        break;
      case "sofa":
        roundRect(g, 0, h - 8, w, 8, 1.6, cloth);
        rect(g, 0, h - 10, w, 3, C.shade(cloth, 0.15));
        rect(g, 2, h - 7, 1, 5, C.shade(cloth, 0.3));
        break;
      case "plant":
        rect(g, w / 2 - 2, h - 4, 4, 4, "#a86a4a");
        circle(g, w / 2, h - 8, 3.4, "#4f7a52");
        circle(g, w / 2 - 2, h - 10, 2.2, "#5f8a62");
        break;
      case "fountain":
        circle(g, w / 2, h - 4, Math.min(w, 8) / 2, "#7a8a90");
        circle(g, w / 2, h - 4, Math.min(w, 8) / 2 - 1.2, pal.water);
        rect(g, w / 2 - 0.6, h - 12, 1.2, 8, "#9aa8ae");
        break;
      case "bench":
        rect(g, 0, h - 4, w, 1.6, wood);
        rect(g, 1, h - 3, 1.2, 3, woodD);
        rect(g, w - 2.2, h - 3, 1.2, 3, woodD);
        break;
      case "lamp":
        rect(g, w / 2 - 0.5, h - 14, 1, 14, "#3a3a44");
        circle(g, w / 2, h - 15, 2.4, C.alpha(pal.accent, 0.75));
        circle(g, w / 2, h - 15, 1.2, "#fff0c0");
        break;
      case "stall":
        rect(g, 0, h - 14, w, 14, woodD);
        rect(g, 0, h - 14, w, 5, pal.accent);
        for (let i = 0; i < 4; i++) rect(g, i * (w / 4), h - 14, w / 8, 5, pal.accent2);
        rect(g, 1, h - 8, w - 2, 2, wood);
        break;
      case "carousel":
        circle(g, w / 2, h - 6, Math.min(w, 10) / 2, pal.accent);
        rect(g, w / 2 - 0.6, h - 16, 1.2, 10, pal.trim);
        for (let i = 0; i < 4; i++) rect(g, w / 2 - 6 + i * 3.4, h - 18 + (i % 2) * 1.4, 1, 2.4, i % 2 ? "#e8e0d0" : "#c8c8d0");
        break;
      case "stage":
        rect(g, 0, h - 3, w, 3, "#3a3a44");
        rect(g, 1, h - 16, w - 2, 13, C.alpha(pal.accent, 0.25));
        rect(g, 2, h - 15, w - 4, 1, pal.accent2);
        break;
      case "tree":
        rect(g, w / 2 - 1, h - 10, 2, 10, "#5a4432");
        circle(g, w / 2, h - 14, 6, "#3f6a4a");
        circle(g, w / 2 - 3, h - 16, 4, "#4f7a52");
        break;
      case "sakura":
        rect(g, w / 2 - 1, h - 10, 2, 10, "#5a4432");
        circle(g, w / 2, h - 14, 6, "#d88aa0");
        circle(g, w / 2 + 2, h - 17, 4, "#e8a8b8");
        break;
      case "ginkgo":
        rect(g, w / 2 - 1, h - 10, 2, 10, "#5a4432");
        circle(g, w / 2, h - 14, 6, "#d8a84c");
        circle(g, w / 2 - 2, h - 17, 4, "#e8c060");
        break;
      case "palm":
        rect(g, w / 2 - 0.8, h - 12, 1.8, 12, "#8a6a4a");
        rect(g, w / 2 - 6, h - 13, 6, 1.4, "#4f7a52");
        rect(g, w / 2 + 0.6, h - 13, 6, 1.4, "#4f7a52");
        break;
      default:
        rect(g, 0, h - 6, w, 6, C.shade(pal.wall, -0.1));
    }
  }

  window.DW_SPR = {
    drawPerson, drawAnimal, drawPropIcon, drawFurniture, bodyMetrics,
    drawOutlined, rect, circle, roundRect, propColor, OUT
  };
})();
