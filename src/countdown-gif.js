// Cuenta atrás para emails (Jennifer, 2026-12-10): imagen GIF que se genera
// en el momento en que el cliente abre el email. Pública, sin datos de nadie.
// Uso: /cuenta-atras/navidad-2026.gif  o  /cuenta-atras/x.gif?fin=2026-12-24T23:59:00%2B01:00

const FINES = {
  "navidad-2026": "2026-12-24T23:59:00+01:00",
};

// Fuente 5x7 (filas de 5 bits).
const FUENTE = {
  "0": [14, 17, 17, 17, 17, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  "D": [30, 17, 17, 17, 17, 17, 30],
  "I": [14, 4, 4, 4, 4, 4, 14],
  "Í": [6, 0, 14, 4, 4, 4, 14],
  "A": [14, 17, 17, 31, 17, 17, 17],
  "S": [15, 16, 16, 14, 1, 1, 30],
  "H": [17, 17, 17, 31, 17, 17, 17],
  "O": [14, 17, 17, 17, 17, 17, 14],
  "R": [30, 17, 17, 30, 20, 18, 17],
  "M": [17, 27, 21, 21, 17, 17, 17],
  "N": [17, 25, 21, 19, 17, 17, 17],
  "U": [17, 17, 17, 17, 17, 17, 14],
  "T": [31, 4, 4, 4, 4, 4, 4],
  "E": [31, 16, 16, 30, 16, 16, 31],
  "G": [14, 17, 16, 23, 17, 17, 15],
  ":": [0, 12, 12, 0, 12, 12, 0],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

// Paleta: 0 blanco, 1 rojo Bezen, 2 gris, 3 blanco (texto sobre rojo).
const PALETA = [255, 255, 255, 200, 16, 46, 90, 90, 90, 255, 255, 255];

function lienzo(w, h) {
  return { w, h, px: new Uint8Array(w * h) };
}
function rect(c, x, y, w, h, col) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < c.w && j < c.h) c.px[j * c.w + i] = col;
}
function texto(c, s, x, y, esc, col) {
  for (const ch of s) {
    const g = FUENTE[ch] || FUENTE[" "];
    for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (g[r] & (16 >> b)) rect(c, x + b * esc, y + r * esc, esc, esc, col);
    x += 6 * esc;
  }
}
function anchoTexto(s, esc) {
  return [...s].length * 6 * esc - esc;
}

function lzw(px, minCode) {
  const clear = 1 << minCode, eoi = clear + 1;
  const out = [];
  let cur = 0, nbits = 0;
  const emit = (code, size) => {
    cur |= code << nbits; nbits += size;
    while (nbits >= 8) { out.push(cur & 255); cur >>>= 8; nbits -= 8; }
  };
  let dict = new Map(), next = eoi + 1, size = minCode + 1;
  emit(clear, size);
  let w = String(px[0]);
  for (let i = 1; i < px.length; i++) {
    const k = px[i];
    const wk = w + "," + k;
    if (dict.has(wk)) { w = wk; continue; }
    emit(w.includes(",") ? dict.get(w) : Number(w), size);
    if (next < 4096) {
      dict.set(wk, next++);
      if (next > (1 << size) && size < 12) size++;
    } else {
      emit(clear, size);
      dict = new Map(); next = eoi + 1; size = minCode + 1;
    }
    w = String(k);
  }
  emit(w.includes(",") ? dict.get(w) : Number(w), size);
  emit(eoi, size);
  if (nbits > 0) out.push(cur & 255);
  return out;
}

function gif(c) {
  const b = [];
  const s = (str) => { for (const ch of str) b.push(ch.charCodeAt(0)); };
  const u16 = (n) => b.push(n & 255, (n >> 8) & 255);
  s("GIF89a"); u16(c.w); u16(c.h);
  b.push(0x81, 0, 0); // paleta global de 4 colores
  b.push(...PALETA);
  b.push(0x2c); u16(0); u16(0); u16(c.w); u16(c.h); b.push(0);
  const min = 2;
  b.push(min);
  const data = lzw(c.px, min);
  for (let i = 0; i < data.length; i += 255) {
    const chunk = data.slice(i, i + 255);
    b.push(chunk.length, ...chunk);
  }
  b.push(0, 0x3b);
  return new Uint8Array(b);
}

export function cuentaAtrasGif(url) {
  const nombre = (url.pathname.split("/").pop() || "").replace(/\.gif$/i, "");
  const finTxt = url.searchParams.get("fin") || FINES[nombre] || FINES["navidad-2026"];
  const fin = Date.parse(finTxt);
  let resto = Math.max(0, Math.floor(((isNaN(fin) ? 0 : fin) - Date.now()) / 1000));
  const dias = Math.floor(resto / 86400); resto -= dias * 86400;
  const horas = Math.floor(resto / 3600); resto -= horas * 3600;
  const min = Math.floor(resto / 60);
  const dos = (n) => String(Math.min(n, 99)).padStart(2, "0");

  const W = 560, H = 140, c = lienzo(W, H);
  const caja = 130, hueco = 45, alto = 86, y0 = 8;
  const x0 = Math.floor((W - (caja * 3 + hueco * 2)) / 2);
  const bloques = [[dos(dias), "DÍAS"], [dos(horas), "HORAS"], [dos(min), "MIN"]];
  bloques.forEach(([num, et], i) => {
    const x = x0 + i * (caja + hueco);
    rect(c, x, y0, caja, alto, 1);
    const esc = 8;
    texto(c, num, x + Math.floor((caja - anchoTexto(num, esc)) / 2), y0 + Math.floor((alto - 7 * esc) / 2), esc, 3);
    const e2 = 3;
    texto(c, et, x + Math.floor((caja - anchoTexto(et, e2)) / 2), y0 + alto + 14, e2, 2);
    if (i < 2) texto(c, ":", x + caja + Math.floor((hueco - anchoTexto(":", 6)) / 2), y0 + Math.floor((alto - 42) / 2), 6, 1);
  });
  return new Response(gif(c), {
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
