// ── The top bar's picture ──
// A living room: the armchair and its cat, the lamp, the tea on the table, the window; on a wide page the fireplace,
// the sideboard and the bookcase too. In an alert the lamp turns red and the phone rings.
import { Ink } from "./ink.js";

const cpWood = (night) => (night ? ["#8a6242", "#5b3e29"] : ["#c08a55", "#8a5c34"]);

const cpFrame = (k, x, y, w, h, people, night) => {
  k.rect(x + 1, y + 1.6, w, h, "#2a1a10", 0.8, { o: 0.18 });
  k.rect(x, y, w, h, k.lg(["#c99a58", "#8d6230"]), 0.8);
  k.rect(x + 1.8, y + 1.8, w - 3.6, h - 3.6, night ? "#d9cfc4" : "#fffaf0", 0.3);
  const [a, b, W, H] = [x + 3.2, y + 3.2, w - 6.4, h - 6.4];
  if (!people) {
    k.rect(a, b, W, H, k.lg(["#bfe0f2", "#f7e6c6"]));
    k.path(`M${a} ${b + H}V${b + H * 0.65}L${a + W * 0.35} ${b + H * 0.35}L${a + W * 0.6} ${b + H * 0.7}L${a + W * 0.8} ${b + H * 0.5}L${a + W} ${b + H * 0.7}V${b + H}Z`, "#6b9f86");
    return;
  }
  k.rect(a, b, W, H, "#e6d3bb");
  for (let i = 0; i < people; i++) {
    const q = a + (W * (i + 0.5)) / people;
    const top = b + H * 0.45;
    k.path(`M${q - (W / people) * 0.42} ${b + H}Q${q} ${top + 1} ${q + (W / people) * 0.42} ${b + H}Z`, ["#7f8fb0", "#b8706c", "#6f9a80"][i]);
    k.circle(q, top, H * 0.13, ["#e9b893", "#f2cba9", "#d8a37d"][i]);
  }
};

const cpWindow = (k, night) => {
  k.rect(229, 4.5, 52, 49, k.lg(night ? ["#8a7690", "#65546f"] : ["#ffffff", "#e9dcc8"]), 1.5);
  k.rect(232, 7.5, 46, 43, k.lg(night ? ["#10193a", "#2c3b6c"] : ["#a9d6f5", "#e4f3fb"]));
  if (night) {
    k.circle(265, 16, 12, k.glow("#e8edff", 0.6));
    k.circle(265, 16, 3.8, "#f3f5ff");
    for (const [x, y] of [[240, 12], [247, 20], [254, 11], [272, 26], [260, 24]]) k.circle(x, y, 0.6, "#fff");
  } else {
    k.circle(266, 16, 16, k.glow("#ffe49a", 0.9));
    k.circle(266, 16, 4, "#ffd766");
  }
  k.path("M232 40Q246 33 258 39T278 37V50.500H232Z", night ? "#274a4b" : "#7fbd84");
  for (const [x, y, c] of [[256, 46, "#f08aa0"], [261, 47.5, "#fff"], [266, 45.5, "#ffd766"], [271, 47, "#f08aa0"]]) k.circle(x, y, 1.3, c);
  const bar = night ? "#8a7690" : "#fff";
  k.rect(253.8, 7.5, 2.2, 43, bar);
  k.rect(232, 27, 46, 1.8, bar);
  k.rect(227, 52.4, 56, 3, bar, 0.8);
  const cloth = k.lg(night ? ["#8a4f5c", "#643646"] : ["#d98a72", "#b8614e"], { h: true });
  k.path("M224 4H245Q244 26 231 36Q233 46 233 57H224Z", cloth);
  k.path("M286 4H265Q266 26 279 36Q277 46 277 57H286Z", cloth);
  k.line("M225 36.500q4 2.200 8 0M277 36.500q4 2.200 8 0", "#e8c06e", 1.6);
  k.line("M221 3.600H289", "#a9773f", 2);
};

const cpCat = (k, x, y, scale, awake) =>
  k.group({ t: `translate(${x} ${y}) scale(${scale})` }, () => {
    const fur = k.lg(["#f0a75c", "#c7752f"]);
    if (awake) {
      k.path("M-6 0Q-8 -10 -2.500 -14Q4 -14 5.500 0Z", fur);
      k.line("M5 -1Q12 -2 11 -9", "#d98a43", 2.4);
      k.circle(-1.5, -16.5, 4.6, fur);
      k.path("M-5.600 -18L-5.200 -23.500L-1.800 -20.600ZM2.600 -18L2.200 -23.500L-1.200 -20.600Z", "#d98a43");
      k.circle(-3.2, -16.8, 0.9, "#23301f");
      k.circle(0.3, -16.8, 0.9, "#23301f");
      return;
    }
    k.oval(0, -4.6, 10.5, 5.2, fur);
    k.line("M8.500 -3Q11 1 2 .3Q-5 0 -6 -1.500", "#d98a43", 2.4);
    k.circle(-7, -5, 4.1, fur);
    k.path("M-10.500 -6.800L-10.300 -11L-7.200 -8.800ZM-4.500 -7.500L-4 -11.200L-7 -9Z", "#d98a43");
    k.line("M-9.200 -5q.8 .8 1.600 0M-6.400 -5q.8 .8 1.600 0", "#6b3c16", 0.55);
  });

