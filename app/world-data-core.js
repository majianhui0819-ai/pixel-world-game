/* 巴西工作台 · 纵向延展像素微缩大世界 · 核心数据（纯 LF · 零依赖）
   16 套世界区块模板 / 16 种天气天象 / 四季节日 / 4 年龄 × 4 人种 × 5 体型 × 28 职业词库。
   只放静态数据与纯函数，不碰 DOM、不碰 workbench.db。 */
(function () {
  "use strict";
  if (window.DW_CORE) return;

  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

  function hex2rgb(hex) {
    let h = String(hex || "#000").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r, g, b) {
    const c = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
    return "#" + c(r) + c(g) + c(b);
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function shade(hex, amt) {
    const c = hex2rgb(hex);
    const lum = (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255;
    return lum < 0.5 ? mix(hex, "#ffffff", amt) : mix(hex, "#000000", amt);
  }
  function alpha(hex, a) {
    const c = hex2rgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }

  /* ---------------- 16 套世界区块模板 ---------------- */
  const SCENES = [
    {
      id: "hood", name: "烟火邻里街区", icon: "🏘️", walk: "cobble", groundKind: "cobble", archetype: "shophouse", treeKind: "broadleaf", water: false,
      interior: ["living", "cafe", "mart", "ramen"],
      rooms: ["公寓客厅", "卧室", "中庭咖啡", "24h 便利店", "烧烤角"],
      buildings: ["apartment", "shop", "cafe", "mart", "bbq"],
      props: ["planter", "bench", "lamp", "bike", "sign", "trash"],
      pal: { sky: ["#1c2333", "#2b3348"], far: "#2a2f4a", wall: "#d4c3b0", wall2: "#bfa994", roof: "#4c4352", trim: "#e6cfa4", floor: "#726868", floor2: "#655c5e", path: "#8f847c", path2: "#7d736c", accent: "#e8924f", accent2: "#f7cf8f", water: "#35617c", plant: "#52825a" }
    },
    {
      id: "sakura", name: "樱花学园社区", icon: "🏫", walk: "stone", groundKind: "stone", archetype: "modern", treeKind: "sakura", water: false,
      interior: ["classroom", "library", "shop", "cafe"],
      rooms: ["教室", "图书角", "小卖部", "樱花棋桌", "迷你球场"],
      buildings: ["school", "library", "vend", "bench", "court"],
      props: ["sakura", "bench", "lamp", "sign", "trash", "planter"],
      pal: { sky: ["#362d42", "#63516c"], far: "#5d5268", wall: "#e8dcd8", wall2: "#d8c4be", roof: "#7a5360", trim: "#f2cfd8", floor: "#9d9289", floor2: "#8e847b", path: "#b9aca2", path2: "#a69a90", accent: "#ea8fb1", accent2: "#fbd7e4", water: "#4a7f90", plant: "#669866" }
    },
    {
      id: "campus", name: "创意园区广场", icon: "🏢", walk: "stone", groundKind: "stone", archetype: "modern", treeKind: "broadleaf", water: true,
      interior: ["office", "cafe", "library", "studio"],
      rooms: ["玻璃工位", "蒸汽咖啡角", "绿植露台", "喷泉步道", "路演角"],
      buildings: ["office", "cafe", "terrace", "fountain", "stage"],
      props: ["planter", "bench", "lamp", "sign", "bike", "trash"],
      pal: { sky: ["#1f2a3b", "#394d66"], far: "#34455c", wall: "#bcc8d4", wall2: "#9eb0c2", roof: "#43586e", trim: "#dce4ed", floor: "#727e8c", floor2: "#64707d", path: "#96a2b0", path2: "#84909e", accent: "#5dc4b6", accent2: "#b4ede5", water: "#3b7691", plant: "#518a62" }
    },
    {
      id: "seaside", name: "海滨度假小镇", icon: "🏖️", walk: "sand", groundKind: "sand", archetype: "coastal", treeKind: "palm", water: true,
      interior: ["cafe", "surf", "shop", "living"],
      rooms: ["海景咖啡屋", "冲浪小屋", "灯塔", "木栈道沙滩", "浪花钓鱼点"],
      buildings: ["cafe", "surf", "lighthouse", "boardwalk", "pier"],
      props: ["palm", "umbrella", "bench", "lamp", "boat", "trash"],
      pal: { sky: ["#2b3a4e", "#7a6a63"], far: "#4c5c6b", wall: "#ece0ca", wall2: "#d8c8ad", roof: "#44789c", trim: "#fff4de", floor: "#d2bc93", floor2: "#c2ab82", path: "#e1cd9f", path2: "#ceb88c", accent: "#3ba8c4", accent2: "#a8e6f2", water: "#2c7996", plant: "#5b9460" }
    },
    {
      id: "onsen", name: "森林温泉旅馆", icon: "♨️", walk: "wood", groundKind: "grass", archetype: "pavilion", treeKind: "pine", water: true,
      interior: ["teahouse", "onsen_hall", "lounge", "ramen"],
      rooms: ["原木茶室", "露天温泉池", "竹篱庭院", "营地篝火", "锦鲤池"],
      buildings: ["teahouse", "onsen", "bamboo", "campfire", "koi"],
      props: ["bamboo", "lantern", "bench", "tree", "stone", "trash"],
      pal: { sky: ["#182622", "#2e4439"], far: "#2c3f35", wall: "#ab8d6c", wall2: "#8f7354", roof: "#3f4c46", trim: "#dec194", floor: "#527a4d", floor2: "#476c43", path: "#8a725a", path2: "#78624d", accent: "#e8924f", accent2: "#ffd699", water: "#438a85", plant: "#487c4b" }
    },
    {
      id: "watertown", name: "古风灯笼水乡", icon: "🏮", walk: "stone", groundKind: "cobble", archetype: "pavilion", treeKind: "willow", water: true,
      interior: ["teahouse", "shop", "living", "ramen"],
      rooms: ["牌楼", "茶楼", "糖画摊", "石桥河道", "许愿古树"],
      buildings: ["archway", "teahouse", "sugar", "bridge", "tree"],
      props: ["lantern", "boat", "bench", "tree", "sign", "stone"],
      pal: { sky: ["#1a2232", "#3e3342"], far: "#3a3040", wall: "#dfd3c0", wall2: "#c8b9a3", roof: "#3c4352", trim: "#d95745", floor: "#78726a", floor2: "#6a645d", path: "#968c7e", path2: "#847b6f", accent: "#df513e", accent2: "#ffb28a", water: "#36677d", plant: "#508056" }
    },
    {
      id: "metro", name: "地下商业街·地铁站", icon: "🚇", walk: "stone", groundKind: "asphalt", archetype: "transit", treeKind: "broadleaf", water: false,
      interior: ["ramen", "mart", "cafe", "arcade"],
      rooms: ["闸机口", "站台", "站食拉面", "书报亭", "换乘通道"],
      buildings: ["gate", "platform", "ramen", "kiosk", "stairs"],
      props: ["lamp", "sign", "bench", "trash", "planter", "vending"],
      pal: { sky: ["#161d2c", "#242e42"], far: "#232b3d", wall: "#8f9cae", wall2: "#758296", roof: "#354054", trim: "#d8b44a", floor: "#586272", floor2: "#4d5666", path: "#768192", path2: "#667080", accent: "#4cc2de", accent2: "#a8ecf8", water: "#345974", plant: "#4d7d59" }
    },
    {
      id: "snow", name: "雪国圣诞木屋村", icon: "❄️", walk: "snow", groundKind: "snow", archetype: "chalet", treeKind: "pine", water: true,
      interior: ["cabin_hearth", "wine_bar", "cafe", "shop"],
      rooms: ["暖炉木屋", "天然溜冰池", "热红酒摊", "雪人广场", "柴房"],
      buildings: ["cabin", "rink", "wine", "snowman", "shed"],
      props: ["tree", "lantern", "bench", "snowman", "sled", "trash"],
      pal: { sky: ["#1f2a42", "#4a5670"], far: "#4a5670", wall: "#9c7858", wall2: "#826247", roof: "#6d3b38", trim: "#f2ece1", floor: "#c5d1df", floor2: "#b6c4d4", path: "#dce5ee", path2: "#cbd6e2", accent: "#e8924f", accent2: "#ffdfa8", water: "#73b2d9", plant: "#4a7865" }
    },
    {
      id: "carnival", name: "复古嘉年华游园会", icon: "🎪", walk: "cobble", groundKind: "cobble", archetype: "transit", treeKind: "broadleaf", water: false,
      interior: ["arcade", "cafe", "shop", "dessert"],
      rooms: ["旋转木马", "套圈摊", "棉花糖车", "占卜帐篷", "灯台"],
      buildings: ["carousel", "ringtoss", "candy", "fortune", "lights"],
      props: ["lantern", "bench", "sign", "balloon", "trash", "planter"],
      pal: { sky: ["#241c38", "#4d3156"], far: "#3f2c4f", wall: "#c9746f", wall2: "#b0615d", roof: "#783a4c", trim: "#ffe0a3", floor: "#78696c", floor2: "#6a5c5f", path: "#967e7c", path2: "#846d6c", accent: "#f2bc46", accent2: "#ffe8a0", water: "#3f6a7d", plant: "#5a8658" }
    },
    {
      id: "clinic", name: "社区医院与疗养花园", icon: "🏥", walk: "tile", groundKind: "stone", archetype: "modern", treeKind: "broadleaf", water: true,
      interior: ["lobby", "pharmacy", "cafe", "office"],
      rooms: ["挂号厅", "药房", "康复锦鲤花园", "急救道", "候诊廊"],
      buildings: ["clinic", "pharmacy", "garden", "ambulance", "ward"],
      props: ["bench", "planter", "lamp", "sign", "trash", "stone"],
      pal: { sky: ["#1f2c3a", "#3f556b"], far: "#43586b", wall: "#dde8e4", wall2: "#c2d2cc", roof: "#557276", trim: "#f2faf6", floor: "#869e94", floor2: "#789086", path: "#b6c7c1", path2: "#a4b6b0", accent: "#50be9f", accent2: "#b8f0df", water: "#438796", plant: "#5d9666" }
    },
    {
      id: "rooftop", name: "屋顶花园与观星台", icon: "🚀", walk: "stone", groundKind: "stone", archetype: "modern", treeKind: "broadleaf", water: false,
      interior: ["studio", "cafe", "library", "living"],
      rooms: ["天文穹顶", "玻璃花房", "天台烧烤", "小停机坪", "风铃廊"],
      buildings: ["observatory", "greenhouse", "bbq", "helipad", "pergola"],
      props: ["planter", "bench", "lamp", "telescope", "balloon", "trash"],
      pal: { sky: ["#141e38", "#2d4066"], far: "#33456a", wall: "#8c9db5", wall2: "#73869f", roof: "#3c4f6b", trim: "#d4e2f2", floor: "#647284", floor2: "#576476", path: "#8492a6", path2: "#738094", accent: "#8c7af0", accent2: "#d2c8ff", water: "#3d78a6", plant: "#508a6d" }
    },
    {
      id: "deptstore", name: "复古百货与猫咖", icon: "🛍️", walk: "tile", groundKind: "cobble", archetype: "shophouse", treeKind: "broadleaf", water: false,
      interior: ["catcafe", "vinyl", "arcade", "dessert"],
      rooms: ["猫咖玻璃房", "黑胶唱片角", "街机区", "甜品坊", "橱窗"],
      buildings: ["catcafe", "vinyl", "arcade", "dessert", "window"],
      props: ["bench", "lamp", "sign", "planter", "trash", "vending"],
      pal: { sky: ["#211c2a", "#403142"], far: "#3a2e3c", wall: "#c79aa0", wall2: "#ab7f86", roof: "#5c3e4b", trim: "#f5dec0", floor: "#78696c", floor2: "#695b5f", path: "#968285", path2: "#857275", accent: "#ec9f52", accent2: "#ffdfa8", water: "#3f6a7d", plant: "#5f8c60" }
    },
    {
      id: "ginkgo", name: "秋日银杏书院", icon: "🍂", walk: "path", groundKind: "grass", archetype: "pavilion", treeKind: "ginkgo", water: true,
      interior: ["library", "teahouse", "cafe", "living"],
      rooms: ["银杏庭院", "旧书屋", "露天茶席", "落叶堆", "碑廊"],
      buildings: ["courtyard", "bookstore", "teatable", "leafpile", "stele"],
      props: ["ginkgo", "bench", "lantern", "stone", "sign", "trash"],
      pal: { sky: ["#2c261a", "#5c4a2c"], far: "#5a4a30", wall: "#d4b48a", wall2: "#bd9c72", roof: "#5e4630", trim: "#f5dfa6", floor: "#7d804c", floor2: "#6f7342", path: "#b9a176", path2: "#a69068", accent: "#e4b042", accent2: "#ffe082", water: "#437475", plant: "#7d8a3f" }
    },
    {
      id: "port", name: "港口集装箱码头", icon: "🚢", walk: "stone", groundKind: "asphalt", archetype: "coastal", treeKind: "palm", water: true,
      interior: ["ramen", "shop", "mart", "office"],
      rooms: ["彩绘货柜", "吊机平台", "海鲜大排档", "渔船栈桥", "仓库"],
      buildings: ["container", "crane", "seafood", "pier", "warehouse"],
      props: ["crate", "bench", "lamp", "boat", "sign", "trash"],
      pal: { sky: ["#1a2634", "#364d63"], far: "#3c5266", wall: "#96a6b4", wall2: "#7d8d9b", roof: "#435361", trim: "#d6e4ec", floor: "#626e78", floor2: "#55606a", path: "#84909a", path2: "#737e88", accent: "#e47246", accent2: "#ffc08a", water: "#2a6988", plant: "#508062" }
    },
    {
      id: "festival", name: "星空草坪音乐节", icon: "🎵", walk: "grass", groundKind: "grass", archetype: "transit", treeKind: "broadleaf", water: false,
      interior: ["cafe", "shop", "dessert", "studio"],
      rooms: ["主舞台", "帐篷营地", "餐车", "气球拱门", "音响台"],
      buildings: ["stage", "tent", "foodtruck", "arch", "speaker"],
      props: ["balloon", "bench", "lamp", "sign", "trash", "planter"],
      pal: { sky: ["#141e32", "#2d3f66"], far: "#2f3f63", wall: "#7c8eb0", wall2: "#657799", roof: "#3a4a6e", trim: "#e0e8ff", floor: "#4c7a52", floor2: "#426d48", path: "#788592", path2: "#687582", accent: "#f5924c", accent2: "#ffd99a", water: "#3b6e94", plant: "#4a8a56" }
    },
    {
      id: "market", name: "凌晨早市与跳蚤市场", icon: "🏪", walk: "cobble", groundKind: "cobble", archetype: "shophouse", treeKind: "broadleaf", water: false,
      interior: ["ramen", "mart", "shop", "cafe"],
      rooms: ["花摊", "水果摊", "修鞋摊", "早餐包子铺", "旧货摊"],
      buildings: ["flower", "fruit", "cobbler", "breakfast", "flea"],
      props: ["crate", "bench", "lamp", "sign", "planter", "trash"],
      pal: { sky: ["#1f1e26", "#3d3744"], far: "#3a3540", wall: "#cfba9e", wall2: "#b8a082", roof: "#5c4a3e", trim: "#f0d8ad", floor: "#786e66", floor2: "#6a615a", path: "#968a7d", path2: "#84786c", accent: "#e49244", accent2: "#ffd08a", water: "#3e687c", plant: "#608952" }
    }
  ];
  const SCENE_MAP = {};
  SCENES.forEach((s) => { SCENE_MAP[s.id] = s; });

  /* 浅色主题：温润水粉 / 保留原场景鲜明色相，避免过度洗白趋同 */
  function paletteFor(scene, light) {
    const p = scene.pal;
    if (!light) return p;
    const W = "#f9f3e8";
    const m = (c, t) => mix(c, W, t);
    return {
      sky: [mix(p.sky[0], "#dceaf4", 0.55), mix(p.sky[1], "#fbf2e3", 0.65)],
      far: m(p.far, 0.28), wall: m(p.wall, 0.22), wall2: m(p.wall2, 0.20),
      roof: m(p.roof, 0.16), trim: m(p.trim, 0.18), floor: m(p.floor, 0.28),
      floor2: m(p.floor2, 0.26), path: m(p.path, 0.25), path2: m(p.path2, 0.24),
      accent: m(p.accent, 0.08), accent2: m(p.accent2, 0.12),
      water: m(p.water, 0.20), plant: m(p.plant, 0.22)
    };
  }

  /* ---------------- 16 种天气 / 天象 ---------------- */
  const WEATHERS = [
    { id: "sunny", name: "晴", icon: "☀️", weight: 9, tint: "#ffd98a", tintA: 0.05, lamp: 0.15, wind: 0.25, particle: "none", count: 0, cloud: 0.2, snowCover: 0 },
    { id: "cloudy", name: "多云", icon: "☁️", weight: 8, tint: "#9fb0c8", tintA: 0.10, lamp: 0.35, wind: 0.45, particle: "none", count: 0, cloud: 0.75, snowCover: 0 },
    { id: "sunset", name: "晚霞", icon: "🌇", weight: 6, tint: "#ff9d6b", tintA: 0.20, lamp: 0.7, wind: 0.3, particle: "none", count: 0, cloud: 0.35, snowCover: 0 },
    { id: "starry", name: "星空", icon: "🌙", weight: 7, tint: "#4a63a8", tintA: 0.20, lamp: 1.0, wind: 0.2, particle: "firefly", count: 8, cloud: 0.05, snowCover: 0 },
    { id: "drizzle", name: "细雨", icon: "🌧️", weight: 6, tint: "#6b7f96", tintA: 0.18, lamp: 0.75, wind: 0.5, particle: "rain", count: 150, cloud: 0.9, snowCover: 0, wet: true },
    { id: "storm", name: "雷暴", icon: "⛈️", weight: 3, tint: "#3d4a63", tintA: 0.28, lamp: 0.95, wind: 1.2, particle: "rain", count: 240, cloud: 1, snowCover: 0, wet: true, lightning: true },
    { id: "sunshower", name: "太阳雨", icon: "🌦️", weight: 3, tint: "#ffd98a", tintA: 0.10, lamp: 0.4, wind: 0.55, particle: "rain", count: 80, cloud: 0.55, snowCover: 0, wet: true, rainbow: true },
    { id: "snow", name: "飘雪", icon: "❄️", weight: 5, tint: "#cfe2f5", tintA: 0.14, lamp: 0.8, wind: 0.45, particle: "snow", count: 130, cloud: 0.8, snowCover: 1 },
    { id: "sakura", name: "樱吹雪", icon: "🌸", weight: 4, tint: "#ffc3d6", tintA: 0.12, lamp: 0.3, wind: 0.8, particle: "petal", count: 80, cloud: 0.3, snowCover: 0 },
    { id: "leaf", name: "秋叶雨", icon: "🍂", weight: 4, tint: "#e8b060", tintA: 0.10, lamp: 0.3, wind: 0.7, particle: "leaf", count: 60, cloud: 0.35, snowCover: 0 },
    { id: "dandelion", name: "蒲公英", icon: "🌾", weight: 3, tint: "#d8e8b0", tintA: 0.08, lamp: 0.2, wind: 0.9, particle: "dandelion", count: 40, cloud: 0.25, snowCover: 0 },
    { id: "fog", name: "晨雾", icon: "🌫️", weight: 3, tint: "#b8c4cf", tintA: 0.22, lamp: 0.45, wind: 0.15, particle: "none", count: 0, cloud: 0.5, snowCover: 0, fog: true },
    { id: "rainbow", name: "彩虹", icon: "🌈", weight: 2, tint: "#ffe0a8", tintA: 0.08, lamp: 0.25, wind: 0.35, particle: "none", count: 0, cloud: 0.3, snowCover: 0, rainbow: true },
    { id: "meteor", name: "流星雨", icon: "🌠", weight: 1, tint: "#3f4f8a", tintA: 0.22, lamp: 0.9, wind: 0.2, particle: "meteor", count: 14, cloud: 0.02, snowCover: 0, rare: true },
    { id: "aurora", name: "极光之夜", icon: "🌌", weight: 1, tint: "#4fd6a8", tintA: 0.16, lamp: 0.85, wind: 0.25, particle: "star", count: 20, cloud: 0.02, snowCover: 0, rare: true, aurora: true },
    { id: "eclipse", name: "日食奇观", icon: "🌑", weight: 1, tint: "#1b1b2e", tintA: 0.42, lamp: 1.0, wind: 0.3, particle: "none", count: 0, cloud: 0.05, snowCover: 0, rare: true, eclipse: true }
  ];
  const WEATHER_MAP = {};
  WEATHERS.forEach((w) => { WEATHER_MAP[w.id] = w; });

  /* 现实时间同步：把本地时钟换算成天光档 */
  function dayPhase(date) {
    const h = (date || new Date()).getHours() + (date || new Date()).getMinutes() / 60;
    if (h < 5) return "night";
    if (h < 8) return "dawn";
    if (h < 17) return "day";
    if (h < 19.5) return "dusk";
    return "night";
  }
  const PHASE_TINT = {
    dawn: { color: "#ffb48a", a: 0.12 },
    day: { color: "#ffffff", a: 0.0 },
    dusk: { color: "#ff9d6b", a: 0.14 },
    night: { color: "#3a4f86", a: 0.18 }
  };

  /* 四季与节日 */
  const SEASONS = [
    { id: "spring", name: "春", icon: "🌱", months: [3, 4, 5], leaf: "#8fd18a" },
    { id: "summer", name: "夏", icon: "🌞", months: [6, 7, 8], leaf: "#4f9a5a" },
    { id: "autumn", name: "秋", icon: "🍁", months: [9, 10, 11], leaf: "#d8a04c" },
    { id: "winter", name: "冬", icon: "❄️", months: [12, 1, 2], leaf: "#8fa8b0" }
  ];
  function seasonOf(date) {
    const m = (date || new Date()).getMonth() + 1;
    return SEASONS.find((s) => s.months.indexOf(m) >= 0) || SEASONS[0];
  }
  const FESTIVALS = [
    { id: "newyear", name: "跨年烟花", month: 1, day: 1, icon: "🎆", effect: "fireworks" },
    { id: "lantern", name: "元宵天灯", month: 2, day: 24, icon: "🏮", effect: "lantern" },
    { id: "springfest", name: "春节灯笼舞狮", month: 2, day: 10, icon: "🧨", effect: "lion" },
    { id: "easter", name: "复活节彩蛋", month: 4, day: 20, icon: "🥚", effect: "eggs" },
    { id: "labour", name: "劳动节小市集", month: 5, day: 1, icon: "🎪", effect: "market" },
    { id: "dragonboat", name: "端午龙舟", month: 6, day: 10, icon: "🐉", effect: "boat" },
    { id: "midautumn", name: "中秋圆月", month: 9, day: 17, icon: "🥮", effect: "moon" },
    { id: "halloween", name: "万圣南瓜", month: 10, day: 31, icon: "🎃", effect: "pumpkin" },
    { id: "christmas", name: "圣诞雪橇", month: 12, day: 25, icon: "🎄", effect: "santa" }
  ];
  function festivalOf(date) {
    const d = date || new Date();
    return FESTIVALS.find((f) => f.month === d.getMonth() + 1 && f.day === d.getDate()) || null;
  }

  /* ---------------- 人口词库 ---------------- */
  const AGES = [
    { id: "child", name: "幼童", icon: "🧒", scale: 0.7, head: 1.34, leg: 0.7, torso: 0.82, speed: 1.12, canWork: false, voice: 1.4 },
    { id: "youth", name: "青年", icon: "🧑", scale: 0.95, head: 1.02, leg: 1.05, torso: 1.0, speed: 1.0, canWork: true, voice: 1.0 },
    { id: "middle", name: "中年", icon: "🧔", scale: 1.02, head: 1.0, leg: 1.0, torso: 1.06, speed: 0.94, canWork: true, voice: 0.9 },
    { id: "elder", name: "长者", icon: "👴", scale: 0.93, head: 1.03, leg: 0.92, torso: 1.0, speed: 0.62, canWork: false, voice: 0.8, stoop: 1 }
  ];
  const AGE_MAP = {};
  AGES.forEach((a) => { AGE_MAP[a.id] = a; });

  const ETHNICITIES = [
    { id: "east", name: "东亚", skin: ["#f2cba3", "#e6b98c", "#d9a879"], hair: ["#241d1a", "#332721", "#1b1614"], eye: "#2c2320" },
    { id: "west", name: "欧美", skin: ["#f6d9c4", "#eec6ad", "#e2b096"], hair: ["#c9924f", "#8a5a34", "#b5543c"], eye: "#3a5a7a" },
    { id: "latin", name: "拉美", skin: ["#e0b287", "#cf9c6f", "#b98258"], hair: ["#2e2018", "#4a3020", "#6b4326"], eye: "#3a2a1e" },
    { id: "africa", name: "非洲", skin: ["#8a5a3c", "#74472e", "#5c3522"], hair: ["#1a1210", "#241813", "#2e1d15"], eye: "#241814" }
  ];
  const ETH_MAP = {};
  ETHNICITIES.forEach((e) => { ETH_MAP[e.id] = e; });

  const HAIRS_M = ["short", "slick", "buzz", "messy", "long", "pony", "manbun", "curly", "dread", "afro", "bald", "bob"];
  const HAIRS_F = ["long", "pony", "twin", "bun", "bob", "wave", "dread", "afro", "braid", "short", "perm", "halfup"];
  const HAIR_NAMES = {
    short: "短发", slick: "背头", buzz: "寸头", messy: "炸毛", long: "长直发", pony: "高马尾",
    twin: "双马尾", bun: "丸子头", bob: "波波头", dread: "脏辫", curly: "卷发", afro: "爆炸头",
    braid: "麻花辫", perm: "羊毛卷", halfup: "半扎发", manbun: "男髻", wave: "大波浪", bald: "光头"
  };
  const HAIR_COLORS = ["#241d1a", "#3a2a20", "#5a3a24", "#8a5a34", "#c08a4a", "#d8b06a", "#a84a3a", "#6a6a72", "#d8d4cc"];

  const BUILDS = [
    { id: "standard", name: "标准", w: 1, h: 1, speed: 1, kb: 1, heavy: 1, reach: 1 },
    { id: "burly", name: "壮汉", w: 1.16, h: 1.02, speed: 0.92, kb: 0.8, heavy: 1.22, reach: 1.05 },
    { id: "petite", name: "娇小", w: 0.86, h: 0.93, speed: 1.12, kb: 1.28, heavy: 0.86, reach: 0.92 },
    { id: "lanky", name: "高瘦", w: 0.9, h: 1.1, speed: 1.02, kb: 1.1, heavy: 0.95, reach: 1.18 },
    { id: "round", name: "圆润", w: 1.22, h: 0.96, speed: 0.9, kb: 1.38, heavy: 1.05, reach: 0.96 }
  ];
  const BUILD_MAP = {};
  BUILDS.forEach((b) => { BUILD_MAP[b.id] = b; });

  const PERSONALITIES = [
    { id: "warm", name: "热心", social: 1.25, fight: 0.5, work: 1.05, emote: "💛" },
    { id: "cool", name: "高冷", social: 0.7, fight: 0.8, work: 1.1, emote: "🕶️" },
    { id: "chatty", name: "话痨", social: 1.5, fight: 0.6, work: 0.95, emote: "💬" },
    { id: "shy", name: "社恐", social: 0.55, fight: 0.4, work: 1.05, emote: "😳" },
    { id: "sunny", name: "乐天", social: 1.2, fight: 0.45, work: 1.0, emote: "😄" },
    { id: "grumpy", name: "暴脾气", social: 0.8, fight: 1.8, work: 0.95, emote: "💢" },
    { id: "slow", name: "慢性子", social: 0.9, fight: 0.4, work: 0.85, emote: "🐢" },
    { id: "neat", name: "洁癖", social: 0.9, fight: 0.5, work: 1.15, emote: "🧼" },
    { id: "foodie", name: "吃货", social: 1.1, fight: 0.55, work: 0.95, emote: "🍜" },
    { id: "artsy", name: "文艺", social: 0.95, fight: 0.35, work: 0.95, emote: "🎨" },
    { id: "curious", name: "好奇", social: 1.15, fight: 0.7, work: 1.0, emote: "❓" },
    { id: "sleepy", name: "爱睡", social: 0.8, fight: 0.4, work: 0.8, emote: "💤" }
  ];
  const PERS_MAP = {};
  PERSONALITIES.forEach((p) => { PERS_MAP[p.id] = p; });

  const JOBS = [
    { id: "chef", name: "厨师", icon: "🍳", uniform: "#f4ead8", accent: "#e0674f", hat: "chef", area: ["room", "bbq"], act: "cook" },
    { id: "barista", name: "咖啡师", icon: "☕", uniform: "#3f4a42", accent: "#d8b06a", hat: "cap", area: ["room", "cafe"], act: "serve" },
    { id: "courier", name: "快递员", icon: "📦", uniform: "#d8a03c", accent: "#3a3a44", hat: "cap", area: ["yard"], act: "deliver" },
    { id: "delivery", name: "外卖员", icon: "🛵", uniform: "#4a8a6a", accent: "#f0e0b0", hat: "helmet", area: ["yard"], act: "deliver" },
    { id: "guard", name: "保安", icon: "🛡️", uniform: "#2f3a4c", accent: "#8ab0d8", hat: "cap", area: ["yard"], act: "patrol" },
    { id: "firefighter", name: "消防员", icon: "🚒", uniform: "#b8463a", accent: "#f0d8a0", hat: "helmet", area: ["yard"], act: "rescue" },
    { id: "electrician", name: "电工", icon: "🔌", uniform: "#3f5a6a", accent: "#f0c040", hat: "cap", area: ["yard"], act: "repair" },
    { id: "doctor", name: "医生", icon: "🩺", uniform: "#eef2f0", accent: "#5a9ab8", hat: "none", area: ["room"], act: "heal" },
    { id: "vet", name: "兽医", icon: "🐾", uniform: "#e8f0e8", accent: "#6aa87a", hat: "none", area: ["room"], act: "heal" },
    { id: "busker", name: "街头艺人", icon: "🎸", uniform: "#7a4a6a", accent: "#f0c860", hat: "beanie", area: ["yard"], act: "perform" },
    { id: "photographer", name: "摄影师", icon: "📷", uniform: "#4a4a52", accent: "#c8c8d0", hat: "cap", area: ["yard"], act: "photo" },
    { id: "painter", name: "画家", icon: "🎨", uniform: "#6a5a4a", accent: "#e0a050", hat: "beret", area: ["yard"], act: "paint" },
    { id: "gardener", name: "花匠", icon: "🌷", uniform: "#4a6a4a", accent: "#8ac078", hat: "straw", area: ["yard"], act: "water" },
    { id: "fortune", name: "占卜师", icon: "🔮", uniform: "#5a3a7a", accent: "#c8a0f0", hat: "hood", area: ["room"], act: "divine" },
    { id: "magician", name: "魔术师", icon: "🎩", uniform: "#2a2a3a", accent: "#e0c060", hat: "top", area: ["room"], act: "magic" },
    { id: "cleaner", name: "清洁工", icon: "🧹", uniform: "#3a6a5a", accent: "#c8e0d0", hat: "cap", area: ["yard"], act: "clean" },
    { id: "fisher", name: "渔夫", icon: "🎣", uniform: "#3a5a6a", accent: "#d8c080", hat: "straw", area: ["water"], act: "fish" },
    { id: "programmer", name: "程序员", icon: "💻", uniform: "#2f3542", accent: "#6ac0d8", hat: "none", area: ["room"], act: "code" },
    { id: "student", name: "学生", icon: "🎒", uniform: "#3a4a7a", accent: "#e8e8f0", hat: "none", area: ["room"], act: "study" },
    { id: "teacher", name: "老师", icon: "📖", uniform: "#5a4a3a", accent: "#d8c090", hat: "none", area: ["room"], act: "teach" },
    { id: "baker", name: "面包师", icon: "🥐", uniform: "#f0e4d0", accent: "#c08a4a", hat: "chef", area: ["room"], act: "bake" },
    { id: "florist", name: "花店老板", icon: "💐", uniform: "#6a8a6a", accent: "#f0a0b8", hat: "none", area: ["room"], act: "water" },
    { id: "musician", name: "乐手", icon: "🎺", uniform: "#4a3a5a", accent: "#e0b050", hat: "beanie", area: ["yard"], act: "perform" },
    { id: "retiree_m", name: "退休大爷", icon: "👴", uniform: "#5a5048", accent: "#b0a890", hat: "none", area: ["yard"], act: "stroll" },
    { id: "retiree_f", name: "退休大妈", icon: "👵", uniform: "#7a5a5a", accent: "#e0c0a0", hat: "none", area: ["yard"], act: "dance" },
    { id: "dance_lead", name: "广场舞领队", icon: "💃", uniform: "#c04a6a", accent: "#f8d070", hat: "none", area: ["yard"], act: "dance" },
    { id: "thief", name: "小偷", icon: "🦹", uniform: "#2a2a34", accent: "#8a8a9a", hat: "beanie", area: ["yard"], act: "steal" },
    { id: "traveler", name: "神秘旅人", icon: "🧳", uniform: "#4a4038", accent: "#b8a078", hat: "hood", area: ["yard"], act: "wander" }
  ];
  const JOB_MAP = {};
  JOBS.forEach((j) => { JOB_MAP[j.id] = j; });

  const TITLES = [
    "小镇名人", "猫奴", "咖啡续命", "夜猫子", "广场舞王", "钓鱼佬", "手气王", "社牛",
    "路痴", "厨神", "摸鱼大师", "爱心大使", "拍照狂魔", "下棋老手", "散步达人", "撸串冠军"
  ];

  const NAMES = [
    "阿满", "小葵", "阿岚", "大壮", "团子", "豆豆", "小满", "阿福", "阿珍", "小舟",
    "阿桃", "老周", "阿梨", "小北", "阿森", "柒柒", "阿澈", "小暑", "阿禾", "冬至",
    "阿岩", "小鹿", "阿棠", "石头", "阿杏", "小野", "阿布", "点点", "阿吉", "小满月",
    "阿顺", "小竹", "阿七", "奶糖", "阿雷", "小穗", "阿元", "花卷", "阿康", "小灯",
    "Ana", "João", "Lia", "Rafa", "Bia", "Caio", "Nina", "Theo", "Maya", "Luca",
    "Sofi", "Duda", "Iris", "Noah", "Cora", "Vini", "Luna", "Beto", "Zoe", "Rui"
  ];

  const OUTFITS = [
    { id: "hoodie", name: "卫衣", top: "#5a7aa8", bottom: "#33405a", style: "casual" },
    { id: "shirt", name: "衬衫", top: "#e8e0d0", bottom: "#4a4a58", style: "neat" },
    { id: "dress", name: "连衣裙", top: "#c07a8a", bottom: "#c07a8a", style: "dress" },
    { id: "overall", name: "背带裤", top: "#6a8a9a", bottom: "#4a5a6a", style: "overall" },
    { id: "suit", name: "西装", top: "#3a3a48", bottom: "#2e2e3a", style: "suit" },
    { id: "apron", name: "围裙", top: "#d8c8a8", bottom: "#5a4a3a", style: "apron" },
    { id: "sweater", name: "毛衣", top: "#a87a5a", bottom: "#4a3a30", style: "casual" },
    { id: "jacket", name: "夹克", top: "#6a5a4a", bottom: "#3a3a44", style: "casual" },
    { id: "uniform", name: "校服", top: "#3a4a7a", bottom: "#2e3a5a", style: "neat" },
    { id: "tee", name: "T 恤", top: "#e0a050", bottom: "#4a5a6a", style: "casual" },
    { id: "qipao", name: "旗袍", top: "#8a3a4a", bottom: "#8a3a4a", style: "dress" },
    { id: "coat", name: "风衣", top: "#8a7a5a", bottom: "#3a3a44", style: "suit" }
  ];

  const CHAT = [
    "今天天气不错呀", "你吃了吗", "听说便利店打折", "猫又上屋顶了", "帮我拍张照",
    "晚上广场有活动", "这串真香", "你看见我的拖鞋没", "地铁又晚点了", "来杯咖啡？",
    "我昨天钓到一条大的", "新开的甜品店排队好长", "一起下盘棋？", "你家孩子又长高了",
    "这花真好看", "今天风有点大", "走，去泡温泉", "你听说了吗……", "我钱包又空了",
    "等会儿一起遛狗", "这歌真好听", "加班到这么晚啊", "要不要拼个单", "我好像迷路了"
  ];

  /* ---------------- 小工具 ---------------- */
  function weightPick(list, rand) {
    let total = 0;
    for (const it of list) total += it.weight || 1;
    let r = (rand ? rand() : Math.random()) * total;
    for (const it of list) {
      r -= it.weight || 1;
      if (r <= 0) return it;
    }
    return list[list.length - 1];
  }

  window.DW_CORE = {
    SCENES, SCENE_MAP, WEATHERS, WEATHER_MAP, FESTIVALS, SEASONS,
    AGES, AGE_MAP, ETHNICITIES, ETH_MAP, HAIRS_M, HAIRS_F, HAIR_NAMES, HAIR_COLORS,
    BUILDS, BUILD_MAP, PERSONALITIES, PERS_MAP, JOBS, JOB_MAP, TITLES, NAMES,
    OUTFITS, CHAT, PHASE_TINT,
    paletteFor, paletteLight: (s) => paletteFor(s, true),
    dayPhase, seasonOf, festivalOf, weightPick,
    mix, shade, alpha, hex2rgb, rgb2hex
  };
})();
