/* 巴西工作台 · 纯俯视 3/4 连续活城大地图生成器（纯 LF · 零依赖）
   选型 A：彻底废除每层天空与远景高楼断层。
   - 统一导出 BH = 240，全项目唯一真理源。
   - 先织全城贯通骨架（南北主干道 + 连续微弯河道），再长双排非对称错落街区。
   - 6 大精细建筑原型（shophouse / pavilion / chalet / modern / coastal / transit）
     + 专属室内剖面陈设 + 6 种多层簇团像素树 + 有机交界过渡带。
   - 严格四态碰撞网格（0=WALL, 1=LAND, 2=BRIDGE, 3=WATER），小根堆 A* 寻路。
*/
(function () {
  "use strict";
  if (window.DW_MAP) return;
  const C = window.DW_CORE;

  const BH = 240;          // 每层逻辑高（100% 实景俯视大地，无天空浪费）
  const CELL = 6;          // 寻路网格分辨率
  const AVE_W = 32;        // 南北主干道车行宽度
  const MAIN_Y0 = 108;     // 中央东西主干街北缘
  const MAIN_Y1 = 140;     // 中央东西主干街南缘
  const RIVER_W = 54;      // 纵贯河道宽

  const G_WALL = 0;
  const G_LAND = 1;
  const G_BRIDGE = 2;
  const G_WATER = 3;

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function px(g, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function disc(g, cx, cy, r, c) {
    const rr = Math.ceil(r);
    const r2 = r * r;
    g.fillStyle = c;
    for (let dy = -rr; dy <= rr; dy++) {
      const w = Math.sqrt(Math.max(0, r2 - dy * dy));
      if (w <= 0.1) continue;
      const x0 = Math.round(cx - w), x1 = Math.round(cx + w);
      g.fillRect(x0, Math.round(cy + dy), Math.max(1, x1 - x0), 1);
    }
  }
  function oval(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
      const ny = dy / ry;
      if (ny * ny > 1) continue;
      const w = rx * Math.sqrt(1 - ny * ny);
      g.fillRect(Math.round(cx - w), Math.round(cy + dy), Math.max(1, Math.round(w * 2)), 1);
    }
  }

  /* ---------- 小根堆（A* 性能保障） ---------- */
  function MinHeap() { this.a = []; }
  MinHeap.prototype.push = function (n) {
    const a = this.a; a.push(n);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      const t = a[p]; a[p] = a[i]; a[i] = t; i = p;
    }
  };
  MinHeap.prototype.pop = function () {
    const a = this.a;
    if (!a.length) return null;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      const len = a.length;
      while (true) {
        let s = i, l = i * 2 + 1, r = i * 2 + 2;
        if (l < len && a[l].f < a[s].f) s = l;
        if (r < len && a[r].f < a[s].f) s = r;
        if (s === i) break;
        const t = a[i]; a[i] = a[s]; a[s] = t; i = s;
      }
    }
    return top;
  };
  MinHeap.prototype.size = function () { return this.a.length; };

  /* ---------- 精细地面铺装纹理 ---------- */
  function fillGroundTexture(g, x0, y0, w, h, kind, pal, rnd, light, snowCover) {
    const base = snowCover ? (light ? "#e8eef5" : "#cad5e3")
      : kind === "grass" ? pal.floor
      : kind === "sand" ? pal.floor
      : kind === "snow" ? (light ? "#e4ebf3" : "#c4d0de")
      : kind === "asphalt" ? (light ? "#697384" : "#444c5c")
      : kind === "cobble" ? pal.floor
      : pal.floor;
    px(g, x0, y0, w, h, base);

    if (snowCover || kind === "snow") {
      // 柔和雪面起伏与微蓝阴影
      for (let i = 0; i < (w * h) / 140; i++) {
        const sx = x0 + rnd() * (w - 8), sy = y0 + rnd() * (h - 5);
        const sw = 4 + rnd() * 10, sh = 2 + rnd() * 3;
        px(g, sx, sy, sw, sh, C.alpha("#9fb8d1", light ? 0.28 : 0.26));
        px(g, sx + 1, sy - 1, sw - 2, 1.5, C.alpha("#ffffff", light ? 0.72 : 0.36));
      }
      for (let i = 0; i < (w * h) / 260; i++) {
        px(g, x0 + rnd() * w, y0 + rnd() * h, 1, 1, C.alpha("#ffffff", 0.75));
      }
      return;
    }

    if (kind === "grass") {
      // 自然草坪噪点 + 三叶小草 + 零星野花
      const d1 = C.mix(base, "#1e3a20", light ? 0.14 : 0.22);
      const l1 = C.mix(base, "#dcecc8", light ? 0.25 : 0.18);
      for (let i = 0; i < (w * h) / 65; i++) {
        const gx = x0 + rnd() * w, gy = y0 + rnd() * h;
        const cl = rnd() < 0.5 ? d1 : l1;
        px(g, gx, gy, 2 + (rnd() < 0.3 ? 1 : 0), 1, C.alpha(cl, 0.55));
        if (rnd() < 0.28) {
          px(g, gx, gy - 1, 1, 2, C.alpha(d1, 0.7));
          px(g, gx + 2, gy - 1, 1, 2, C.alpha(l1, 0.6));
        }
      }
      for (let i = 0; i < (w * h) / 700; i++) {
        const fx = x0 + rnd() * w, fy = y0 + rnd() * h;
        const fc = rnd() < 0.45 ? "#f8e27c" : (rnd() < 0.5 ? "#f6b3c8" : "#f7f7f2");
        px(g, fx, fy, 1, 1, C.alpha(fc, 0.85));
        px(g, fx + 1, fy + 1, 1, 1, C.alpha(d1, 0.55));
      }
    } else if (kind === "sand") {
      const d1 = C.mix(base, "#997443", 0.20);
      const l1 = C.mix(base, "#fff8e0", 0.34);
      for (let y = y0; y < y0 + h; y += 7) {
        const off = ((y * 3) % 11);
        for (let x = x0 + off; x < x0 + w; x += 18) {
          px(g, x, y, 7, 1, C.alpha(d1, 0.26));
          px(g, x + 1, y - 1, 5, 1, C.alpha(l1, 0.35));
        }
      }
      for (let i = 0; i < (w * h) / 110; i++) {
        px(g, x0 + rnd() * w, y0 + rnd() * h, 1, 1, C.alpha(rnd() < 0.5 ? d1 : l1, 0.52));
      }
    } else if (kind === "cobble") {
      // 交错温润石板砖纹理
      const d1 = C.mix(base, "#1e1a22", light ? 0.16 : 0.26);
      const l1 = C.mix(base, "#fff6e8", light ? 0.22 : 0.12);
      const rh = 6;
      for (let ry = 0; ry < h; ry += rh) {
        const row = (ry / rh) | 0;
        const step = 10;
        const off = (row % 2) * 5;
        for (let rx = -off; rx < w; rx += step) {
          const sx = Math.max(x0, x0 + rx);
          const sw = Math.min(x0 + w, x0 + rx + step - 1) - sx;
          if (sw <= 1) continue;
          const jitter = ((rx * 13 + ry * 7) & 3) - 1;
          const tc = jitter > 0 ? l1 : (jitter < 0 ? d1 : base);
          px(g, sx, y0 + ry, sw, rh - 1, C.alpha(tc, 0.38));
          px(g, sx, y0 + ry, sw, 1, C.alpha("#ffffff", light ? 0.22 : 0.08));
        }
      }
    } else if (kind === "stone") {
      const d1 = C.mix(base, "#1c222d", light ? 0.14 : 0.24);
      const l1 = C.mix(base, "#ffffff", light ? 0.22 : 0.09);
      for (let y = y0; y < y0 + h; y += 10) {
        for (let x = x0; x < x0 + w; x += 12) {
          const alt = (((x / 12) | 0) + ((y / 10) | 0)) % 2;
          px(g, x, y, 11, 9, C.alpha(alt ? l1 : d1, 0.22));
          px(g, x, y, 11, 1, C.alpha("#ffffff", light ? 0.18 : 0.06));
        }
      }
      for (let i = 0; i < (w * h) / 220; i++) {
        px(g, x0 + rnd() * w, y0 + rnd() * h, 1, 1, C.alpha(d1, 0.35));
      }
    } else if (kind === "asphalt") {
      for (let i = 0; i < (w * h) / 48; i++) {
        const c = rnd() < 0.5 ? "#ffffff" : "#000000";
        px(g, x0 + rnd() * w, y0 + rnd() * h, 1, 1, C.alpha(c, rnd() * 0.09));
      }
    } else if (kind === "wood") {
      const d1 = C.mix(base, "#2b1d12", 0.26);
      const l1 = C.mix(base, "#ffe8c6", 0.16);
      for (let y = y0; y < y0 + h; y += 5) {
        px(g, x0, y, w, 1, C.alpha(d1, 0.36));
        px(g, x0, y + 1, w, 1, C.alpha(l1, 0.16));
      }
    }
  }

  /* ---------- 道路、斑马线、路缘石 ---------- */
  function drawRoadV(g, cx, y0, y1, w, pal, light, snowCover) {
    const x0 = Math.round(cx - w / 2);
    const curbW = 4;
    const roadC = snowCover ? (light ? "#93a3b5" : "#617083") : (light ? "#707887" : "#404654");
    const curbC = snowCover ? "#dce4ee" : (light ? "#cfc8be" : "#7e7874");
    const sideC = snowCover ? "#eef3f8" : (light ? "#ded7cc" : "#68625e");
    // 双侧人行道
    px(g, x0 - curbW - 5, y0, 5, y1 - y0, sideC);
    px(g, x0 + w + curbW, y0, 5, y1 - y0, sideC);
    // 路缘石
    px(g, x0 - curbW, y0, curbW, y1 - y0, curbC);
    px(g, x0 + w, y0, curbW, y1 - y0, curbC);
    px(g, x0 - 1, y0, 1, y1 - y0, C.alpha("#000000", 0.25));
    px(g, x0 + w, y0, 1, y1 - y0, C.alpha("#ffffff", 0.18));
    // 沥青路面
    px(g, x0, y0, w, y1 - y0, roadC);
    for (let y = y0; y < y1; y += 3) {
      px(g, x0 + 2 + ((y * 7) % (w - 5)), y, 1, 1, C.alpha("#ffffff", 0.08));
      px(g, x0 + 1 + ((y * 13) % (w - 4)), y + 1, 1, 1, C.alpha("#000000", 0.12));
    }
    // 中心虚线
    const dashC = C.alpha(light ? "#f8f0dc" : "#e8d8a8", 0.68);
    for (let y = y0 + 4; y < y1 - 4; y += 12) {
      px(g, cx - 1, y, 2, 6, dashC);
    }
    // 井盖
    if (y1 - y0 > 60) {
      disc(g, cx - 6, y0 + 42, 3, C.mix(roadC, "#000000", 0.35));
      disc(g, cx - 6, y0 + 42, 2, C.mix(roadC, "#ffffff", 0.1));
    }
  }

  function drawRoadH(g, x0, x1, y0, y1, pal, light, snowCover) {
    const h = y1 - y0;
    const roadC = snowCover ? (light ? "#93a3b5" : "#617083") : (light ? "#707887" : "#404654");
    const curbC = snowCover ? "#dce4ee" : (light ? "#cfc8be" : "#7e7874");
    const sideC = snowCover ? "#eef3f8" : (light ? "#ded7cc" : "#68625e");
    px(g, x0, y0 - 5, x1 - x0, 5, sideC);
    px(g, x0, y1, x1 - x0, 5, sideC);
    px(g, x0, y0 - 2, x1 - x0, 2, curbC);
    px(g, x0, y1, x1 - x0, 2, curbC);
    px(g, x0, y0, x1 - x0, h, roadC);
    px(g, x0, y0, x1 - x0, 1, C.alpha("#000000", 0.25));
    for (let x = x0 + 6; x < x1 - 6; x += 14) {
      px(g, x, Math.round((y0 + y1) / 2) - 1, 7, 2, C.alpha(light ? "#f8f0dc" : "#e8d8a8", 0.62));
    }
    for (let x = x0 + 4; x < x1 - 4; x += 11) {
      px(g, x, y0 + ((x * 5) % (h - 4)), 1, 1, C.alpha("#ffffff", 0.08));
    }
  }

  function drawCrosswalk(g, x, y, horizontal, span, light) {
    const c = C.alpha(light ? "#fcfaf2" : "#e8e4da", 0.78);
    if (horizontal) {
      for (let ox = 0; ox < span - 2; ox += 5) px(g, x + ox, y, 3, 9, c);
    } else {
      for (let oy = 0; oy < span - 2; oy += 5) px(g, x, y + oy, 9, 3, c);
    }
  }

  /* ---------- 精致多层簇团像素树（6 种） ---------- */
  function drawTree(g, cx, by, kind, pal, rnd, snowCover, canopies) {
    // 记录前景树冠用于渲染层可选的遮挡质感
    if (canopies) canopies.push({ x: cx, y: by, kind });
    // 地面柔和 45° 椭圆投影
    oval(g, cx + 4, by + 1, kind === "pine" ? 9 : 12, 4, C.alpha("#0d1218", 0.24));

    if (kind === "palm") {
      // 热带弯曲椰子树
      for (let i = 0; i < 18; i++) {
        const tx = cx + Math.sin(i * 0.14) * 3;
        px(g, tx - 2, by - i, 4, 1, i % 3 === 0 ? "#6e4e35" : "#8f6a49");
        px(g, tx - 1, by - i, 1, 1, "#b08863");
      }
      const ty = by - 18, tx = cx + 2;
      const leaves = [[-13, -2, 13, 3], [2, -2, 13, 3], [-10, -7, 10, 3], [2, -7, 10, 3], [-7, 2, 8, 3], [2, 2, 8, 3]];
      for (const l of leaves) {
        px(g, tx + l[0], ty + l[1], l[2], l[3], "#366b3a");
        px(g, tx + l[0] + 1, ty + l[1], l[2] - 2, 1, "#6eb05e");
      }
      disc(g, tx - 1, ty + 2, 2, "#6c4829");
      disc(g, tx + 2, ty + 3, 1.8, "#58391e");
      return;
    }

    if (kind === "pine") {
      // 层次分明的云杉（冬季自动覆雪）
      px(g, cx - 2, by - 7, 4, 8, "#5b3f2b");
      px(g, cx - 1, by - 7, 1, 7, "#7d5a3f");
      const tiers = [{ y: -7, w: 22, h: 8 }, { y: -13, w: 18, h: 8 }, { y: -19, w: 13, h: 8 }, { y: -25, w: 8, h: 7 }];
      for (const tr of tiers) {
        px(g, cx - tr.w / 2, by + tr.y - 2, tr.w, tr.h, "#22463a");
        px(g, cx - tr.w / 2 + 1, by + tr.y - 4, tr.w - 2, tr.h, "#2e614e");
        px(g, cx - tr.w / 2 + 2, by + tr.y - 5, tr.w - 6, 3, "#498269");
        if (snowCover) {
          px(g, cx - tr.w / 2 + 1, by + tr.y - 4, tr.w - 2, 2.5, "#eef4fa");
          px(g, cx - tr.w / 2 + 3, by + tr.y - 5, tr.w - 6, 2, "#ffffff");
        }
      }
      return;
    }

    if (kind === "willow") {
      // 水乡垂柳
      px(g, cx - 2, by - 14, 4, 15, "#594331");
      px(g, cx - 1, by - 14, 1, 13, "#7a5e47");
      const cy = by - 16;
      disc(g, cx - 6, cy + 2, 6, "#3a6944");
      disc(g, cx + 6, cy + 2, 6, "#3a6944");
      disc(g, cx, cy - 3, 8, "#4f8656");
      disc(g, cx - 2, cy - 5, 5, "#74ab6e");
      // 垂柳丝
      for (let ox = -10; ox <= 10; ox += 3) {
        const len = 8 + ((Math.abs(ox) * 3) % 7);
        px(g, cx + ox, cy + 2, 1, len, ox % 2 === 0 ? "#669c60" : "#447349");
        px(g, cx + ox, cy + 2 + len, 1, 2, "#87bd7a");
      }
      return;
    }

    // 阔叶 / 樱花 / 银杏 多圆簇团树
    const palLeaf = kind === "sakura"
      ? ["#b85d7e", "#e38eb0", "#f9cadc", "#fff0f5"]
      : kind === "ginkgo"
      ? ["#a87420", "#dba636", "#f5cd58", "#fff09c"]
      : [C.mix(pal.plant, "#142616", 0.35), pal.plant, C.mix(pal.plant, "#b8e084", 0.32), "#d6f0a8"];
    px(g, cx - 2.5, by - 12, 5, 13, "#4f3728");
    px(g, cx - 1.5, by - 12, 2, 12, "#73533d");
    px(g, cx - 4, by - 1, 2, 2, "#4f3728");
    px(g, cx + 2, by - 1, 2, 2, "#4f3728");
    const cy = by - 16;
    // 外描暗色叶影
    disc(g, cx - 7, cy + 2, 6.2, "#241a20");
    disc(g, cx + 7, cy + 2, 6.2, "#241a20");
    disc(g, cx, cy - 3, 9.2, "#241a20");
    // 暗部叶簇
    disc(g, cx - 7, cy + 2, 5.4, palLeaf[0]);
    disc(g, cx + 7, cy + 2, 5.4, palLeaf[0]);
    disc(g, cx, cy + 3, 6.2, palLeaf[0]);
    // 中部叶簇
    disc(g, cx - 5, cy - 1, 5.8, palLeaf[1]);
    disc(g, cx + 5, cy - 1, 5.6, palLeaf[1]);
    disc(g, cx, cy - 4, 8.2, palLeaf[1]);
    // 受光亮部
    disc(g, cx - 3, cy - 5, 5.2, palLeaf[2]);
    disc(g, cx + 3, cy - 5, 3.8, palLeaf[2]);
    for (let i = 0; i < 6; i++) {
      px(g, cx - 6 + rnd() * 11, cy - 8 + rnd() * 6, 1, 1, palLeaf[3]);
    }
    if (snowCover) {
      disc(g, cx - 2, cy - 6, 4.5, "#eef4fa");
      disc(g, cx + 4, cy - 4, 3, "#ffffff");
    }
    // 树下散落花瓣 / 银杏叶
    if (kind === "sakura" || kind === "ginkgo") {
      for (let i = 0; i < 9; i++) {
        px(g, cx - 14 + rnd() * 28, by - 3 + rnd() * 8, 2, 1, C.alpha(i % 2 ? palLeaf[2] : palLeaf[3], 0.85));
      }
    }
  }

  /* ---------- 专属室内剖面陈设绘制 ---------- */
  function drawInteriorRoom(g, ix, iy, iw, ih, iKind, pal, rnd) {
    const floorC = iKind === "onsen_hall" ? "#8b7254" : iKind === "library" || iKind === "living" || iKind === "cabin_hearth" ? "#9e7552" : "#cdc4b6";
    px(g, ix, iy, iw, ih, floorC);
    // 细木地板 / 地砖纹
    if (iKind === "mart" || iKind === "lobby" || iKind === "pharmacy" || iKind === "arcade" || iKind === "classroom") {
      for (let y = iy; y < iy + ih; y += 6) {
        for (let x = ix; x < ix + iw; x += 6) {
          if ((((x / 6) | 0) + ((y / 6) | 0)) % 2 === 0) px(g, x, y, 6, 6, C.alpha("#ffffff", 0.14));
        }
      }
    } else {
      for (let y = iy; y < iy + ih; y += 4) px(g, ix, y, iw, 1, C.alpha("#000000", 0.12));
    }
    // 室内墙阴影
    px(g, ix, iy, iw, 3, C.alpha("#000000", 0.22));
    // 暖色地毯或重点区域
    if (iKind === "living" || iKind === "catcafe" || iKind === "cabin_hearth" || iKind === "teahouse") {
      px(g, ix + 5, iy + 8, Math.max(12, iw - 10), Math.max(10, ih - 13), iKind === "teahouse" ? "#95a86b" : "#c76c5b");
      px(g, ix + 7, iy + 10, Math.max(8, iw - 14), Math.max(6, ih - 17), C.alpha("#f8e6c8", 0.25));
    }
    // 专属家具细节
    if (iKind === "cafe" || iKind === "wine_bar") {
      // L型吧台 + 咖啡机 + 暖杯
      px(g, ix + 3, iy + 3, iw - 12, 6, "#5c3f28");
      px(g, ix + 3, iy + 3, iw - 12, 2, "#b88a60");
      px(g, ix + 6, iy + 1, 5, 4, "#3a404c");
      px(g, ix + 7, iy + 2, 2, 1, "#ffae5c");
      px(g, ix + 15, iy + 2, 2, 2, "#f8f4ed");
    } else if (iKind === "ramen") {
      px(g, ix + 2, iy + 3, iw - 4, 6, "#784930");
      px(g, ix + 2, iy + 3, iw - 4, 2, "#c8905c");
      for (let rx = ix + 6; rx < ix + iw - 8; rx += 11) {
        disc(g, rx, iy + 5, 2, "#f8f4e8");
        px(g, rx - 1, iy + 4, 2, 1, "#e8924f");
      }
      // 暖红布帘门头
      px(g, ix + 3, iy - 2, iw - 6, 3, "#c4453a");
    } else if (iKind === "mart" || iKind === "shop" || iKind === "pharmacy") {
      // 货架 + 饮料冰柜
      px(g, ix + 2, iy + 2, iw - 4, 5, "#dcebf2");
      px(g, ix + 3, iy + 3, iw - 6, 3, "#6cc3dc");
      for (let sx = ix + 4; sx < ix + iw - 6; sx += 7) {
        px(g, sx, iy + 10, 5, 9, "#a38362");
        px(g, sx + 1, iy + 11, 3, 2, iKind === "pharmacy" ? "#68c79e" : "#e8785c");
        px(g, sx + 1, iy + 15, 3, 2, "#f0c858");
      }
    } else if (iKind === "classroom") {
      // 绿黑板 + 讲台 + 课桌
      px(g, ix + 8, iy + 1, iw - 16, 5, "#2d5c46");
      px(g, ix + 7, iy + 5, iw - 14, 1, "#a6754b");
      px(g, ix + 11, iy + 2, 10, 1, "#e8f2ec");
      for (let dx = ix + 5; dx < ix + iw - 8; dx += 12) {
        px(g, dx, iy + 10, 8, 5, "#b88a5a");
        px(g, dx, iy + 15, 8, 1, "#5c4128");
      }
    } else if (iKind === "library" || iKind === "vinyl") {
      // 整墙书架 / 黑胶架
      for (let bx = ix + 3; bx < ix + iw - 4; bx += 6) {
        px(g, bx, iy + 1, 5, 8, "#5e3e28");
        px(g, bx + 1, iy + 2, 1, 3, "#d95745");
        px(g, bx + 2, iy + 2, 1, 3, "#50a8a0");
        px(g, bx + 3, iy + 2, 1, 3, "#e8b84c");
      }
    } else if (iKind === "catcafe") {
      // 猫爬架 + 软垫
      px(g, ix + 4, iy + 3, 8, 10, "#d8b48c");
      px(g, ix + 5, iy + 1, 6, 3, "#f5dec0");
      disc(g, ix + iw - 10, iy + 10, 4, "#f0a0b0");
    } else if (iKind === "cabin_hearth") {
      // 壁炉暖火光
      px(g, ix + Math.floor(iw / 2) - 5, iy + 1, 10, 6, "#5c5658");
      px(g, ix + Math.floor(iw / 2) - 3, iy + 3, 6, 4, "#ff9238");
      px(g, ix + Math.floor(iw / 2) - 2, iy + 4, 4, 2, "#ffe680");
    } else if (iKind === "living") {
      // 沙发 + 小茶几
      px(g, ix + 4, iy + 2, 14, 6, "#c46b5c");
      px(g, ix + 4, iy + 2, 14, 2, "#df8c7c");
      px(g, ix + 6, iy + 10, 10, 5, "#b88a5a");
    } else if (iKind === "arcade") {
      for (let ax = ix + 4; ax < ix + iw - 8; ax += 9) {
        px(g, ax, iy + 2, 7, 9, "#343b52");
        px(g, ax + 1, iy + 4, 5, 3, ax % 2 ? "#4ce0d2" : "#ff789e");
      }
    } else if (iKind === "office" || iKind === "studio") {
      for (let ox = ix + 4; ox < ix + iw - 10; ox += 13) {
        px(g, ox, iy + 3, 10, 5, "#dcd6cc");
        px(g, ox + 3, iy + 1, 4, 3, "#2b3544");
        px(g, ox + 4, iy + 2, 2, 1, "#7ad8f5");
      }
    }
    // 门洞处地垫
    px(g, ix + Math.floor(iw / 2) - 5, iy + ih - 3, 10, 3, pal.accent);
  }

  /* ---------- 6 大高精建筑原型 ---------- */
  function drawArchBuilding(g, b, archetype, pal, rnd, light, snowCover, emitters) {
    const x = Math.round(b.x), y = Math.round(b.y), w = Math.round(b.w), h = Math.round(b.h);
    const doorW = 16, doorX = Math.round(b.doorX);
    const wallH = Math.round(h * 0.56);
    const roofH = h - wallH;
    const roofY = y;
    const wallY = y + roofH;

    // 45° 柔和建筑落地投影
    px(g, x + 5, y + 6, w + 2, h + 2, C.alpha("#0c1118", light ? 0.16 : 0.34));
    // 1px 外轮廓基底
    px(g, x - 2, roofY - 1, w + 4, h + 2, "#241a24");

    if (archetype === "chalet") {
      // ---- 雪国原木尖顶木屋 ----
      const woodWall = C.shade(pal.wall, b.tone * 0.08);
      px(g, x, wallY, w, wallH, woodWall);
      for (let wy = wallY + 3; wy < y + h; wy += 4) px(g, x, wy, w, 1, C.alpha("#3a2414", 0.32));
      // 陡坡 A 字瓦顶 + 厚积雪波浪 + 冰凌
      const rf = "#7a3b38";
      px(g, x - 3, roofY + 2, w + 6, roofH, rf);
      px(g, x - 1, roofY, w + 2, roofH - 3, C.shade(rf, 0.16));
      for (let rx = x - 2; rx < x + w + 2; rx += 5) {
        const drop = (rx % 3) + 2;
        px(g, rx, roofY + 1, 5, Math.min(roofH - 2, 6 + drop), "#eef4fa");
        px(g, rx, roofY, 5, 3, "#ffffff");
        // 檐下冰凌
        if (rx % 2 === 0) px(g, rx + 2, wallY, 1, 2 + (rx % 3), "#b8e4f8");
      }
      // 脊梁装饰
      px(g, x - 2, roofY, w + 4, 2, "#ffffff");
      // 石砌烟囱 + 动态炊烟锚点
      const chx = x + w - 14;
      px(g, chx, roofY - 8, 8, 10, "#241a24");
      px(g, chx + 1, roofY - 7, 6, 9, "#6d6970");
      px(g, chx, roofY - 8, 8, 2, "#eef4fa");
      if (emitters) emitters.push({ kind: "smoke", x: chx + 4, y: roofY - 9, band: b.band });
      // 十字暖窗 + 门口柴堆
      for (const wx of [x + 6, x + w - 16]) {
        if (Math.abs(wx - doorX) < 10) continue;
        px(g, wx - 1, wallY + 5, 11, 10, "#3b2314");
        px(g, wx, wallY + 6, 9, 8, "#ffcf73");
        px(g, wx + 4, wallY + 6, 1, 8, "#3b2314");
        px(g, wx, wallY + 9, 9, 1, "#3b2314");
        px(g, wx - 1, wallY + 14, 11, 2, "#eef4fa");
      }
      px(g, x + 2, y + h - 5, 7, 5, "#6b4829");
      px(g, x + 3, y + h - 4, 2, 2, "#b58454");
      px(g, x + 6, y + h - 4, 2, 2, "#b58454");
      if (emitters) emitters.push({ kind: "glow", x: x + w / 2, y: wallY + 10, r: 22, color: "#ffb85c", band: b.band });
    } else if (archetype === "pavilion") {
      // ---- 东方飞檐青瓦阁楼 ----
      const wallC = b.tone > 0 ? "#ebe0cf" : pal.wall;
      px(g, x, wallY, w, wallH, wallC);
      // 朱红木柱
      px(g, x + 1, wallY, 3, wallH, "#b83e32");
      px(g, x + w - 4, wallY, 3, wallH, "#b83e32");
      px(g, x + 1, y + h - 3, w - 2, 3, "#6d6660");
      // 飞檐翘角青瓦重檐
      const rf = "#2e394a";
      px(g, x - 5, roofY + roofH - 6, w + 10, 6, rf);
      px(g, x - 6, roofY + roofH - 8, 4, 3, "#404d62"); // 左翘角
      px(g, x + w + 2, roofY + roofH - 8, 4, 3, "#404d62"); // 右翘角
      px(g, x - 2, roofY + 3, w + 4, roofH - 7, C.shade(rf, 0.12));
      px(g, x + 4, roofY, w - 8, 4, "#586882");
      // 逐列瓦楞高光
      for (let rx = x - 3; rx < x + w + 3; rx += 4) {
        px(g, rx, roofY + 4, 1, roofH - 5, C.alpha("#9cb0cc", 0.35));
      }
      if (snowCover) px(g, x - 2, roofY + 1, w + 4, 3, "#eef4fa");
      // 木格障子窗
      for (const wx of [x + 7, x + w - 19]) {
        if (Math.abs(wx - doorX) < 10) continue;
        px(g, wx, wallY + 4, 12, 11, "#6b432a");
        px(g, wx + 1, wallY + 5, 10, 9, "#ffe4ad");
        px(g, wx + 4, wallY + 5, 1, 9, "#6b432a");
        px(g, wx + 8, wallY + 5, 1, 9, "#6b432a");
        px(g, wx + 1, wallY + 9, 10, 1, "#6b432a");
      }
      // 檐下红灯笼锚点（渲染层画摇晃动画）
      for (const lx of [x + 6, x + w - 7]) {
        px(g, lx, roofY + roofH, 1, 3, "#3a251c");
        px(g, lx - 2, roofY + roofH + 2, 5, 5, "#df4638");
        px(g, lx - 1, roofY + roofH + 3, 3, 3, "#ff9d6b");
        if (emitters) emitters.push({ kind: "glow", x: lx, y: roofY + roofH + 5, r: 16, color: "#ff7242", band: b.band });
      }
    } else if (archetype === "modern") {
      // ---- 现代玻璃幕墙馆 ----
      const wallC = C.shade(pal.wall, b.tone * 0.05);
      px(g, x, wallY, w, wallH, wallC);
      // 平屋顶女儿墙 + 绿植槽/太阳能板
      px(g, x - 2, roofY, w + 4, roofH, pal.roof);
      px(g, x, roofY + 2, w, roofH - 4, C.shade(pal.roof, 0.25));
      px(g, x - 2, roofY, w + 4, 2, C.shade(pal.trim, 0.1));
      if (rnd() < 0.65) {
        px(g, x + 5, roofY + 4, 14, 5, "#4c7a52");
        px(g, x + 6, roofY + 5, 4, 3, "#78b86a");
        px(g, x + 12, roofY + 5, 5, 3, "#60a058");
      } else {
        px(g, x + w - 18, roofY + 3, 12, 6, "#2c4669");
        px(g, x + w - 16, roofY + 4, 8, 1, "#7cc8f0");
      }
      // 大落地玻璃窗（隐约透出暖色室内）
      for (let gx = x + 4; gx < x + w - 10; gx += 16) {
        if (gx + 12 > doorX - 2 && gx < doorX + doorW + 2) continue;
        px(g, gx, wallY + 3, 13, wallH - 5, "#2b3d54");
        px(g, gx + 1, wallY + 4, 11, wallH - 7, light ? "#8cc4df" : "#ffd68c");
        px(g, gx + 2, wallY + 5, 3, wallH - 9, C.alpha("#ffffff", 0.35));
        px(g, gx + 6, wallY + 4, 1, wallH - 7, "#2b3d54");
      }
      px(g, x, y + h - 3, w, 3, C.mix(wallC, "#262b35", 0.35));
    } else if (archetype === "coastal") {
      // ---- 海滨蓝白度假屋 / 港口风 ----
      const wallC = light ? "#f4efe4" : pal.wall;
      px(g, x, wallY, w, wallH, wallC);
      px(g, x - 3, roofY + 1, w + 6, roofH, pal.roof);
      for (let rx = x - 2; rx < x + w + 2; rx += 6) {
        px(g, rx, roofY + 1, 3, roofH, C.alpha("#ffffff", 0.26));
      }
      px(g, x - 3, roofY + roofH - 2, w + 6, 2, "#ffffff");
      // 蓝框百叶窗 + 救生圈
      for (const wx of [x + 6, x + w - 16]) {
        if (Math.abs(wx - doorX) < 10) continue;
        px(g, wx, wallY + 4, 10, 9, "#2d6f94");
        px(g, wx + 1, wallY + 5, 8, 7, "#9ce2f2");
        px(g, wx + 4, wallY + 5, 1, 7, "#2d6f94");
      }
      disc(g, x + 5, wallY + 14, 3, "#e04c42");
      disc(g, x + 5, wallY + 14, 1.4, "#ffffff");
    } else if (archetype === "transit") {
      // ---- 地铁 / 嘉年华 / 音乐节彩条馆 ----
      px(g, x, wallY, w, wallH, pal.wall);
      px(g, x - 3, roofY, w + 6, roofH, pal.roof);
      for (let sx = x - 2; sx < x + w + 2; sx += 8) {
        px(g, sx, roofY + 1, 4, roofH - 2, pal.accent);
      }
      // 顶灯串
      for (let lx = x + 2; lx < x + w - 2; lx += 8) {
        px(g, lx, wallY, 2, 2, "#ffe680");
      }
      // 售票/展示窗
      px(g, x + 5, wallY + 4, Math.min(18, w - 28), 10, "#243044");
      px(g, x + 6, wallY + 5, Math.min(16, w - 30), 8, C.alpha(pal.accent2, 0.72));
    } else {
      // ---- 烟火骑楼 / 町屋 (shophouse) ----
      const wallC = C.shade(pal.wall, b.tone * 0.08);
      px(g, x, wallY, w, wallH, wallC);
      // 细砖纹
      for (let by = wallY + 4; by < y + h - 3; by += 5) {
        px(g, x, by, w, 1, C.alpha("#000000", 0.08));
      }
      // 斜坡瓦顶
      const rf = C.shade(pal.roof, b.tone * 0.05);
      px(g, x - 3, roofY, w + 6, roofH, rf);
      px(g, x - 3, roofY, w + 6, 2, C.shade(rf, 0.25));
      for (let rx = x - 2; rx < x + w + 2; rx += 5) {
        px(g, rx, roofY + 2, 2, roofH - 2, C.alpha("#000000", 0.16));
      }
      if (snowCover) px(g, x - 2, roofY, w + 4, 3, "#eef4fa");
      // 空调外机
      px(g, x + w - 11, wallY + 3, 8, 6, "#b8bfc8");
      disc(g, x + w - 8, wallY + 6, 2, "#545b66");
      // 霓虹竖招
      px(g, x - 4, wallY + 2, 5, 14, "#241a24");
      px(g, x - 3, wallY + 3, 3, 12, pal.accent);
      px(g, x - 2, wallY + 5, 1, 2, "#ffffff");
      px(g, x - 2, wallY + 9, 1, 2, "#ffffff");
      // 条纹波浪雨棚
      for (let sx = x + 2; sx < x + w - 2; sx += 4) {
        px(g, sx, wallY + wallH - 13, 4, 4, ((sx / 4) | 0) % 2 === 0 ? pal.accent : "#f8f4ed");
      }
      px(g, x + 2, wallY + wallH - 9, w - 4, 1, C.alpha("#000000", 0.32));
      // 橱窗暖光
      for (const wx of [x + 5, x + w - 17]) {
        if (Math.abs(wx - doorX) < 10) continue;
        px(g, wx, wallY + wallH - 8, 12, 6, "#322b26");
        px(g, wx + 1, wallY + wallH - 7, 10, 4, "#ffda91");
      }
      if (emitters) emitters.push({ kind: "glow", x: x + w / 2, y: wallY + wallH - 6, r: 20, color: "#ffbd6b", band: b.band });
    }

    // 统一精致木门 / 玻璃推门 + 门前石阶 + 小盆栽
    px(g, doorX - 1, y + h - 13, doorW + 2, 13, "#241a24");
    px(g, doorX, y + h - 12, doorW, 12, archetype === "modern" ? "#7ac4de" : "#6e4a30");
    px(g, doorX + doorW / 2, y + h - 12, 1, 12, "#241a24");
    px(g, doorX + 3, y + h - 9, 3, 4, "#ffdfa0");
    px(g, doorX + doorW - 6, y + h - 9, 3, 4, "#ffdfa0");
    px(g, doorX - 2, y + h, doorW + 4, 3, C.mix(pal.path, "#d8d0c4", 0.3));
    // 门侧盆栽
    px(g, doorX - 7, y + h - 4, 4, 4, "#a86442");
    disc(g, doorX - 5, y + h - 6, 2.5, "#4b8a52");
    disc(g, doorX - 5.5, y + h - 7, 1.2, "#80c472");
  }

  /* ---------- 特色地标绘制（红白灯塔 / 温泉池 / 滑冰池 / 旋转木马 / 地铁铁轨） ---------- */
  function drawLandmark(g, lm, pal, light, snowCover, emitters, bandIdx) {
    if (lm.kind === "lighthouse") {
      const cx = lm.x, by = lm.y;
      oval(g, cx + 5, by + 1, 14, 5, C.alpha("#0c1118", 0.25));
      px(g, cx - 8, by - 42, 16, 42, "#241a24");
      for (let i = 0; i < 6; i++) {
        const yy = by - 40 + i * 7;
        const tw = 10 + i * 0.8;
        px(g, cx - tw / 2, yy, tw, 7, i % 2 === 0 ? "#df4638" : "#f8f4ed");
      }
      px(g, cx - 7, by - 47, 14, 6, "#2c3442");
      px(g, cx - 5, by - 46, 10, 4, "#ffea8c");
      disc(g, cx, by - 49, 5, "#df4638");
      emitters.push({ kind: "beacon", x: cx, y: by - 44, band: bandIdx });
    } else if (lm.kind === "onsen_pool") {
      const { x, y, w, h } = lm;
      oval(g, x + w / 2, y + h / 2, w / 2 + 5, h / 2 + 4, "#5c5750");
      oval(g, x + w / 2, y + h / 2, w / 2 + 2, h / 2 + 1, "#7c756c");
      oval(g, x + w / 2, y + h / 2, w / 2, h / 2 - 1, "#4aa8a6");
      oval(g, x + w / 2 - 4, y + h / 2 - 2, w / 2 - 6, h / 2 - 4, "#6cc8c6");
      // 池边石头与木桶
      disc(g, x + 2, y + 6, 4, "#6e6a64");
      disc(g, x + w - 4, y + h - 6, 5, "#605c58");
      px(g, x + w - 12, y + 2, 6, 5, "#b88a5a");
      emitters.push({ kind: "steam", x: x + w / 2, y: y + h / 2, w, band: bandIdx });
    } else if (lm.kind === "ice_rink") {
      const { x, y, w, h } = lm;
      oval(g, x + w / 2, y + h / 2, w / 2 + 3, h / 2 + 3, "#e4eef6");
      oval(g, x + w / 2, y + h / 2, w / 2, h / 2, "#8fd0f2");
      oval(g, x + w / 2 - 3, y + h / 2 - 2, w / 2 - 5, h / 2 - 4, "#b8e6fc");
      px(g, x + 10, y + 8, 12, 2, C.alpha("#ffffff", 0.65));
      px(g, x + w - 22, y + h - 10, 10, 2, C.alpha("#ffffff", 0.6));
    } else if (lm.kind === "carousel") {
      const cx = lm.x, by = lm.y;
      oval(g, cx, by, 20, 9, "#241a24");
      oval(g, cx, by, 18, 7, "#f0d090");
      for (let i = 0; i < 6; i++) {
        const px2 = cx - 12 + i * 5;
        px(g, px2, by - 16, 1, 14, "#e8c060");
        px(g, px2 - 1, by - 8 + (i % 2) * 3, 3, 3, i % 2 ? "#f87098" : "#68c8e8");
      }
      oval(g, cx, by - 18, 19, 6, "#d94b5a");
      for (let sx = -14; sx <= 14; sx += 7) px(g, cx + sx, by - 21, 4, 6, "#fcf8ed");
      px(g, cx - 1, by - 28, 2, 7, "#ffd45c");
      emitters.push({ kind: "glow", x: cx, y: by - 12, r: 26, color: "#ffd270", band: bandIdx });
    } else if (lm.kind === "fountain") {
      const cx = lm.x, cy = lm.y;
      oval(g, cx, cy, 16, 9, "#6d7682");
      oval(g, cx, cy, 13, 7, "#4ba6c9");
      oval(g, cx, cy - 1, 10, 5, "#78cce8");
      px(g, cx - 2, cy - 9, 4, 9, "#b8c2ce");
      disc(g, cx, cy - 10, 3, "#e8f4fa");
      emitters.push({ kind: "splash", x: cx, y: cy - 8, band: bandIdx });
    } else if (lm.kind === "metro_track") {
      // 真实地铁铁轨与黄黑安全线
      const { x, y, w } = lm;
      px(g, x, y - 5, w, 4, "#e8c43c");
      for (let ox = 0; ox < w; ox += 8) px(g, x + ox, y - 5, 4, 4, "#2c313c");
      px(g, x, y, w, 24, "#22252e");
      for (let ox = 0; ox < w; ox += 7) px(g, x + ox, y + 3, 3, 18, "#4c3b30");
      px(g, x, y + 5, w, 2, "#9ca6b4");
      px(g, x, y + 17, w, 2, "#9ca6b4");
    } else if (lm.kind === "snowman") {
      const cx = lm.x, by = lm.y;
      oval(g, cx + 2, by + 1, 6, 2.5, C.alpha("#38506b", 0.25));
      disc(g, cx, by - 4, 5.5, "#241a24");
      disc(g, cx, by - 4, 4.7, "#f4f8fc");
      disc(g, cx, by - 11, 4.0, "#241a24");
      disc(g, cx, by - 11, 3.2, "#ffffff");
      px(g, cx - 3, by - 8, 6, 2, "#d9453c"); // 围巾
      px(g, cx + 1, by - 11, 3, 1, "#f0882e"); // 胡萝卜鼻
      px(g, cx - 2, by - 13, 1, 1, "#241a24");
      px(g, cx + 1, by - 13, 1, 1, "#241a24");
    }
  }

  /* ---------- 连续微弯河道与跨河石拱桥 ---------- */
  function riverXAt(band, y) {
    const t = Math.max(0, Math.min(1, y / BH));
    return band.riverEntryX + (band.riverExitX - band.riverEntryX) * t + Math.sin(t * Math.PI) * band.riverCurve;
  }

  function drawRiver(g, band, pal, light, snowCover) {
    if (!band.hasRiver) return;
    const hw = RIVER_W / 2;
    const bankC = snowCover ? "#dbe5f0" : (band.scene.id === "seaside" ? "#d9c296" : "#8d8478");
    const rimC = "#241a24";
    const deepC = pal.water;
    const shallowC = C.mix(pal.water, "#a8e6f0", light ? 0.35 : 0.22);
    for (let y = 0; y < BH; y += 2) {
      const cx = Math.round(riverXAt(band, y));
      // 石砌驳岸
      px(g, cx - hw - 4, y, RIVER_W + 8, 2, bankC);
      px(g, cx - hw - 1, y, 1, 2, rimC);
      px(g, cx + hw, y, 1, 2, rimC);
      // 水色渐变层次
      px(g, cx - hw, y, RIVER_W, 2, deepC);
      px(g, cx - hw + 2, y, 5, 2, shallowC);
      px(g, cx + hw - 7, y, 5, 2, shallowC);
      if ((y / 2) % 4 === 0) {
        px(g, cx - hw + 10 + ((y * 3) % 24), y, 8, 1, C.alpha("#e8f8ff", 0.22));
      }
    }
    // 河道北端若上层无河（涵洞涌出）则绘制石砌拱形暗渠口，杜绝平顶硬切！
    if (band.idx > 0 && band.prevNoRiver) {
      const cx0 = Math.round(riverXAt(band, 0));
      px(g, cx0 - hw - 5, 0, RIVER_W + 10, 9, "#241a24");
      px(g, cx0 - hw - 4, 0, RIVER_W + 8, 8, "#8c847a");
      for (let bx = cx0 - hw - 2; bx < cx0 + hw + 2; bx += 6) px(g, bx, 0, 1, 7, C.alpha("#000000", 0.25));
      oval(g, cx0, 9, hw - 2, 7, "#162430");
      oval(g, cx0, 9, hw - 6, 4, C.alpha("#0d151d", 0.85));
      px(g, cx0 - hw - 4, 0, RIVER_W + 8, 2, "#b5ada0");
    }
    // 中央主干街跨河石拱桥 / 木桥
    const bx = Math.round(riverXAt(band, (MAIN_Y0 + MAIN_Y1) / 2));
    const bridgeL = bx - hw - 6, bridgeW = RIVER_W + 12;
    px(g, bridgeL, MAIN_Y1 + 2, bridgeW, 5, C.alpha("#0c1420", 0.35)); // 桥下阴影
    const deckC = band.scene.archetype === "pavilion" ? "#b84d3e" : "#b89672";
    px(g, bridgeL, MAIN_Y0 - 2, bridgeW, MAIN_Y1 - MAIN_Y0 + 4, "#241a24");
    px(g, bridgeL + 1, MAIN_Y0 - 1, bridgeW - 2, MAIN_Y1 - MAIN_Y0 + 2, deckC);
    for (let px2 = bridgeL + 4; px2 < bridgeL + bridgeW - 4; px2 += 6) {
      px(g, px2, MAIN_Y0, 1, MAIN_Y1 - MAIN_Y0, C.alpha("#000000", 0.18));
    }
    // 桥栏杆与石柱灯
    px(g, bridgeL, MAIN_Y0 - 3, bridgeW, 3, "#e8e0d0");
    px(g, bridgeL, MAIN_Y1, bridgeW, 3, "#e8e0d0");
    for (const lx of [bridgeL + 2, bridgeL + bridgeW - 6]) {
      px(g, lx, MAIN_Y0 - 6, 4, 4, "#ffdf9a");
      px(g, lx, MAIN_Y1 - 1, 4, 4, "#ffdf9a");
    }
  }

  /* ---------- 户外精致街具 ---------- */
  function drawStreetProps(g, band, pal, rnd, light) {
    const aveX = band.aveX;
    // 主干道两旁暖光路灯
    for (const ly of [32, 86, 166, 218]) {
      for (const lx of [aveX - AVE_W / 2 - 7, aveX + AVE_W / 2 + 5]) {
        px(g, lx, ly - 14, 2, 15, "#2b303c");
        px(g, lx - 1, ly - 16, 4, 3, "#ffea9c");
        band.emitters.push({ kind: "glow", x: lx + 1, y: ly - 15, r: 18, color: "#ffd87a", band: band.idx });
      }
    }
    // 座椅
    for (const st of band.seats) {
      px(g, st.x - 6, st.y - 2, 12, 5, "#241a24");
      px(g, st.x - 5, st.y - 1, 10, 3, st.color || "#b57d4a");
      px(g, st.x - 5, st.y - 1, 10, 1, C.shade(st.color || "#b57d4a", 0.25));
    }
    // 街角灌木花丛与石灯笼小品（让广场与林荫更丰盈有生活烟火气）
    for (const fl of (band.flowers || [])) {
      disc(g, fl.x + 1, fl.y + 1, 5, C.alpha("#0c1118", 0.18));
      disc(g, fl.x, fl.y, 4.5, "#3f7a46");
      disc(g, fl.x - 1, fl.y - 1, 3, "#5ea058");
      px(g, fl.x - 2, fl.y - 2, 1, 1, fl.c1);
      px(g, fl.x + 1, fl.y - 1, 1, 1, fl.c2);
      px(g, fl.x, fl.y + 1, 1, 1, fl.c1);
    }
    // 遮阳伞咖啡座
    for (const um of (band.umbrellas || [])) {
      oval(g, um.x + 3, um.y + 3, 9, 4, C.alpha("#0c1118", 0.22));
      disc(g, um.x, um.y, 8, "#241a24");
      disc(g, um.x, um.y, 7, um.color);
      for (let i = 0; i < 3; i++) px(g, um.x - 6 + i * 5, um.y - 1, 2, 2, "#fff8eb");
      disc(g, um.x, um.y, 1.5, "#e8c060");
    }
  }

  /* ---------- 单层离屏地形构建 ---------- */
  function buildBandTerrain(world, band, t) {
    const W = world.W;
    const scale = 2;
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * scale);
    cv.height = Math.round(BH * scale);
    const g = cv.getContext("2d");
    g.scale(scale, scale);
    g.imageSmoothingEnabled = false;

    const rnd = mulberry(band.seed);
    const pal = band.pal;
    const scene = band.scene;
    const light = !!world.light;
    const snow = !!world.snowCover || scene.id === "snow";
    band.emitters = [];
    band.canopies = [];

    // 1. 全地面铺装（100% 实景大地，彻底零天空）
    fillGroundTexture(g, 0, 0, W, BH, scene.groundKind || "cobble", pal, rnd, light, snow);

    // 2. 贯通主干道（南北 + 东西十字路口 + 斑马线）
    drawRoadV(g, band.aveX, 0, BH, AVE_W, pal, light, snow);
    drawRoadH(g, 0, W, MAIN_Y0, MAIN_Y1, pal, light, snow);
    // 十字路口四向斑马线
    drawCrosswalk(g, band.aveX - AVE_W / 2 + 1, MAIN_Y0 - 11, true, AVE_W - 2, light);
    drawCrosswalk(g, band.aveX - AVE_W / 2 + 1, MAIN_Y1 + 2, true, AVE_W - 2, light);
    drawCrosswalk(g, band.aveX - AVE_W / 2 - 12, MAIN_Y0 + 1, false, MAIN_Y1 - MAIN_Y0 - 2, light);
    drawCrosswalk(g, band.aveX + AVE_W / 2 + 3, MAIN_Y0 + 1, false, MAIN_Y1 - MAIN_Y0 - 2, light);
    // 接缝处跨层斑马线（自然把相邻两层路网缝在一起）
    if (band.idx > 0) drawCrosswalk(g, band.aveX - AVE_W / 2 + 1, 2, true, AVE_W - 2, light);
    drawCrosswalk(g, band.aveX - AVE_W / 2 + 1, BH - 11, true, AVE_W - 2, light);

    // 3. 连续河道与跨河拱桥
    drawRiver(g, band, pal, light, snow);

    // 4. 北排 / 南排特色建筑与室内剖面
    for (const z of band.zones) {
      if (z.building) {
        drawArchBuilding(g, z.building, scene.archetype || "shophouse", pal, rnd, light, snow, band.emitters);
      }
      if (z.interiorRect) {
        const ir = z.interiorRect;
        px(g, ir.x - 2, ir.y - 2, ir.w + 4, ir.h + 4, "#241a24");
        drawInteriorRoom(g, ir.x, ir.y, ir.w, ir.h, z.interiorKind, pal, rnd);
      }
    }

    // 5. 主题地标
    for (const lm of band.landmarks) {
      drawLandmark(g, lm, pal, light, snow, band.emitters, band.idx);
    }

    // 6. 街具 / 路灯 / 座椅 / 遮阳伞
    drawStreetProps(g, band, pal, rnd, light);

    // 7. 精致多层像素树林
    for (const tr of band.trees) {
      drawTree(g, tr.x, tr.y, tr.kind, pal, rnd, snow, band.canopies);
    }

    // 8. 有机接缝过渡（Band 0 北缘为自然树篱收口，中下层为地砖自然交错渐变）
    if (band.idx === 0) {
      for (let tx = 8; tx < W - 8; tx += 18) {
        if (Math.abs(tx - band.aveX) < AVE_W * 0.72) continue;
        if (band.hasRiver && Math.abs(tx - band.riverEntryX) < RIVER_W * 0.65) continue;
        drawTree(g, tx + (rnd() * 6 - 3), 12 + (rnd() * 5), scene.treeKind || "broadleaf", pal, rnd, snow, null);
      }
    } else {
      // 上下交界处交错地砖/草簇遮缝（严格避开主干道与河道，保持水路干净利落）
      const prev = world.bands[band.idx - 1];
      if (prev) {
        for (let sx = 0; sx < W; sx += 10) {
          if (Math.abs(sx - band.aveX) < AVE_W * 0.85) continue;
          if (band.hasRiver && Math.abs(sx - band.riverEntryX) < RIVER_W * 0.68) continue;
          const hgt = 4 + ((sx * 7 + band.idx * 3) % 7);
          px(g, sx, 0, 8, hgt, C.alpha(prev.pal.floor, 0.55));
        }
      }
    }

    band.terrain = cv;
  }

  /* ---------- 生成单个 Band 语义分区与碰撞网格 ---------- */
  function makeBand(world, idx, scene, light) {
    const W = world.W;
    const rnd = mulberry(world.seed + idx * 7919);
    const prev = idx > 0 ? world.bands[idx - 1] : null;
    const aveX = world.aveX;
    const hasRiver = scene.water || (prev && prev.hasRiver && rnd() < 0.65);
    const riverEntryX = prev ? prev.riverExitX : Math.round(W * 0.72);
    const riverCurve = Math.round((rnd() - 0.5) * 18);
    const riverExitX = Math.max(Math.round(aveX + AVE_W + 76), Math.min(W - 54, riverEntryX + Math.round((rnd() - 0.5) * 20)));

    const band = {
      idx, scene, pal: C.paletteFor(scene, light), seed: world.seed + idx * 7919,
      label: scene.name, aveX, hasRiver, prevNoRiver: !!(prev && !prev.hasRiver && hasRiver),
      riverEntryX, riverExitX, riverCurve,
      zones: [], landmarks: [], trees: [], seats: [], beds: [], onsens: [], umbrellas: [], flowers: [],
      waterZones: [], emitters: [], canopies: [], terrain: null, trackY: null
    };

    const margin = 12;
    const leftW = Math.max(88, aveX - AVE_W / 2 - 14 - margin);
    const rightStart = aveX + AVE_W / 2 + 14;
    const riverMaxL = hasRiver ? Math.min(riverEntryX, riverExitX) - RIVER_W / 2 - 12 : W - margin;
    const midW = Math.max(96, riverMaxL - rightStart);
    const farStart = hasRiver ? Math.max(riverEntryX, riverExitX) + RIVER_W / 2 + 12 : W;
    const farW = Math.max(0, W - margin - farStart);

    // 6 个语义地块（双排非对称错落，北排 + 南排）
    const interiors = scene.interior || ["cafe", "shop", "living", "ramen"];
    const b1W = Math.min(leftW - 6, 92 + Math.floor(rnd() * 14));
    const b1X = margin + 4;
    const b1Y = 22 + Math.floor(rnd() * 6);
    const b1H = 44;

    const b2W = Math.min(midW - 8, 98 + Math.floor(rnd() * 16));
    const b2X = rightStart + 4 + Math.floor(Math.max(0, (midW - b2W) * 0.35));
    const b2Y = 18 + Math.floor(rnd() * 8);
    const b2H = 46;

    // 区域 0: 北西主楼
    band.zones.push({
      id: idx * 10 + 0, band: idx, index: 0, kind: "room", name: scene.rooms[0] || "主馆",
      x: b1X, y: b1Y, w: b1W, h: 82, occupants: [],
      building: { x: b1X, y: b1Y, w: b1W, h: b1H, doorX: b1X + b1W / 2 - 8, tone: rnd() - 0.3, band: idx },
      interiorRect: { x: b1X + 4, y: b1Y + b1H + 4, w: b1W - 8, h: 24 },
      interiorKind: interiors[0] || "cafe"
    });
    // 区域 1: 北中旗舰馆
    band.zones.push({
      id: idx * 10 + 1, band: idx, index: 1, kind: "room", name: scene.rooms[1] || "商铺",
      x: b2X, y: b2Y, w: b2W, h: 84, occupants: [],
      building: { x: b2X, y: b2Y, w: b2W, h: b2H, doorX: b2X + b2W / 2 - 8, tone: rnd() - 0.4, band: idx },
      interiorRect: { x: b2X + 4, y: b2Y + b2H + 4, w: b2W - 8, h: 22 },
      interiorKind: interiors[1] || "shop"
    });
    // 区域 2: 南西口袋公园 / 露天茶座 / 滑冰池
    band.zones.push({
      id: idx * 10 + 2, band: idx, index: 2, kind: "yard", name: scene.rooms[2] || "街角广场",
      x: margin + 4, y: MAIN_Y1 + 10, w: leftW - 4, h: BH - MAIN_Y1 - 22, occupants: []
    });
    // 区域 3: 南中商业广场 / 咖啡外摆
    band.zones.push({
      id: idx * 10 + 3, band: idx, index: 3, kind: "yard", name: scene.rooms[3] || "中庭广场",
      x: rightStart + 4, y: MAIN_Y1 + 10, w: midW - 6, h: BH - MAIN_Y1 - 22, occupants: []
    });
    // 区域 4: 河东庭院（有河道且宽裕时）或街区北东小铺
    if (farW >= 54) {
      band.zones.push({
        id: idx * 10 + 4, band: idx, index: 4, kind: "yard", name: scene.rooms[4] || "东岸庭院",
        x: farStart, y: 26, w: farW - 2, h: MAIN_Y0 - 34, occupants: []
      });
      band.zones.push({
        id: idx * 10 + 5, band: idx, index: 5, kind: "yard", name: "河畔林荫",
        x: farStart, y: MAIN_Y1 + 12, w: farW - 2, h: BH - MAIN_Y1 - 24, occupants: []
      });
    } else if (midW > b2W + 26) {
      band.zones.push({
        id: idx * 10 + 4, band: idx, index: 4, kind: "yard", name: scene.rooms[4] || "东侧花园",
        x: b2X + b2W + 8, y: 28, w: Math.max(24, riverMaxL - (b2X + b2W + 8)), h: 68, occupants: []
      });
    }

    // 专属地标摆放（绝不重复）
    const id = scene.id;
    if (id === "onsen") {
      band.landmarks.push({ kind: "onsen_pool", x: rightStart + 22, y: MAIN_Y1 + 26, w: Math.min(72, midW - 36), h: 36 });
      band.onsens.push({ x: rightStart + 50, y: MAIN_Y1 + 42 });
      band.waterZones.push({ x: rightStart + 24, y: MAIN_Y1 + 28, w: Math.min(68, midW - 40), h: 32 });
    } else if (id === "snow") {
      band.landmarks.push({ kind: "ice_rink", x: rightStart + 18, y: MAIN_Y1 + 24, w: Math.min(78, midW - 30), h: 38 });
      band.landmarks.push({ kind: "snowman", x: margin + 28, y: MAIN_Y1 + 52 });
      band.landmarks.push({ kind: "snowman", x: margin + 62, y: MAIN_Y1 + 40 });
    } else if (id === "seaside" || id === "port") {
      if (farW >= 36) band.landmarks.push({ kind: "lighthouse", x: farStart + 20, y: MAIN_Y0 - 10 });
    } else if (id === "carnival") {
      band.landmarks.push({ kind: "carousel", x: rightStart + Math.floor(midW / 2), y: MAIN_Y1 + 54 });
    } else if (id === "metro") {
      band.landmarks.push({ kind: "metro_track", x: 0, y: MAIN_Y0 + 6, w: W });
      band.trackY = MAIN_Y0 + 18;
    } else {
      band.landmarks.push({ kind: "fountain", x: rightStart + Math.floor(midW / 2), y: MAIN_Y1 + 44 });
    }

    // 河道水生动物专用采样区
    if (hasRiver) {
      const rxTop = riverXAt(band, 44);
      const rxBot = riverXAt(band, MAIN_Y1 + 46);
      band.waterZones.push({ x: rxTop - RIVER_W / 2 + 8, y: 18, w: RIVER_W - 16, h: MAIN_Y0 - 28 });
      band.waterZones.push({ x: rxBot - RIVER_W / 2 + 8, y: MAIN_Y1 + 14, w: RIVER_W - 16, h: BH - MAIN_Y1 - 24 });
    }

    // 可坐座椅 + 遮阳伞外摆座
    const seatBaseY = MAIN_Y1 + 28;
    band.seats.push({ x: margin + 24, y: seatBaseY + 26, color: band.pal.accent });
    band.seats.push({ x: margin + 52, y: seatBaseY + 26, color: "#9c704a" });
    if (midW >= 100 && id !== "onsen" && id !== "snow" && id !== "carnival") {
      band.umbrellas.push({ x: rightStart + 22, y: MAIN_Y1 + 28, color: band.pal.accent });
      band.umbrellas.push({ x: rightStart + 22, y: MAIN_Y1 + 60, color: "#e8785c" });
      band.seats.push({ x: rightStart + 22, y: MAIN_Y1 + 36, color: "#b58454" });
      band.seats.push({ x: rightStart + 22, y: MAIN_Y1 + 68, color: "#b58454" });
    }

    // 街角与公园精致树木
    const tk = scene.treeKind || "broadleaf";
    band.trees.push({ x: margin + 12, y: MAIN_Y0 - 12, kind: tk });
    band.trees.push({ x: margin + 14, y: MAIN_Y1 + 72, kind: tk });
    if (farW >= 40) {
      band.trees.push({ x: farStart + 18, y: 46, kind: tk });
      band.trees.push({ x: farStart + 24, y: MAIN_Y1 + 62, kind: tk });
    }
    if (midW > 130) {
      band.trees.push({ x: rightStart + midW - 16, y: MAIN_Y0 - 12, kind: tk });
      band.trees.push({ x: rightStart + midW - 16, y: MAIN_Y1 + 72, kind: tk });
    }
    // 街角与公园丰盈小花丛
    const fc1 = scene.id === "sakura" ? "#f8a8c4" : scene.id === "snow" ? "#e8f4fa" : "#f7d060";
    const fc2 = scene.id === "ginkgo" ? "#f0a038" : "#f28aa0";
    band.flowers.push({ x: margin + 40, y: MAIN_Y1 + 20, c1: fc1, c2: fc2 });
    band.flowers.push({ x: margin + 68, y: MAIN_Y1 + 74, c1: fc2, c2: fc1 });
    band.flowers.push({ x: aveX - AVE_W / 2 - 14, y: 84, c1: fc1, c2: fc2 });
    band.flowers.push({ x: rightStart + 10, y: MAIN_Y0 - 14, c1: fc2, c2: fc1 });
    if (farW >= 40) {
      band.flowers.push({ x: farStart + 36, y: MAIN_Y0 - 18, c1: fc1, c2: fc2 });
      band.flowers.push({ x: farStart + 18, y: MAIN_Y1 + 32, c1: fc2, c2: fc1 });
    }

    band.grid = makeGrid(world, band);
    return band;
  }

  /* ---------- 严格四态碰撞网格 ---------- */
  function makeGrid(world, band) {
    const W = world.W;
    const cols = Math.ceil(W / CELL);
    const rows = Math.ceil(BH / CELL);
    const data = new Uint8Array(cols * rows);
    data.fill(G_LAND);

    function setRect(x, y, w, h, val) {
      const c0 = Math.max(0, Math.floor(x / CELL));
      const c1 = Math.min(cols - 1, Math.floor((x + w) / CELL));
      const r0 = Math.max(0, Math.floor(y / CELL));
      const r1 = Math.min(rows - 1, Math.floor((y + h) / CELL));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) data[r * cols + c] = val;
      }
    }

    // 1. 河道标为 WATER（陆地严禁踏入）
    if (band.hasRiver) {
      for (let r = 0; r < rows; r++) {
        const wy = r * CELL + CELL / 2;
        const cx = riverXAt(band, wy);
        setRect(cx - RIVER_W / 2 - 2, r * CELL, RIVER_W + 4, CELL, G_WATER);
      }
      // 中央主街跨河拱桥标为 BRIDGE（陆地安全通行）
      const bx = riverXAt(band, (MAIN_Y0 + MAIN_Y1) / 2);
      setRect(bx - RIVER_W / 2 - 6, MAIN_Y0 - 2, RIVER_W + 12, MAIN_Y1 - MAIN_Y0 + 4, G_BRIDGE);
    }

    // 2. 温泉池标为 WATER（陆地动物禁止踩进去）
    for (const lm of band.landmarks) {
      if (lm.kind === "onsen_pool") setRect(lm.x + 2, lm.y + 2, lm.w - 4, lm.h - 4, G_WATER);
      if (lm.kind === "fountain") setRect(lm.x - 14, lm.y - 8, 28, 16, G_WALL);
      if (lm.kind === "lighthouse") setRect(lm.x - 8, lm.y - 12, 16, 14, G_WALL);
      if (lm.kind === "carousel") setRect(lm.x - 17, lm.y - 12, 34, 16, G_WALL);
    }

    // 3. 建筑实体墙设为 WALL，门洞打通
    for (const z of band.zones) {
      if (z.building) {
        const b = z.building;
        setRect(b.x - 1, b.y, b.w + 2, b.h - 1, G_WALL);
        setRect(b.doorX, b.y + b.h - 4, 16, 8, G_LAND);
      }
    }

    // 4. Band 0 顶部林荫不可穿
    if (band.idx === 0) {
      for (let c = 0; c < cols; c++) {
        const wx = c * CELL + CELL / 2;
        if (Math.abs(wx - band.aveX) < AVE_W / 2 + 2) continue;
        if (band.hasRiver && Math.abs(wx - band.riverEntryX) < RIVER_W / 2) continue;
        data[0 * cols + c] = G_WALL;
        data[1 * cols + c] = G_WALL;
      }
    }

    // 5. 树干底部微阻挡
    for (const tr of band.trees) {
      setRect(tr.x - 3, tr.y - 2, 6, 4, G_WALL);
    }

    return { cols, rows, data };
  }

  function tileAt(world, bandIdx, x, y) {
    const band = world.bands[bandIdx];
    if (!band || !band.grid) return G_WALL;
    const c = Math.max(0, Math.min(band.grid.cols - 1, Math.floor(x / CELL)));
    const r = Math.max(0, Math.min(band.grid.rows - 1, Math.floor(y / CELL)));
    return band.grid.data[r * band.grid.cols + c];
  }
  function isWalkable(world, bandIdx, x, y) {
    const t = tileAt(world, bandIdx, x, y);
    return t === G_LAND || t === G_BRIDGE;
  }
  function isWater(world, bandIdx, x, y) {
    return tileAt(world, bandIdx, x, y) === G_WATER;
  }

  /* ---------- 单层小根堆 A* ---------- */
  function astarBand(band, x0, y0, x1, y1) {
    const grid = band.grid;
    const cols = grid.cols, rows = grid.rows;
    const sc = Math.max(0, Math.min(cols - 1, Math.floor(x0 / CELL)));
    const sr = Math.max(0, Math.min(rows - 1, Math.floor(y0 / CELL)));
    const tc = Math.max(0, Math.min(cols - 1, Math.floor(x1 / CELL)));
    const tr = Math.max(0, Math.min(rows - 1, Math.floor(y1 / CELL)));
    if (sc === tc && sr === tr) return [{ band: band.idx, x: x1, y: y1 }];

    const ok = (c, r) => {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
      const v = grid.data[r * cols + c];
      return v === G_LAND || v === G_BRIDGE;
    };

    const gScore = new Float32Array(cols * rows);
    gScore.fill(1e9);
    const parent = new Int32Array(cols * rows);
    parent.fill(-1);
    const closed = new Uint8Array(cols * rows);
    const heap = new MinHeap();
    const sIdx = sr * cols + sc;
    gScore[sIdx] = 0;
    heap.push({ idx: sIdx, f: Math.hypot(tc - sc, tr - sr) });

    const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
    let best = sIdx, bestD = Math.hypot(tc - sc, tr - sr), iter = 0;
    while (heap.size() && iter++ < 600) {
      const cur = heap.pop();
      const ci = cur.idx;
      if (closed[ci]) continue;
      closed[ci] = 1;
      const cc = ci % cols, cr = (ci / cols) | 0;
      const hd = Math.hypot(tc - cc, tr - cr);
      if (hd < bestD) { bestD = hd; best = ci; }
      if (cc === tc && cr === tr) { best = ci; break; }
      for (const d of dirs) {
        const nc = cc + d[0], nr = cr + d[1];
        if (!ok(nc, nr) && !(nc === tc && nr === tr)) continue;
        const ni = nr * cols + nc;
        if (closed[ni]) continue;
        const ng = gScore[ci] + d[2];
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          parent[ni] = ci;
          heap.push({ idx: ni, f: ng + Math.hypot(tc - nc, tr - nr) });
        }
      }
    }
    const pts = [];
    let cur = best;
    while (cur !== -1 && cur !== sIdx) {
      const cc = cur % cols, cr = (cur / cols) | 0;
      pts.push({ band: band.idx, x: cc * CELL + CELL / 2, y: cr * CELL + CELL / 2 });
      cur = parent[cur];
    }
    pts.reverse();
    if (!pts.length) pts.push({ band: band.idx, x: x1, y: y1 });
    return pts;
  }

  /* ---------- 真实跨层无缝步行寻路（杜绝瞬移！） ---------- */
  function findPath(world, b0, x0, y0, b1, x1, y1) {
    if (b0 === b1) {
      const band = world.bands[b0];
      return band ? astarBand(band, x0, y0, x1, y1) : [];
    }
    const step = b1 > b0 ? 1 : -1;
    const out = [];
    let cb = b0, cx = x0, cy = y0;
    while (cb !== b1) {
      const band = world.bands[cb];
      if (!band) break;
      const exitX = band.aveX + (Math.random() < 0.5 ? -5 : 5);
      const exitY = step > 0 ? BH - 4 : 4;
      const seg = astarBand(band, cx, cy, exitX, exitY);
      out.push(...seg);
      // 跨过边界像素（仅差 8px，平滑走过不瞬移）
      cb += step;
      cx = world.bands[cb] ? world.bands[cb].aveX : exitX;
      cy = step > 0 ? 4 : BH - 4;
      out.push({ band: cb, x: cx, y: cy, stepCross: true });
    }
    const last = world.bands[b1];
    if (last) out.push(...astarBand(last, cx, cy, x1, y1));
    return out;
  }

  /* ---------- 世界管理接口 ---------- */
  function makeWorld(opts) {
    const W = Math.max(320, (opts && opts.W) || 580);
    const seed = (opts && opts.seed) || Math.floor(Math.random() * 999999);
    const world = {
      W, seed, light: !!(opts && opts.light),
      aveX: Math.round(W * 0.31),
      snowCover: false, wet: false,
      bands: [], sceneList: (opts && opts.sceneList) || []
    };
    const count = Math.max(1, (opts && opts.bands) || 1);
    for (let i = 0; i < count; i++) {
      const sc = world.sceneList[i] || C.SCENES[(i * 4 + 1) % C.SCENES.length];
      world.bands.push(makeBand(world, i, sc, world.light));
    }
    world.height = world.bands.length * BH;
    return world;
  }

  function addBand(world, t) {
    if (world.bands.length >= 6) return null;
    const idx = world.bands.length;
    const usedIds = world.bands.map((b) => b.scene.id);
    const pool = C.SCENES.filter((s) => usedIds.indexOf(s.id) < 0);
    const sc = pool.length ? pool[Math.floor(Math.random() * pool.length)] : C.SCENES[idx % C.SCENES.length];
    const band = makeBand(world, idx, sc, world.light);
    world.bands.push(band);
    world.height = world.bands.length * BH;
    buildBandTerrain(world, band, t || 0);
    return band;
  }

  function rebuildTerrain(world, t) {
    for (const band of world.bands) {
      band.pal = C.paletteFor(band.scene, world.light);
      buildBandTerrain(world, band, t || 0);
    }
  }

  function zoneAtPoint(world, bandIdx, x, y) {
    const band = world.bands[bandIdx];
    if (!band) return null;
    for (const z of band.zones) {
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return band.zones[2] || band.zones[0] || null;
  }

  function pickZone(world, bandIdx, prefIdx, rand) {
    const band = world.bands[bandIdx];
    if (!band) return null;
    const r = rand || Math.random;
    // 硬控子区 ≤ 4 人
    const avail = band.zones.filter((z) => (z.occupants.length + (z.incoming || 0)) < 4);
    if (avail.length) {
      if (prefIdx != null && avail[prefIdx % avail.length] && r() < 0.5) return avail[prefIdx % avail.length];
      return avail[(r() * avail.length) | 0];
    }
    // 本层已满时自动尝试跨层串门
    for (const ob of world.bands) {
      if (ob.idx === bandIdx) continue;
      const oav = ob.zones.filter((z) => (z.occupants.length + (z.incoming || 0)) < 4);
      if (oav.length) return oav[(r() * oav.length) | 0];
    }
    return band.zones[0] || null;
  }

  function zonePoint(world, z, rand) {
    const r = rand || Math.random;
    if (!z) return { x: 100, y: 124 };
    const band = world.bands[z.band];
    // 室内优先采样在室内地板/门口
    if (z.interiorRect) {
      const ir = z.interiorRect;
      for (let i = 0; i < 8; i++) {
        const px2 = ir.x + 8 + r() * Math.max(4, ir.w - 16);
        const py2 = ir.y + 8 + r() * Math.max(4, ir.h - 10);
        if (isWalkable(world, z.band, px2, py2)) return { x: px2, y: py2 };
      }
      return { x: ir.x + ir.w / 2, y: ir.y + ir.h + 10 };
    }
    // 户外安全可行走采样（绝不落水、绝不贴边）
    for (let i = 0; i < 20; i++) {
      const px2 = Math.max(14, Math.min(world.W - 14, z.x + 8 + r() * Math.max(6, z.w - 16)));
      const py2 = Math.max(20, Math.min(BH - 14, z.y + 8 + r() * Math.max(6, z.h - 16)));
      if (isWalkable(world, z.band, px2, py2)) return { x: px2, y: py2 };
    }
    // 兜底到主干道安全点
    return { x: band ? band.aveX : world.W * 0.31, y: (MAIN_Y0 + MAIN_Y1) / 2 };
  }

  window.DW_MAP = {
    BH, CELL, AVE_W, MAIN_Y0, MAIN_Y1, RIVER_W,
    G_WALL, G_LAND, G_BRIDGE, G_WATER,
    makeWorld, addBand, makeBand, makeGrid, buildBandTerrain, rebuildTerrain,
    tileAt, isWalkable, isWater, riverXAt,
    findPath, zoneAtPoint, pickZone, zonePoint, mulberry
  };
})();