const cpArmchair = (k, night) => {
  const [a, b, c] = night ? ["#8c6b9b", "#654874", "#473153"] : ["#a884b6", "#7c5a8d", "#5b3f6c"];
  k.oval(318, 84, 60, 2.6, "#1a0f16", { o: 0.25 });
  k.line("M307 78L305 84M345 78L347 84", "#6a4527", 2.6);
  k.path("M307 72V44Q307 30 326 30T345 44V72Z", k.lg([a, b]));
  k.path("M307 46Q303 40 309 36Q311 33 315 32Q309 37 310 48V72H307ZM345 46Q349 40 343 36Q341 33 337 32Q343 37 342 48V72H345Z", b);
  for (const [x, y] of [[319, 40], [326, 38.5], [333, 40], [322.5, 47], [329.5, 47]]) k.circle(x, y, 0.9, c);
  k.path("M310 62Q326 57 342 62V72H310Z", k.lg(night ? ["#a98ab6", "#765a85"] : ["#c9acd3", "#9a78a8"]));
  for (const [m, x] of [[1, 300], [-1, 352]]) {
    k.path(`M${x} 60Q${x} 53.500 ${x + 6 * m} 53.500T${x + 12 * m} 60V78Q${x + 12 * m} 80 ${x + 10 * m} 80H${x + 2 * m}Q${x} 80 ${x} 78Z`, k.lg([a, b, c]));
    k.oval(x + 6 * m, 59, 3.2, 3.4, "none", { s: c, w: 0.7 });
  }
  k.rect(311, 72, 30, 7.4, k.lg([b, c]));
  k.path("M333 31Q343 33 345 42L346 58L336 60Q337 44 333 31Z", k.lg(["#f6e3b7", "#dcb56d"]));
  for (const y of [38, 44, 50]) k.line(`M335.800 ${y}L345 ${y - 1}`, "#c46a4a", 1.3);
  k.rect(312, 47, 14.5, 14, k.lg(["#7fb3a6", "#4d8577"]), 2.6, { t: "rotate(-9 319 54)" });
};

const cpLamp = (k, night, alert) => {
  const light = alert ? "#ff5a48" : "#ffd98a";
  k.circle(356, 24, 54, k.glow(light, night || alert ? 0.75 : 0.6));
  k.path("M347 27H365L379 84H331Z", k.lg([[light, 0.42], [light, 0.03]]));
  k.oval(356, 83.4, 8, 1.6, "#5d4326");
  k.line("M356 83V27", "#b78a45", 2);
  k.path("M349.500 9H362.500L367 27H345Z", k.lg(alert ? ["#ffd2c9", "#ff5a48"] : ["#fff4d4", "#f5c976"]));
  k.line("M345 27H367M349.500 9H362.500", alert ? "#b83225" : "#c79245");
};

const cpTable = (k, night, alert) => {
  k.line("M284 66V80M284 78L277.500 84M284 78L290.500 84", "#7a5130", 2);
  k.oval(284, 65.6, 12.5, 2.6, k.lg(["#c08a55", "#8a5c34"]));
  if (!alert) {
    k.path("M276 63.500Q274.500 55.500 281 55.300T286.400 63.500Z", k.lg(["#ffffff", "#cfdde6"]));
    k.line("M276 58.500Q272.500 58 272.200 55", "#dbe6ec", 1.7);
    k.circle(281.2, 53.9, 1, "#7a9fc0");
    k.path("M288.500 60.500H295Q295 64 291.700 64T288.500 60.500Z", "#fff");
    return k.group({ cls: "cp-steam" }, () => k.line("M290.500 58.500q-1.400 -2 0 -3.800M293 58.500q-1.400 -2 0 -3.800", night ? "#cdbfd6" : "#c8b9a6", 0.7));
  }
  const ring = night ? "#ff9488" : "#e0382b";
  k.circle(284, 56, 20, k.glow("#ff4a3a", 0.7));
  k.path("M276.500 64Q277 57 281 56.500H287Q291 57 291.500 64Z", k.lg(["#e4513f", "#a3271c"]));
  k.circle(284, 60.6, 2.6, "#fff1e8");
  k.path("M274.500 56.500Q274 52 279 52.400H289Q294 52 293.500 56.500Q290 58 288.500 55.500H279.500Q278 58 274.500 56.500Z", k.lg(["#ff7a66", "#b8322a"]));
  k.group({ cls: "cp-ring" }, () => k.line("M271 50Q267.500 46 270 41.500M297 50Q300.500 46 298 41.500", ring, 1.6));
};

