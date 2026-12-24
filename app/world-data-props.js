/* 巴西工作台 · 像素大世界 · 道具 / 连锁 / 动物 / 互动与奇遇数据（纯 LF）
   100+ 道具与柔和数值、12+ 连锁反应、26 种动物、44 条人物互动、42 条多阶段奇遇。 */
(function () {
  "use strict";
  if (window.DW_PROPS) return;

  /* ---------------- 100+ 道具（kind: melee 敲击 / long 长柄 / throw 投掷 / trap 陷阱 /
     novelty 整活 / food 食物 / petfood 宠物粮 / instrument 乐器 / vehicle 载具 / tool 器具） ---------------- */
  const PROPS = [];
  const P = (id, name, icon, kind, dmg, cd, tags, desc) => PROPS.push({ id, name, icon, kind, dmg, cd, tags: tags || [], desc: desc || "" });

  /* 柔和敲击（伤害 3–5） */
  P("fist", "空手", "👊", "melee", 4, 1.0, ["soft"]);
  P("pillow", "羽毛抱枕", "🛏️", "melee", 3, 1.1, ["soft", "feather"], "打起来满天羽毛");
  P("newspaper", "卷起的报纸", "📰", "melee", 4, 1.0, ["soft"]);
  P("fish", "冻鱼", "🐟", "melee", 5, 1.2, ["soft", "fishy"]);
  P("slipper", "拖鞋", "🩴", "melee", 5, 1.0, ["soft"]);
  P("ladle", "汤勺", "🥄", "melee", 4, 1.1, ["soft", "kitchen"]);
  P("snowball", "雪球", "❄️", "throw", 5, 1.0, ["throw", "cold"]);
  P("pie", "奶油派", "🥧", "throw", 4, 1.2, ["throw", "messy"]);
  P("tomato", "番茄", "🍅", "throw", 4, 1.1, ["throw", "messy"]);
  P("egg", "鸡蛋", "🥚", "throw", 4, 1.0, ["throw", "messy"]);
  P("waterballoon", "水球", "💧", "throw", 4, 1.1, ["throw", "water"]);
  P("sock", "臭袜子", "🧦", "throw", 3, 1.0, ["throw", "smelly"]);
  P("boot", "破靴子", "🥾", "throw", 6, 1.4, ["throw", "heavy"]);
  P("papers", "纸团", "🗞️", "throw", 3, 0.9, ["throw"]);
  P("boomerang", "回旋镖", "🪃", "throw", 6, 1.5, ["throw", "return"]);
  P("frisbee", "飞盘", "🥏", "throw", 5, 1.2, ["throw", "park"]);
  P("ball", "皮球", "⚽", "throw", 5, 1.2, ["throw", "park"]);
  P("bubblegun", "泡泡枪", "🫧", "throw", 3, 1.0, ["bubble"], "满屏泡泡，小孩追着戳");
  P("chalk", "粉笔", "🖍️", "throw", 3, 1.1, ["draw"]);
  P("controller", "手柄", "🎮", "throw", 4, 1.2, ["game"]);

  /* 长柄（伤害 6–9） */
  P("broom", "扫帚", "🧹", "long", 6, 1.3, ["long", "clean"]);
  P("umbrella", "长柄伞", "☂️", "long", 7, 1.3, ["long", "rain"]);
  P("cane", "拐杖", "🦯", "long", 6, 1.4, ["long", "elder"], "老爷子急眼也能挥两下");
  P("fishingrod", "钓鱼竿", "🎣", "long", 7, 1.5, ["long", "fish"]);
  P("poolcue", "台球杆", "🎱", "long", 7, 1.4, ["long"]);
  P("ski", "雪板", "🎿", "long", 8, 1.5, ["long", "snow"]);
  P("guitar_case", "吉他盒", "🎸", "long", 8, 1.4, ["long", "music"]);
  P("lamp_post", "拆下的灯杆", "🏮", "long", 8, 1.6, ["long"]);
  P("shovel", "雪铲", "🪏", "long", 8, 1.5, ["long", "snow"]);
  P("flagpole", "旗杆", "🚩", "long", 9, 1.6, ["long"]);
  P("swim_noodle", "浮力棒", "🟡", "long", 6, 1.2, ["long", "beach"], "打人只响不疼");

  /* 重物（伤害 9–13，冷却更长） */
  P("watermelon", "西瓜", "🍉", "melee", 9, 1.6, ["heavy", "food", "smash"], "砸碎会掉一瓣瓣西瓜");
  P("crate", "木箱", "📦", "melee", 10, 1.7, ["heavy"]);
  P("pot", "铁锅", "🍳", "melee", 10, 1.6, ["heavy", "kitchen"]);
  P("typewriter", "旧打字机", "⌨️", "melee", 11, 1.8, ["heavy"]);
  P("suitcase", "行李箱", "🧳", "melee", 9, 1.6, ["heavy"]);
  P("trashcan", "垃圾桶盖", "🗑️", "melee", 9, 1.5, ["heavy"]);
  P("microwave", "微波炉", "📻", "melee", 12, 1.9, ["heavy", "electric"]);
  P("anvil", "小铁砧", "⚒️", "melee", 13, 2.0, ["heavy"]);
  P("treadmill", "跑步机", "🏃", "melee", 12, 1.9, ["heavy", "electric"]);
  P("sofa", "单人沙发", "🛋️", "melee", 11, 1.8, ["heavy"]);

  /* 陷阱 */
  P("banana", "香蕉皮", "🍌", "trap", 0, 2.0, ["trap", "slip"], "踩上去滑出三米远");
  P("soap", "肥皂水", "🧼", "trap", 0, 2.0, ["trap", "slip"]);
  P("marble", "弹珠", "🔮", "trap", 0, 2.2, ["trap", "slip"]);
  P("rake", "耙子", "🥅", "trap", 3, 2.0, ["trap", "bonk"]);
  P("ice_patch", "泼水成冰", "🧊", "trap", 0, 3.0, ["trap", "slip", "cold"]);

  /* 整活神器 */
  P("mushroom_big", "变大蘑菇", "🍄", "novelty", 0, 3.0, ["grow"], "吃一口变成巨人");
  P("mushroom_small", "缩小蘑菇", "🍄‍🟫", "novelty", 0, 3.0, ["shrink"]);
  P("cloak", "隐身斗篷", "🧥", "novelty", 0, 4.0, ["invisible"]);
  P("mint", "冰雕薄荷糖", "🍬", "novelty", 0, 3.0, ["freeze"], "呼出一口白霜");
  P("hairdryer", "吹风机", "💨", "tool", 0, 2.0, ["wind", "electric"], "能把人吹得后退半步");
  P("vacuum", "吸尘器", "🧽", "tool", 0, 2.2, ["suck", "electric"]);
  P("roomba", "扫地机器人", "🤖", "vehicle", 0, 2.5, ["robot"], "猫猫最爱坐上去巡逻");
  P("trampoline", "蹦床", "🛒", "novelty", 0, 2.0, ["bounce"]);
  P("powerbank", "充电宝", "🔋", "tool", 0, 2.5, ["electric"]);
  P("hotsauce", "辣酱", "🌶️", "food", 0, 2.0, ["spicy", "fire"], "吃一口喷火");
  P("firecracker", "小鞭炮", "🧨", "novelty", 0, 3.0, ["fire", "noise"]);
  P("magnet", "大磁铁", "🧲", "tool", 0, 2.5, ["electric", "pull"]);
  P("mirror", "小镜子", "🪞", "tool", 0, 2.0, ["light"]);
  P("fan", "落地扇", "🌀", "tool", 0, 2.0, ["wind", "electric"]);
  P("balloon_pack", "一束气球", "🎈", "novelty", 0, 2.5, ["float"]);
  P("rubberduck", "橡皮鸭", "🦆", "novelty", 0, 1.5, ["bath"]);
  P("snowglobe", "雪花球", "🔮", "novelty", 0, 2.5, ["snow"]);
  P("drone", "小无人机", "🛸", "vehicle", 0, 3.0, ["fly", "photo"]);
  P("camera", "拍立得", "📷", "tool", 0, 1.8, ["photo", "flash"]);
  P("megaphone", "喇叭", "📢", "tool", 0, 2.0, ["noise"]);
  P("fishingnet", "捞鱼网", "🥅", "tool", 0, 2.0, ["fish"]);

  /* 乐器（3 件以上自动组乐队） */
  P("guitar", "吉他", "🎸", "instrument", 5, 1.3, ["instrument"]);
  P("ukulele", "尤克里里", "🪕", "instrument", 4, 1.2, ["instrument"]);
  P("violin", "小提琴", "🎻", "instrument", 4, 1.3, ["instrument"]);
  P("trumpet", "小号", "🎺", "instrument", 4, 1.2, ["instrument"]);
  P("drum", "小鼓", "🥁", "instrument", 5, 1.1, ["instrument", "noise"]);
  P("accordion", "手风琴", "🪗", "instrument", 4, 1.3, ["instrument"]);
  P("flute", "笛子", "🪈", "instrument", 3, 1.1, ["instrument"]);
  P("sax", "萨克斯", "🎷", "instrument", 4, 1.3, ["instrument"]);
  P("piano", "立式钢琴", "🎹", "instrument", 6, 1.6, ["instrument", "heavy"]);
  P("triangle", "三角铁", "🔔", "instrument", 2, 1.0, ["instrument"]);

  /* 食物与饮品 */
  P("coffee", "咖啡", "☕", "food", 0, 1.5, ["drink", "warm"]);
  P("tea", "热茶", "🍵", "food", 0, 1.5, ["drink", "warm"]);
  P("bubbletea", "珍珠奶茶", "🧋", "food", 0, 1.5, ["drink"]);
  P("skewer", "烤串", "🍢", "food", 0, 1.2, ["bbq"], "海鸥最爱抢这个");
  P("ramen", "拉面", "🍜", "food", 0, 1.8, ["warm"]);
  P("dumpling", "包子", "🥟", "food", 0, 1.2, ["breakfast"]);
  P("cake", "小蛋糕", "🍰", "food", 0, 1.5, ["sweet"]);
  P("icecream", "冰淇淋", "🍦", "food", 0, 1.3, ["sweet", "cold"]);
  P("marshmallow", "烤棉花糖", "🍡", "food", 0, 1.4, ["sweet", "fire"]);
  P("hotwine", "热红酒", "🍷", "food", 0, 1.6, ["warm", "drink"]);
  P("watermelon_slice", "西瓜瓣", "🍉", "food", 0, 1.2, ["sweet", "smash"]);
  P("sugarfigure", "糖画", "🍭", "food", 0, 1.5, ["sweet", "craft"]);
  P("veggie", "新鲜蔬菜", "🥬", "food", 0, 1.2, ["ingredient"]);
  P("meat", "鲜肉", "🥩", "food", 0, 1.5, ["ingredient"]);
  P("flour", "面粉", "🌾", "food", 0, 1.3, ["ingredient"]);
  P("spicy_noodle", "变态辣面", "🍲", "food", 0, 1.8, ["spicy", "fire"]);

  /* 宠物粮 / 玩具 */
  P("fishdried", "小鱼干", "🐠", "petfood", 0, 2.0, ["petfood", "fishy"]);
  P("bone", "骨头", "🦴", "petfood", 0, 2.0, ["petfood", "dog"]);
  P("catnip", "猫薄荷", "🌿", "petfood", 0, 2.2, ["petfood", "cat"]);
  P("carrot", "胡萝卜", "🥕", "petfood", 0, 2.0, ["petfood", "rabbit"]);
  P("birdseed", "鸟食", "🌻", "petfood", 0, 2.0, ["petfood", "bird"]);
  P("featherwand", "逗猫棒", "🪶", "petfood", 0, 2.0, ["petplay", "cat"]);
  P("ball_pet", "宠物球", "🎾", "petfood", 0, 1.8, ["petplay", "dog"]);
  P("catbed", "猫窝", "🧺", "petfood", 0, 2.5, ["petbed", "cat"]);

  /* 载具 */
  P("skate", "滑板", "🛹", "vehicle", 0, 2.0, ["ride", "fast"]);
  P("bike", "自行车", "🚲", "vehicle", 0, 2.0, ["ride", "fast"]);
  P("scooter", "小电驴", "🛵", "vehicle", 0, 2.2, ["ride", "fast", "delivery"]);
  P("boat", "小木船", "🛶", "vehicle", 0, 3.0, ["water", "ride"]);
  P("sled", "小雪橇", "🛷", "vehicle", 0, 2.4, ["snow", "ride"]);
  P("cart", "小推车", "🛒", "vehicle", 0, 2.2, ["ride", "market"]);

  /* 其他器具 */
  P("sweeper", "大扫帚", "🧹", "tool", 0, 2.0, ["clean"]);
  P("towel", "毛巾", "🧻", "tool", 0, 1.8, ["warm"]);
  P("book", "一本旧书", "📚", "tool", 0, 1.6, ["study"]);
  P("laptop", "笔记本电脑", "💻", "tool", 0, 2.0, ["electric", "work"]);
  P("toolbox", "工具箱", "🧰", "tool", 0, 2.2, ["repair"]);
  P("medkit", "急救箱", "🩹", "tool", 0, 2.4, ["heal"]);
  P("fireext", "灭火器", "🧯", "tool", 0, 2.5, ["fire", "repair"]);
  P("extinguisher_foam", "泡沫喷枪", "🫧", "tool", 0, 2.4, ["fire"]);
  P("lantern_prop", "纸灯笼", "🏮", "tool", 0, 1.6, ["light"]);
  P("flag", "小旗子", "🚩", "tool", 0, 1.6, ["guide"]);
  P("camera_tripod", "三脚架", "🗜️", "tool", 0, 2.0, ["photo"]);
  P("watering_can", "洒水壶", "🚿", "tool", 0, 1.8, ["water", "plant"]);
  P("seeds", "花种", "🌱", "tool", 0, 2.0, ["plant"]);
  P("telescope_prop", "小望远镜", "🔭", "tool", 0, 2.2, ["star"]);
  P("map", "手绘地图", "🗺️", "tool", 0, 1.8, ["travel"]);
  P("coin_purse", "钱袋", "👛", "tool", 0, 2.0, ["money"]);
  P("newspaper_prop", "当日小报", "🗞️", "tool", 0, 1.6, ["read"]);

  const PROP_MAP = {};
  PROPS.forEach((p) => { PROP_MAP[p.id] = p; });

  /* ---------------- 12+ 趣味连锁反应 ---------------- */
  const CHAINS = [
    { id: "cat_robot", name: "猫猫巡逻战车", icon: "🐈‍⬛", need: ["cat", "roomba"], dur: 14, desc: "猫坐上扫地机器人，全屋巡逻鸣笛" },
    { id: "band3", name: "街头即兴乐队", icon: "🎶", need: ["instrument", "instrument", "instrument"], dur: 22, desc: "三件以上乐器自动组队，路人围成圈" },
    { id: "water_elec", name: "范围爆炸头", icon: "⚡", need: ["water", "electric"], dur: 4, desc: "水 + 电 = 一片爆炸头，笑不活了" },
    { id: "fire_wind", name: "火星引消防员", icon: "🔥", need: ["fire", "wind"], dur: 12, desc: "风把火星吹开，消防员鸣笛赶来" },
    { id: "melon_smash", name: "西瓜砸碎", icon: "🍉", need: ["watermelon", "smash"], dur: 6, desc: "满地西瓜瓣，小孩捡着吃" },
    { id: "bubble_wind", name: "满屏泡泡", icon: "🫧", need: ["bubble", "wind"], dur: 10, desc: "泡泡机 + 风，满屏泡泡小孩追着戳" },
    { id: "fishbone_adopt", name: "猫狗冲刺收养", icon: "🐾", need: ["petfood", "cat|dog"], dur: 8, desc: "鱼干骨头一撒，猫狗全速冲刺，戴上项圈" },
    { id: "chef_golden", name: "发光黄金料理", icon: "✨", need: ["chef", "ingredient"], dur: 10, desc: "厨师 + 食材 = 金光料理，香味飘半条街" },
    { id: "ice_slip", name: "天然溜冰池", icon: "⛸️", need: ["ice", "person"], dur: 10, desc: "雪国冰面上人人打滑，摔成一串" },
    { id: "pillow_feather", name: "满屋羽毛", icon: "🪶", need: ["pillow", "fight"], dur: 8, desc: "抱枕大战，羽毛飘满整个房间" },
    { id: "trampoline_chain", name: "蹦床接力", icon: "🤸", need: ["trampoline", "child"], dur: 10, desc: "小孩排队蹦床，越蹦越高" },
    { id: "drone_photo", name: "航拍打卡", icon: "📸", need: ["drone", "photo"], dur: 8, desc: "无人机升空，路人集体抬头比耶" },
    { id: "spicy_fire", name: "喷火辣面", icon: "🌶️", need: ["spicy", "fire"], dur: 6, desc: "吃完变态辣面，真的喷出一小团火" },
    { id: "mirror_light", name: "光斑晃眼", icon: "🔆", need: ["mirror", "light"], dur: 7, desc: "小镜子把光斑打到墙上，猫追着扑" },
    { id: "magnet_pull", name: "磁铁吸铁", icon: "🧲", need: ["magnet", "electric"], dur: 5, desc: "磁铁一靠近，电工的工具包全飞过来" },
    { id: "boat_ride", name: "河上泛舟", icon: "🛶", need: ["boat", "water"], dur: 16, desc: "木船载两人顺水漂，船夫撑篙" }
  ];

  /* ---------------- 26 种动物 ---------------- */
  const ANIMALS = [
    { id: "cat_orange", name: "橘猫", kind: "cat", fur: "#e0a050", size: 1, rare: 0, acts: ["loaf", "stretch", "roof", "roomba"], sound: "meow" },
    { id: "cat_tuxedo", name: "奶牛猫", kind: "cat", fur: "#3a3a42", size: 1, rare: 0, acts: ["loaf", "stretch", "roof"], sound: "meow" },
    { id: "cat_calico", name: "三花猫", kind: "cat", fur: "#d8b070", size: 1, rare: 0, acts: ["loaf", "sun"], sound: "meow" },
    { id: "cat_white", name: "白猫", kind: "cat", fur: "#f0ece4", size: 0.95, rare: 0, acts: ["loaf", "stretch"], sound: "meow" },
    { id: "cat_gray", name: "狸花猫", kind: "cat", fur: "#8a8a92", size: 1, rare: 0, acts: ["roof", "hunt"], sound: "meow" },
    { id: "cat_black", name: "黑猫", kind: "cat", fur: "#2a2a32", size: 1, rare: 0, acts: ["loaf", "night"], sound: "meow" },
    { id: "dog_shiba", name: "柴犬", kind: "dog", fur: "#d8a05a", size: 1.1, rare: 0, acts: ["walk", "dig", "wag"], sound: "woof" },
    { id: "dog_corgi", name: "柯基", kind: "dog", fur: "#e0b070", size: 1.0, rare: 0, acts: ["walk", "wag", "sit"], sound: "woof" },
    { id: "dog_samoyed", name: "萨摩耶", kind: "dog", fur: "#f4f2ea", size: 1.3, rare: 0, acts: ["walk", "roll"], sound: "woof" },
    { id: "dog_dachshund", name: "腊肠犬", kind: "dog", fur: "#8a5a34", size: 0.9, rare: 0, acts: ["walk", "sniff"], sound: "woof" },
    { id: "dog_husky", name: "哈士奇", kind: "dog", fur: "#b8bcc4", size: 1.25, rare: 0, acts: ["run", "steal_slipper"], sound: "awoo" },
    { id: "rabbit", name: "垂耳兔", kind: "rabbit", fur: "#d8c8b8", size: 0.7, rare: 0, acts: ["hop", "chew"], sound: "squeak" },
    { id: "parrot", name: "肩膀鹦鹉", kind: "bird", fur: "#4aa86a", size: 0.5, rare: 0, acts: ["shoulder", "talk"], sound: "squawk" },
    { id: "duck", name: "母鸭", kind: "water", fur: "#e8e0d0", size: 0.8, rare: 0, acts: ["swim", "lead_ducklings"], sound: "quack" },
    { id: "duckling", name: "小鸭", kind: "water", fur: "#f0d858", size: 0.4, rare: 0, acts: ["swim", "follow"], sound: "quack" },
    { id: "swan", name: "天鹅", kind: "water", fur: "#f8f6f0", size: 1.1, rare: 0, acts: ["swim", "preen"], sound: "honk" },
    { id: "koi", name: "锦鲤", kind: "water", fur: "#e07840", size: 0.6, rare: 0, acts: ["swim", "jump"], sound: "splash" },
    { id: "turtle", name: "小乌龟", kind: "water", fur: "#6a8a5a", size: 0.5, rare: 0, acts: ["bask", "swim"], sound: "" },
    { id: "frog", name: "荷叶青蛙", kind: "water", fur: "#6aa85a", size: 0.4, rare: 0, acts: ["croak", "jump"], sound: "croak" },
    { id: "crab", name: "小螃蟹", kind: "water", fur: "#e07050", size: 0.4, rare: 0, acts: ["sidewalk", "pinch"], sound: "" },
    { id: "pigeon", name: "广场鸽", kind: "bird", fur: "#9aa0a8", size: 0.5, rare: 0, acts: ["peck", "flock", "fly"], sound: "coo" },
    { id: "seagull", name: "海鸥", kind: "bird", fur: "#f0f0f0", size: 0.7, rare: 0, acts: ["steal_food", "circle"], sound: "kaw" },
    { id: "owl", name: "猫头鹰", kind: "bird", fur: "#8a7050", size: 0.7, rare: 1, acts: ["head_turn", "night"], sound: "hoo" },
    { id: "squirrel", name: "松鼠", kind: "small", fur: "#b07040", size: 0.45, rare: 0, acts: ["climb", "cache"], sound: "" },
    { id: "hedgehog", name: "刺猬", kind: "small", fur: "#6a5a4a", size: 0.45, rare: 0, acts: ["ball", "sniff"], sound: "" },
    { id: "fox", name: "小狐狸", kind: "small", fur: "#e0823c", size: 0.75, rare: 1, acts: ["prowl", "tail"], sound: "" },
    { id: "butterfly", name: "蝴蝶", kind: "bug", fur: "#f0c060", size: 0.3, rare: 0, acts: ["flutter"], sound: "" },
    { id: "dragonfly", name: "蜻蜓", kind: "bug", fur: "#5ac8d8", size: 0.3, rare: 0, acts: ["hover"], sound: "" },
    { id: "firefly", name: "萤火虫", kind: "bug", fur: "#d8f070", size: 0.2, rare: 0, acts: ["glow"], sound: "" },
    { id: "capybara", name: "水豚", kind: "star", fur: "#a88058", size: 1.2, rare: 2, acts: ["hotspring", "orange", "stack"], sound: "" },
    { id: "redpanda", name: "小熊猫", kind: "star", fur: "#c05a34", size: 0.9, rare: 2, acts: ["climb", "tail"], sound: "" },
    { id: "alpaca", name: "羊驼", kind: "star", fur: "#e8e0d0", size: 1.1, rare: 2, acts: ["graze", "spit"], sound: "hum" },
    { id: "coolduck", name: "墨镜酷鸭", kind: "star", fur: "#f0d858", size: 0.7, rare: 2, acts: ["strut", "pose"], sound: "quack" }
  ];
  const ANIMAL_MAP = {};
  ANIMALS.forEach((a) => { ANIMAL_MAP[a.id] = a; });

  /* ---------------- 44 条人物×人物互动剧本 ---------------- */
  const INTERACTIONS = [
    { id: "chat", name: "面对面聊天", need: 2, dur: 7, prop: null, anim: "bubble_alternate" },
    { id: "wave", name: "挥手打招呼", need: 2, dur: 3, anim: "wave" },
    { id: "highfive", name: "击掌", need: 2, dur: 3, anim: "highfive" },
    { id: "hug", name: "拥抱", need: 2, dur: 4, anim: "hug" },
    { id: "meal", name: "约饭干杯", need: 2, dur: 10, prop: "ramen", anim: "toast" },
    { id: "photo", name: "拍照打卡", need: 3, dur: 6, prop: "camera", anim: "flash" },
    { id: "chess", name: "石桌下棋围观", need: 3, dur: 16, prop: "chess", anim: "sit_ring" },
    { id: "busking", name: "街头卖艺打赏", need: 3, dur: 14, prop: "guitar", anim: "perform_circle" },
    { id: "ballgame", name: "空地传球", need: 3, dur: 12, prop: "ball", anim: "pass" },
    { id: "frisbee", name: "扔飞盘", need: 2, dur: 10, prop: "frisbee", anim: "throw_catch" },
    { id: "snowfight", name: "打雪仗", need: 3, dur: 12, prop: "snowball", anim: "throw" },
    { id: "share_umbrella", name: "雨中共撑一伞", need: 2, dur: 14, prop: "umbrella", anim: "walk_close" },
    { id: "share_snack", name: "分享零食", need: 2, dur: 6, prop: "cake", anim: "hand_over" },
    { id: "breakup_fight", name: "拉架握手", need: 3, dur: 8, anim: "separate" },
    { id: "square_dance", name: "广场舞", need: 4, dur: 18, prop: "speaker", anim: "dance_grid" },
    { id: "feed_pigeon", name: "老人带小孩喂鸽子", need: 3, dur: 12, prop: "birdseed", anim: "crouch" },
    { id: "rps", name: "街头猜拳", need: 2, dur: 5, anim: "rps_bubble" },
    { id: "hide_seek", name: "捉迷藏", need: 4, dur: 16, anim: "hide" },
    { id: "help_fall", name: "帮扶摔倒", need: 2, dur: 5, anim: "reach_down" },
    { id: "fireworks_love", name: "情侣看烟花", need: 2, dur: 20, anim: "double_heart" },
    { id: "crowd_rare", name: "围拍稀有动物", need: 4, dur: 10, prop: "camera", anim: "crowd_ring" },
    { id: "fire_fight", name: "着火→灭火→扫灰", need: 3, dur: 16, prop: "fireext", anim: "chain_job" },
    { id: "power_fix", name: "跳闸→电工修电箱", need: 2, dur: 12, prop: "toolbox", anim: "repair" },
    { id: "thief_chase", name: "小偷偷串→保安追捕", need: 3, dur: 14, prop: "skewer", anim: "chase" },
    { id: "banana_win", name: "香蕉皮立功", need: 2, dur: 6, prop: "banana", anim: "slip" },
    { id: "kite", name: "一起放风筝", need: 2, dur: 14, anim: "look_up" },
    { id: "dog_walk", name: "一起遛狗", need: 2, dur: 16, prop: "bone", anim: "walk_side" },
    { id: "night_chat", name: "天台夜聊", need: 2, dur: 18, anim: "sit_side" },
    { id: "gift", name: "送小礼物", need: 2, dur: 4, prop: "cake", anim: "hand_over" },
    { id: "confess", name: "表白撒花", need: 2, dur: 12, anim: "confetti_heart" },
    { id: "wedding", name: "微型婚礼撒花", need: 4, dur: 20, anim: "wedding" },
    { id: "taichi", name: "清晨太极", need: 3, dur: 20, anim: "slow_pose" },
    { id: "cat_club", name: "猫友会撸猫", need: 3, dur: 14, prop: "catnip", anim: "circle_cat" },
    { id: "rumor", name: "八卦耳语", need: 2, dur: 6, anim: "whisper" },
    { id: "trade", name: "交换小玩意", need: 2, dur: 5, anim: "hand_over" },
    { id: "carry", name: "帮忙搬箱子", need: 2, dur: 8, prop: "crate", anim: "carry" },
    { id: "queue", name: "排队买甜筒", need: 4, dur: 12, prop: "icecream", anim: "queue" },
    { id: "stargaze", name: "一起看流星许愿", need: 2, dur: 16, anim: "look_up" },
    { id: "snowman_build", name: "堆雪人", need: 2, dur: 14, prop: "snowball", anim: "crouch" },
    { id: "fishing_together", name: "并排钓鱼", need: 2, dur: 20, prop: "fishingrod", anim: "sit_side" },
    { id: "tease", name: "互相打闹", need: 2, dur: 6, anim: "poke" },
    { id: "applaud", name: "围观鼓掌", need: 3, dur: 8, anim: "clap" },
    { id: "selfie_group", name: "合影自拍", need: 4, dur: 8, prop: "camera", anim: "group_pose" },
    { id: "rescue_pet", name: "一起救下树上的猫", need: 2, dur: 10, anim: "look_up" }
  ];

  /* ---------------- 42 条多阶段奇遇 ---------------- */
  const ENCOUNTERS = [
    { id: "parcel", name: "神秘快递箱", icon: "📦", stages: ["箱子落地", "围上来猜", "打开喷彩带"], dur: 14, place: "yard" },
    { id: "ufo", name: "UFO 绿光吸人", icon: "🛸", stages: ["绿光扫过", "人被吸起", "礼貌放回"], dur: 18, place: "yard" },
    { id: "scooter", name: "外卖电驴", icon: "🛵", stages: ["电驴进街", "递餐", "扬长而去"], dur: 10, place: "yard" },
    { id: "blackout", name: "短时跳闸", icon: "💡", stages: ["灯全灭", "电工赶来", "恢复供电"], dur: 16, place: "room" },
    { id: "icecream", name: "移动冰淇淋车", icon: "🍦", stages: ["车停街角", "排队", "人手一支"], dur: 20, place: "yard" },
    { id: "fireworks", name: "夜间像素烟花秀", icon: "🎆", stages: ["第一发", "连发", "满屏彩"], dur: 18, place: "yard" },
    { id: "catdog", name: "猫狗追逐穿房", icon: "🐕", stages: ["狗追猫", "穿门洞", "撞翻花盆"], dur: 12, place: "yard" },
    { id: "bigfish", name: "钓上大鱼", icon: "🐟", stages: ["浮漂动", "猛拉", "合影放生"], dur: 14, place: "water" },
    { id: "oldboot", name: "钓上破靴子", icon: "🥾", stages: ["有动静", "拉上来", "全场笑"], dur: 10, place: "water" },
    { id: "gossip", name: "街角八卦", icon: "🗣️", stages: ["两人耳语", "越传越离谱", "全街都知道"], dur: 14, place: "yard" },
    { id: "sale", name: "便利店闪光特价", icon: "✨", stages: ["灯牌闪", "人涌进", "抢空货架"], dur: 12, place: "room" },
    { id: "wander_band", name: "流浪乐手巡游", icon: "🎺", stages: ["街口起调", "边走边吹", "小孩跟队"], dur: 20, place: "yard" },
    { id: "meteor_wish", name: "流星雨许愿", icon: "🌠", stages: ["划过头顶", "闭眼许愿", "睁眼笑"], dur: 14, place: "yard" },
    { id: "outdoor_movie", name: "露天投影小电影", icon: "🎬", stages: ["挂白幕", "人搬凳子", "放老片"], dur: 24, place: "yard" },
    { id: "lost_cat", name: "寻猫启事全街寻猫", icon: "🐈", stages: ["贴启事", "分头找", "屋顶找到"], dur: 22, place: "yard" },
    { id: "talent", name: "街头选秀打分", icon: "🎤", stages: ["上台", "表演", "举牌"], dur: 16, place: "yard" },
    { id: "vending_rage", name: "自动贩卖机发疯", icon: "🥤", stages: ["按键", "吐 5 罐", "人抱满怀"], dur: 10, place: "room" },
    { id: "airship", name: "气球飞艇掠过", icon: "🎈", stages: ["远处出现", "飘过屋顶", "小孩追跑"], dur: 16, place: "yard" },
    { id: "magic_rabbit", name: "魔术师变兔", icon: "🎩", stages: ["抖帽", "变出兔子", "全场鼓掌"], dur: 12, place: "room" },
    { id: "gull_steal", name: "海鸥抢食", icon: "🕊️", stages: ["盘旋", "俯冲叼串", "摊主追"], dur: 9, place: "yard" },
    { id: "flash_mob", name: "快闪蹦迪", icon: "🕺", stages: ["一人起舞", "越聚越多", "音乐停散场"], dur: 15, place: "yard" },
    { id: "aurora", name: "极光漫过屋顶", icon: "🌌", stages: ["天边泛绿", "漫过全城", "集体抬头"], dur: 20, place: "sky" },
    { id: "eclipse", name: "15 秒日食", icon: "🌑", stages: ["天色变暗", "日冕亮起", "重见天日"], dur: 15, place: "sky" },
    { id: "moonset", name: "中秋圆月升起", icon: "🌕", stages: ["月亮露头", "人搬桌", "分月饼"], dur: 22, place: "sky" },
    { id: "lion", name: "舞狮过街", icon: "🧨", stages: ["锣鼓响", "狮子翻腾", "讨红包"], dur: 16, place: "yard" },
    { id: "sky_lantern", name: "天灯升起", icon: "🏮", stages: ["点火", "缓缓上升", "满天星点"], dur: 20, place: "sky" },
    { id: "santa", name: "圣诞雪橇", icon: "🎅", stages: ["铃声近", "雪橇掠顶", "礼物落下"], dur: 16, place: "sky" },
    { id: "pumpkin", name: "万圣南瓜灯", icon: "🎃", stages: ["南瓜亮", "敲门讨糖", "糖果大战"], dur: 18, place: "yard" },
    { id: "boat_race", name: "端午龙舟", icon: "🐉", stages: ["鼓点起", "龙舟冲刺", "岸边欢呼"], dur: 16, place: "water" },
    { id: "surf", name: "冲浪表演", icon: "🏄", stages: ["抱板下海", "追浪", "漂亮转体"], dur: 14, place: "water" },
    { id: "subway", name: "地铁呼啸进站", icon: "🚇", stages: ["风先到", "列车进站", "上下客关门"], dur: 12, place: "metro" },
    { id: "koi_jump", name: "锦鲤跃水", icon: "🎏", stages: ["水面泛圈", "跃出", "落回涟漪"], dur: 8, place: "water" },
    { id: "hotspring", name: "水豚顶橘子泡汤", icon: "🍊", stages: ["水豚入水", "顶橘子", "小动物叠背"], dur: 22, place: "water" },
    { id: "rarepanda", name: "小熊猫下树", icon: "🐾", stages: ["探头", "溜下树", "被围观"], dur: 14, place: "yard" },
    { id: "alpaca_walk", name: "羊驼巡街", icon: "🦙", stages: ["踱步", "被摸头", "吐口水"], dur: 16, place: "yard" },
    { id: "coolduck", name: "墨镜酷鸭登场", icon: "🕶️", stages: ["摇摆走来", "摆 pose", "全场拍照"], dur: 12, place: "yard" },
    { id: "pet_adopt", name: "戴上项圈被领养", icon: "🐕", stages: ["喂食", "蹭手", "戴项圈"], dur: 12, place: "yard" },
    { id: "thunder", name: "雷暴闪电劈树", icon: "⚡", stages: ["云压城", "闪电", "树冒烟"], dur: 10, place: "sky" },
    { id: "rainbow_after", name: "雨后彩虹", icon: "🌈", stages: ["雨停", "彩虹架起", "人抬头"], dur: 18, place: "sky" },
    { id: "fog_roll", name: "晨雾漫街", icon: "🌫️", stages: ["雾从水面起", "淹没街角", "慢慢散去"], dur: 20, place: "sky" },
    { id: "first_snow", name: "初雪落下", icon: "❄️", stages: ["第一片", "越下越大", "全城变白"], dur: 22, place: "sky" },
    { id: "wedding_short", name: "广场快闪婚礼", icon: "💒", stages: ["撒花", "交换戒指", "全场鼓掌"], dur: 18, place: "yard" }
  ];

  window.DW_PROPS = {
    PROPS, PROP_MAP, CHAINS, ANIMALS, ANIMAL_MAP, INTERACTIONS, ENCOUNTERS,
    propsByKind: (k) => PROPS.filter((p) => p.kind === k)
  };
})();
