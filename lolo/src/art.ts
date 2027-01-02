// 2D prop cards on the same 1000 x 1200 canvas (1150 = ground)
import { Pen, INK } from "../../templates/bridge/toon";
import { meal, pitcher, P2 } from "./people";
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
/** k: meal, pitcher, glass, chat (big phone screen), note (phone on its charger showing the new message). v/w = animation values */
export type Art = { k: "meal" | "pitcher" | "glass" | "chat" | "note" | "inbox" | "tok"; v?: number; w?: number; /** messages already sent */ n?: number };
const heart = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.1, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.2, x, y + s * 0.9); g.fillStyle = "#e0566a"; g.fill(); };
export const art = (p: Pen, a: Art) => {
  const g = p.g, v = a.v ?? 1, w = a.w ?? 0; p.rot = null; p.ol = 9; g.textBaseline = "middle";
  switch (a.k) {
    case "meal": meal(p, 500, 1146, 1.15, v === 1 ? 0 : v); break;
    case "pitcher": pitcher(p, 578, 1062, 0); break;
    case "glass": p.poly([[462, 1040], [538, 1040], [530, 1148], [470, 1148]] as P2[], "#d3ecf2", 8); p.poly([[467, 1078], [533, 1078], [528, 1142], [472, 1142]] as P2[], "#8cc8dd", 0); break;
    case "chat": { // v = reply bubble 0..1, w = typing dots phase (0 = none)
      rr(g, 190, 40, 620, 1110, 76, "#23262f", 12); rr(g, 220, 74, 560, 1042, 50, "#f4efe4"); g.save(); g.beginPath(); g.roundRect(220, 74, 560, 1042, 50); g.clip();
      g.fillStyle = "#4f8f96"; g.fillRect(220, 74, 560, 128); g.beginPath(); g.arc(292, 142, 38, 0, 7); g.fillStyle = "#f1e7cf"; g.fill(); heart(g, 292, 140, 19); g.fillStyle = "#fffaf0"; g.textAlign = "left"; g.font = "54px 'Lilita One'"; g.fillText("Mahal", 350, 144);
      const ms = ["Lunes", "Martes", "Miyerkules"]; ms.forEach((d, i) => { const pop = Math.max(0, Math.min(1, (a.n ?? 3) - i)); if (!pop) return; const y = 238 + i * 168 + 24 * (1 - pop); g.globalAlpha = pop; g.textAlign = "center"; g.fillStyle = "#a0978a"; g.font = "600 27px 'Baloo 2'"; g.fillText(d + ", 7:00 PM", 500, y); rr(g, 340, y + 26, 414, 92, 40, "#8cc6c4", 5); g.fillStyle = "#23333b"; g.font = "800 42px 'Baloo 2'"; g.fillText("Kumain ka na ba?", 547, y + 75); g.globalAlpha = 1; });
      if (w > 0) { rr(g, 246, 764, 170, 86, 42, "#ffffff", 5); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(290 + i * 41, 807 - 9 * Math.max(0, Math.sin((w - i * 0.16) * 6.28)), 11, 0, 7); g.fillStyle = "#8c8f9c"; g.fill(); } }
      else if (v > 0) { g.save(); g.translate(246, 870); g.scale(v, v); rr(g, 0, -116, 470, 226, 48, "#ffe08a", 8); g.fillStyle = "#3a2530"; g.textAlign = "left"; g.font = "78px 'Lilita One'"; g.fillText("Opo.", 38, -50); g.font = "62px 'Lilita One'"; g.fillText("Kumain na po.", 38, 40); g.restore(); }
      rr(g, 250, 1026, 410, 62, 31, "#ffffff", 4); g.beginPath(); g.arc(712, 1057, 32, 0, 7); g.fillStyle = "#4f8f96"; g.fill(); p.poly([[700, 1040], [730, 1057], [700, 1074]], "#ffffff", 0); g.restore(); break; }
    case "inbox": { // the rider's side: a year of the same message; v = scroll 0..1
      rr(g, 190, 40, 620, 1110, 76, "#3a3f4c", 12); rr(g, 220, 74, 560, 1042, 50, "#eef0f3"); g.save(); g.beginPath(); g.roundRect(220, 74, 560, 1042, 50); g.clip();
      const mo = ["Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre", "Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo"];
      for (let i = 0; i < 13; i++) { const y = 240 + i * 176 - v * 1250; if (y < 20 || y > 1130) continue; g.textAlign = "center"; g.fillStyle = "#8d93a0"; g.font = "600 29px 'Baloo 2'"; g.fillText(mo[i], 500, y); rr(g, 246, y + 24, 430, 98, 42, "#ffffff", 5); g.textAlign = "left"; g.fillStyle = "#2b2f3a"; g.font = "800 43px 'Baloo 2'"; g.fillText("Kumain ka na ba?", 280, y + 76); }
      g.fillStyle = "#e8862e"; g.fillRect(220, 74, 560, 128); g.textAlign = "left"; g.fillStyle = "#fffaf0"; g.font = "46px 'Lilita One'"; g.fillText("Di-kilalang number", 262, 144); g.restore(); break; }
    case "tok": { g.save(); g.translate(500, 900); g.rotate(-0.12); g.scale(v, v); g.textAlign = "center"; g.font = "170px 'Lilita One'"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText("TOK!", 0, 0); g.fillStyle = "#ffd23f"; g.fillText("TOK!", 0, 0); g.restore(); break; }
    case "note": { // standing on its dock, screen lit
      rr(g, 330, 480, 340, 640, 48, "#23262f", 12); rr(g, 350, 504, 300, 592, 32, "#86c3cf"); g.textAlign = "center"; g.fillStyle = "#fffaf0"; g.font = "84px 'Lilita One'"; g.fillText("7:01", 500, 610);
      if (v > 0) { g.save(); g.translate(500, 800); g.scale(v, v); rr(g, -138, -108, 276, 216, 30, "#fffaf0", 7); heart(g, -96, -66, 15); g.textAlign = "left"; g.fillStyle = "#4f8f96"; g.font = "40px 'Lilita One'"; g.fillText("Mahal", -68, -64); g.fillStyle = "#3a2530"; g.font = "52px 'Lilita One'"; g.fillText("Opo.", -112, -4); g.font = "36px 'Lilita One'"; g.fillText("Kumain na po.", -112, 54); g.restore(); }
      if (w > 0) { g.beginPath(); g.roundRect(350, 504, 300, 592, 32); g.fillStyle = `rgba(16,20,34,${w})`; g.fill(); }
      p.poly([[400, 1110], [600, 1110], [630, 1150], [370, 1150]], "#f1ead8", 9); break; }
  }
};