const cpFire = (k, x, night) => {
  const stone = k.lg(night ? ["#8d7a97", "#5f4e6a"] : ["#ffffff", "#e6d8c2"]);
  k.rect(x, 40, 84, 44, stone, 1);
  k.rect(x - 4, 36, 92, 4.6, stone, 1);
  k.path(`M${x + 18} 84V58Q${x + 18} 48 ${x + 42} 48T${x + 66} 58V84Z`, k.lg(["#3a2620", "#140c0c"]));
  k.circle(x + 42, 76, 34, k.glow("#ff9a3d", 0.75));
  k.group({ cls: "cp-fire" }, () => {
    for (const [dx, h, c] of [[32, 14, "#ff8a2e"], [42, 21, "#ffb23f"], [51, 13, "#ff8a2e"], [38, 11, "#ffe08a"], [46, 12, "#ffe08a"]])
      k.path(`M${x + dx} 81q-6 -5 -1 -${(h * 0.6).toFixed(1)}q1 -3 1 -${(h * 0.4).toFixed(1)}q6 ${(h * 0.5).toFixed(1)} 5 ${(h * 0.6).toFixed(1)}q0 4 -5 ${(h * 0.4).toFixed(1)}Z`, c);
  });
  k.rect(x + 27, 79, 30, 4, "#6b4527", 2);
  cpFrame(k, x + 4, 16, 18, 20, 2, night);
  cpFrame(k, x + 60, 18, 20, 18, 3, night);
  k.circle(x + 42, 25, 10.5, k.lg(["#d9aa5c", "#96682f"]));
  k.circle(x + 42, 25, 8.4, "#fffaf0");
  k.line(`M${x + 42} 25L${x + 46} 22.500M${x + 42} 25V19.600`, "#3a2a18");
};

const cpSideboard = (k, x, night) => {
  k.line(`M${x + 4} 78V84M${x + 72} 78V84`, "#6a4527", 2.4);
  k.rect(x, 56, 76, 23, k.lg(cpWood(night)), 1.5);
  k.rect(x - 2, 54, 80, 3, night ? "#a0744f" : "#d9a56b", 1);
  for (let i = 0; i < 3; i++) {
    k.rect(x + 3 + i * 24, 59.5, 22, 16.5, "none", 1, { s: "#6a4527", w: 0.7, o: 0.7 });
    k.circle(x + 14 + i * 24, 67.6, 1.1, "#f0cf7d");
  }
  k.rect(x + 6, 42, 26, 12.4, k.lg(["#a35a3c", "#743a24"]), 2.4);
  k.circle(x + 13.5, 48.2, 4.2, "#f1dcb4");
  k.rect(x + 20.5, 45, 9, 4, "#ffe7ab", 0.6);
  cpFrame(k, x + 50, 38, 20, 16.4, 2, night);
  cpFrame(k, x + 4, 9, 28, 20, 0, night);
  cpFrame(k, x + 42, 7, 20, 17, 3, night);
};

const cpBooks = (k, x, night) => {
  k.rect(x, 14, 60, 70, k.lg(cpWood(night)), 1);
  k.rect(x - 2, 11, 64, 3.6, night ? "#a0744f" : "#d9a56b", 1);
  const colors = ["#b5533f", "#3f6f8f", "#d9a94e", "#4f8a6d", "#8a6aa0", "#e6dac3", "#7a4a35", "#2f4f6f"];
  for (let r = 0; r < 3; r++) {
    const y = 17 + r * 22;
    k.rect(x + 3, y, 54, 19.4, night ? "#2c1d17" : "#4d3220", 0.5);
    for (let i = 0, q = x + 4.5; q < x + 52; i++) {
      const w = [2.6, 3.8, 3.2, 4.4][(i * 3 + r) % 4];
      const h = 11.5 + ((i * 7 + r * 5) % 6);
      k.rect(q, y + 19.4 - h, w, h, colors[(i * 5 + r * 3) % 8], 0.4);
      q += w + 0.5;
    }
  }
};

export const cpBannerSvg = (night, alert) => {
  const k = new Ink("cpb");
  k.group({ cls: "cp-wide" }, () => {
    cpFire(k, -254, night);
    cpSideboard(k, -114, night);
    cpBooks(k, 36, night);
    cpFrame(k, 130, 12, 30, 22, 3, night);
    cpFrame(k, 172, 20, 20, 17, 0, night);
  });
  k.group({ cls: "cp-window" }, () => cpWindow(k, night));
  cpLamp(k, night, alert);
  cpArmchair(k, night);
  cpTable(k, night, alert);
  if (alert) cpCat(k, 332, 84, 0.92, true);
  else cpCat(k, 326, 61.5, 0.72, false);
  return `<svg class="cp-scene" viewBox="-404 0 784 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${k.svg()}</svg>`;
};
