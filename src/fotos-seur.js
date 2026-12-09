// Fotos de las cargas de SEUR (Jennifer, 2026-12-04): "cuando hacemos las
// cargas de Seur hacemos fotografías de todo lo que sale para poder ir al
// archivo... si hay que reclamar algo a seur". Se hacen con 3 móviles y se
// quedaban en la galería de cada uno.
// - Los chicos suben todas las fotos de golpe ("si les digo de pinchar cada
//   envío con su foto igual les parece un rollo... cuando son 50 envíos").
// - La IA de Cloudflare (Workers AI, cupo GRATIS diario) lee la "Ref. Exp."
//   y el destinatario de la etiqueta y la foto se asigna sola a su envío.
//   "No quiero pagar por hacer fotos ni almacenarlas": tope diario muy por
//   debajo del cupo gratis; pasado el tope, la foto queda "sin identificar".
// - También la foto del MANIFIESTO (el listado que firma el transportista):
//   va a la carga, y al cerrarla se avisa si falta.
// - Guardadas en R2 (gratis hasta 10 GB), comprimidas en el móvil, y se
//   borran solas a los 6 meses.

const PREFIJO = "seur-fotos/";
const CONTADOR = "seur-fotos-ctl/contador-";
const MODELO_IA = "@cf/meta/llama-4-scout-17b-16e-instruct"; // probado 5/5 con fotos reales, ~50 neuronas/foto
const TOPE_IA_DIA = 150; // cupo gratis ≈ 10.000 neuronas/día ≈ 200 fotos
const DIAS_GUARDADO = 183;
const USUARIOS = ["JENNIFER", "SERGIO", "ALMACÉN"];

// Icono propio para la pantalla de inicio (Jennifer, 2026-12-04).
const ICONO_192 = "iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAAC/UlEQVR42u3d0XECMRBEQaJwJKTk/EOAJDjtaqZV9b7BK7VNGbh7/f2/P1JrL0MQABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAEgASABIAj7Rh2QcAqg48EAA4/BAA4PBDAIDDDwEADj8EAAAAAAAAAAAAAAAAAAAAAAAAAAAA2EcAABAAAAgAAAQAAIoBYMFVB8CCoRKABUIlAAuEWgAWBLUALAhqAVgQAGAB0AjAggAAC4BGABYEANj4dc8fAABGN3rTzwAAAGMbvOXnAACA0Y0FIBCAgz8/s6cfGwBXYF49NwAAuPJdzYn/1ABQBqDl07NPPg4AlwJo+uIQAAD8fNM2P96p9wEAuBDATa/JTyBI+ksKwEOblf5cAABg9bu0AAAQfdCa5gqAwx+FAICwTfI8AYgC4PkCAEDo62oAABg9SBveYQUAgOOH6MQsAAAg5vAnIwCgBMDEXAAAYM3r86m5AADAOIDJ2QAAwOjLn+n5pMwaAL/9I/8KABAMYMuMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAO8EAAOCzQAD4NKhPgwIAgO8DAACAb4QBAIDvBAPgqhCuCgEAAK4LBIArw7kyHAAAeL4AuDq0q0MDAID7AwDgDjHuEAOAe4S5RxgAALhLJACJAD7l9wkGAICfbdrmxwMAgKs2zhwBgMAMAYDA/ACwkeYGQO9mmlkQgBs3dGpTzQmAyg02HwAqN9pcAKjaeHMAwAKgDwAEDj8AFgDNACBw+AGwAGgGAIHDXw8AAoe/HgAEDn89ABAcfABAcPABgMGhB0ACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAABiCAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkA72BafcJ9G5GJmSAAAAAElFTkSuQmCC";
const ICONO_512 = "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";
const MANIFEST = JSON.stringify({ name: "Fotos SEUR", short_name: "Fotos SEUR", start_url: "/fotos-seur", scope: "/fotos-seur", display: "standalone", background_color: "#166534", theme_color: "#166534", icons: [{ src: "/fotos-seur/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" }, { src: "/fotos-seur/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }] });

const json = (d, status = 200) => Response.json(d, { status });
const hoyMadrid = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
const KEY_OK = /^seur-fotos\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+\.jpg$/;

function metaDe(obj) {
  const m = obj.customMetadata || {};
  return {
    key: obj.key, cargaId: m.cargaId || "", tipo: m.tipo || "sin-identificar", ref: m.ref || "", orderId: m.orderId || "",
    nombre: m.nombre || "", usuario: m.usuario || "", fecha: m.fecha || (obj.uploaded ? new Date(obj.uploaded).toISOString() : ""),
    leido: m.leido || "", auto: m.auto === "1", motivo: m.motivo || "",
  };
}
function metaA(f) {
  const out = {};
  for (const k of ["cargaId", "tipo", "ref", "orderId", "nombre", "usuario", "fecha", "leido", "motivo"]) if (f[k]) out[k] = String(f[k]).slice(0, 300);
  if (f.auto) out.auto = "1";
  return out;
}

// --- Asignación: lo que leyó la IA contra los envíos de la carga ---
const norm = (s) => String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]/g, "");
// Letras/números que se confunden al leer (1244B ↔ 12448).
const CONFUSION = { B: "8", O: "0", Q: "0", D: "0", I: "1", L: "1", S: "5", Z: "2", G: "6" };
const sinConfusion = (s) => norm(s).replace(/[BOQDILSZG]/g, (c) => CONFUSION[c]);
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const palabras = (s) => String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^A-Z0-9]+/).filter((p) => p.length >= 3);
export function asignarEnvio(leido, candidatos) {
  const ref = norm(leido.ref);
  const unico = (lista) => {
    const porRef = new Map(lista.map((c) => [c.ref, c]));
    return porRef.size === 1 ? [...porRef.values()][0] : null;
  };
  if (ref.length >= 5) {
    let m = unico(candidatos.filter((c) => norm(c.ref) === ref));
    if (m) return { envio: m, motivo: "referencia" };
    m = unico(candidatos.filter((c) => sinConfusion(c.ref) === sinConfusion(ref)));
    if (m) return { envio: m, motivo: "referencia" };
    if (ref.length >= 8) {
      m = unico(candidatos.filter((c) => distancia(sinConfusion(c.ref), sinConfusion(ref)) <= 1));
      if (m) return { envio: m, motivo: "referencia aproximada" };
    }
  }
  const pal = new Set(palabras(leido.destinatario));
  if (pal.size) {
    const m = unico(candidatos.filter((c) => palabras(c.nombre).filter((p) => pal.has(p)).length >= Math.min(2, palabras(c.nombre).length)));
    if (m) return { envio: m, motivo: "nombre" };
  }
  return null;
}

async function leerConIA(env, bytes) {
  if (!env.AI) return { error: "IA no disponible" };
  const hoy = hoyMadrid();
  const ctl = await env.IMAGENES.get(CONTADOR + hoy);
  const usados = ctl ? Number(await ctl.text()) || 0 : 0;
  if (usados >= TOPE_IA_DIA) return { error: "tope diario gratis alcanzado" };
  await env.IMAGENES.put(CONTADOR + hoy, String(usados + 1));
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const prompt = "This photo shows a SEUR shipping label stuck on a package. Read the text after 'Ref. Exp..:' and the recipient name under 'DESTINATARIO:'. "
    + "If the photo instead shows a SEUR manifest (a printed sheet listing several shipments, usually titled MANIFIESTO, signed by the driver), set manifiesto to true and leave ref empty. "
    + 'Reply ONLY with JSON: {"ref":"...","destinatario":"...","manifiesto":false}';
  try {
    const r = await env.AI.run(MODELO_IA, {
      messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + btoa(bin) } }] }],
      max_tokens: 120,
    });
    const texto = String((r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content) || (r && r.response) || "");
    const m = texto.match(/\{[\s\S]*\}/);
    const d = m ? JSON.parse(m[0]) : {};
    return { ref: String(d.ref || "").trim(), destinatario: String(d.destinatario || "").trim(), manifiesto: d.manifiesto === true || d.manifiesto === "true" };
  } catch (e) {
    return { error: "no se pudo leer" };
  }
}

async function clasificar(env, bytes, candidatos) {
  const l = await leerConIA(env, bytes);
  if (l.error) return { tipo: "sin-identificar", motivo: l.error };
  const leido = [l.ref, l.destinatario].filter(Boolean).join(" · ");
  if (l.manifiesto && !l.ref) return { tipo: "manifiesto", leido: leido || "manifiesto", auto: true };
  const a = asignarEnvio(l, candidatos);
  if (a) return { tipo: "etiqueta", ref: a.envio.ref, orderId: String(a.envio.orderId || ""), nombre: a.envio.nombre || "", leido, auto: true, motivo: a.motivo };
  if (l.manifiesto) return { tipo: "manifiesto", leido, auto: true };
  return { tipo: "sin-identificar", leido, motivo: leido ? "no coincide con ningún envío de la carga" : "no se lee la etiqueta" };
}

async function listarCarga(env, cargaId) {
  const out = [];
  let cursor;
  do {
    const l = await env.IMAGENES.list({ prefix: PREFIJO + cargaId + "/", include: ["customMetadata"], cursor, limit: 1000 });
    out.push(...l.objects.map(metaDe));
    cursor = l.truncated ? l.cursor : null;
  } while (cursor);
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// Borra lo de más de 6 meses. Una vez al día (pasada de las 4:00 de Madrid).
export async function limpiarFotosSeur(env, event) {
  if (!env.IMAGENES) return;
  const hora = Number(new Date(event && event.scheduledTime ? event.scheduledTime : Date.now()).toLocaleString("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hour12: false }));
  if (hora !== 4) return;
  const limite = Date.now() - DIAS_GUARDADO * 86400000;
  for (const prefix of [PREFIJO, CONTADOR]) {
    let cursor;
    do {
      const l = await env.IMAGENES.list({ prefix, cursor, limit: 1000 });
      const viejas = l.objects.filter((o) => new Date(o.uploaded).getTime() < (prefix === CONTADOR ? Date.now() - 7 * 86400000 : limite)).map((o) => o.key);
      for (let i = 0; i < viejas.length; i += 1000) await env.IMAGENES.delete(viejas.slice(i, i + 1000));
      cursor = l.truncated ? l.cursor : null;
    } while (cursor);
  }
}

export async function rutasFotosSeur(request, env, url, { candidatosCarga, cargasSeur }) {
  const p = url.pathname;
  if (p === "/fotos-seur") return new Response(paginaMovil(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (p === "/fotos-seur/manifest.json") return new Response(MANIFEST, { headers: { "content-type": "application/manifest+json" } });
  if (p === "/fotos-seur/icono-192.png" || p === "/fotos-seur/icono-512.png") {
    const b = atob(p.includes("192") ? ICONO_192 : ICONO_512);
    return new Response(Uint8Array.from(b, (c) => c.charCodeAt(0)), { headers: { "content-type": "image/png" } });
  }
  // Para que la página se abra sin conexión (móvil del almacén).
  if (p === "/fotos-seur/sw.js") return new Response(SW_JS, { headers: { "content-type": "application/javascript; charset=utf-8", "Service-Worker-Allowed": "/" } });
  if (p === "/fotos-seur/cliente.js") return new Response(CLIENTE_PC, { headers: { "content-type": "application/javascript; charset=utf-8" } });
  if (!p.startsWith("/api/seur-fotos")) return null;
  if (!env.IMAGENES) return json({ ok: false, error: "Almacén de fotos no configurado." }, 500);
  const ruta = p.slice("/api/seur-fotos".length);

  // Cargas de SEUR de estos días, para elegir en el móvil.
  if (ruta === "/cargas" && request.method === "GET") {
    const hoy = hoyMadrid();
    const desde = new Date(Date.now() - 10 * 86400000).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
    // Hasta 4 días por delante: sin conexión el móvil usa la lista guardada.
    const hasta = new Date(Date.now() + 4 * 86400000).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
    const lista = (await cargasSeur()).filter((c) => c.fecha >= desde && c.fecha <= hasta).sort((a, b) => b.fecha.localeCompare(a.fecha))
      .map((c) => ({ id: c.id, fecha: c.fecha, dia: c.dia || "", estado: c.estado }));
    return json({ ok: true, hoy, cargas: lista, usuarios: USUARIOS });
  }
  if (ruta === "/candidatos" && request.method === "GET") {
    const cargaId = url.searchParams.get("cargaId") || "";
    return json({ ok: true, envios: await candidatosCarga(cargaId) });
  }
  if (ruta === "" && request.method === "GET") {
    const cargaId = url.searchParams.get("cargaId") || "";
    if (!/^[A-Za-z0-9-]+$/.test(cargaId)) return json({ ok: false, error: "Falta la carga." }, 400);
    return json({ ok: true, fotos: await listarCarga(env, cargaId) });
  }
  if (ruta === "/img" && request.method === "GET") {
    const key = url.searchParams.get("key") || "";
    if (!KEY_OK.test(key)) return new Response("No existe", { status: 404 });
    const obj = await env.IMAGENES.get(key);
    if (!obj) return new Response("No existe", { status: 404 });
    return new Response(obj.body, { headers: { "content-type": "image/jpeg" } });
  }
  if (ruta === "/subir" && request.method === "POST") {
    const cargaId = url.searchParams.get("cargaId") || "";
    if (!/^[A-Za-z0-9-]+$/.test(cargaId)) return json({ ok: false, error: "Falta la carga." }, 400);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (!bytes.length || bytes.length > 4 * 1024 * 1024) return json({ ok: false, error: "Foto vacía o demasiado grande." }, 400);
    const key = PREFIJO + cargaId + "/" + Date.now().toString(36) + "-" + crypto.randomUUID().slice(0, 8) + ".jpg";
    // Hora real de la foto (sin conexión se sube más tarde, Jennifer 2026-12-04).
    const fParam = Date.parse(url.searchParams.get("fecha") || "");
    const fecha = fParam && Math.abs(Date.now() - fParam) < 15 * 86400000 ? new Date(fParam).toISOString() : new Date().toISOString();
    const base = { cargaId, usuario: (url.searchParams.get("usuario") || "").slice(0, 30), fecha };
    const c = await clasificar(env, bytes, await candidatosCarga(cargaId));
    const obj = await env.IMAGENES.put(key, bytes, { httpMetadata: { contentType: "image/jpeg" }, customMetadata: metaA({ ...base, ...c }) });
    return json({ ok: true, foto: metaDe(obj) });
  }
  // Volver a leer con la IA (las que quedaron sin identificar).
  if (ruta === "/releer" && request.method === "POST") {
    const d = await request.json().catch(() => ({}));
    if (!KEY_OK.test(d.key || "")) return json({ ok: false, error: "No existe" }, 404);
    const obj = await env.IMAGENES.get(d.key);
    if (!obj) return json({ ok: false, error: "No existe" }, 404);
    const bytes = new Uint8Array(await obj.arrayBuffer());
    const m = metaDe(obj);
    const c = await clasificar(env, bytes, await candidatosCarga(m.cargaId));
    const nuevo = await env.IMAGENES.put(d.key, bytes, { httpMetadata: { contentType: "image/jpeg" }, customMetadata: metaA({ cargaId: m.cargaId, usuario: m.usuario, fecha: m.fecha, ...c }) });
    return json({ ok: true, foto: metaDe(nuevo) });
  }
  // Asignar a mano: { key, tipo: "etiqueta"|"manifiesto"|"sin-identificar", ref, orderId, nombre }.
  if (ruta === "/asignar" && request.method === "POST") {
    const d = await request.json().catch(() => ({}));
    if (!KEY_OK.test(d.key || "")) return json({ ok: false, error: "No existe" }, 404);
    const obj = await env.IMAGENES.get(d.key);
    if (!obj) return json({ ok: false, error: "No existe" }, 404);
    const m = metaDe(obj);
    const tipo = ["etiqueta", "manifiesto", "sin-identificar"].includes(d.tipo) ? d.tipo : "sin-identificar";
    const f = { cargaId: m.cargaId, usuario: m.usuario, fecha: m.fecha, leido: m.leido, tipo, motivo: "a mano" + (d.usuario ? " (" + d.usuario + ")" : "") };
    if (tipo === "etiqueta") Object.assign(f, { ref: d.ref, orderId: d.orderId, nombre: d.nombre });
    const nuevo = await env.IMAGENES.put(d.key, await obj.arrayBuffer(), { httpMetadata: { contentType: "image/jpeg" }, customMetadata: metaA(f) });
    return json({ ok: true, foto: metaDe(nuevo) });
  }
  if (ruta === "/borrar" && request.method === "POST") {
    const d = await request.json().catch(() => ({}));
    if (!KEY_OK.test(d.key || "")) return json({ ok: false, error: "No existe" }, 404);
    await env.IMAGENES.delete(d.key);
    return json({ ok: true });
  }
  return json({ ok: false, error: "Ruta no encontrada" }, 404);
}

// ===================== Página del móvil =====================
function paginaMovil() {
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="robots" content="noindex"><meta name="theme-color" content="#166534"><link rel="manifest" href="/fotos-seur/manifest.json"><link rel="icon" href="/fotos-seur/icono-192.png"><link rel="apple-touch-icon" href="/fotos-seur/icono-192.png"><meta name="apple-mobile-web-app-title" content="Fotos SEUR"><title>Fotos carga SEUR</title>'
    + '<style>' + CSS_MOVIL + '</style></head><body>'
    + '<header>📸 Fotos carga SEUR</header><main>'
    + '<label>¿Quién eres?<select id="usuario"></select></label>'
    + '<label>Carga<select id="carga"></select></label>'
    + '<div class="botones"><label class="btn verde">📷 Hacer foto<input id="cam" type="file" accept="image/*" capture="environment" hidden></label>'
    + '<label class="btn">🖼️ Subir de la galería<input id="gal" type="file" accept="image/*" multiple hidden></label></div>'
    + '<p class="ayuda">Haz las fotos con la etiqueta de SEUR bien visible y una del <b>manifiesto</b> firmado. No hace falta elegir el envío: se asignan solas.</p>'
    + '<div id="conexion"></div><div id="estado"></div><div id="cola"></div><h3 id="tit-resumen"></h3><div id="resumen"></div></main>'
    + '<script>' + JS_MOVIL + '</script></body></html>';
}

const CSS_MOVIL = 'body{font-family:system-ui,"Segoe UI",Arial,sans-serif;margin:0;background:#f1f5f9;color:#0f172a}'
  + 'header{background:#166534;color:#fff;font-size:19px;font-weight:700;padding:14px 16px;position:sticky;top:0;z-index:2}'
  + 'main{padding:14px;max-width:640px;margin:0 auto}label{display:block;font-size:13px;color:#475569;margin-bottom:10px}'
  + 'select{display:block;width:100%;margin-top:4px;padding:10px;font-size:16px;border:1px solid #cbd5e1;border-radius:8px;background:#fff}'
  + '.botones{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0}.btn{display:block;text-align:center;padding:16px 8px;border-radius:10px;background:#fff;border:2px solid #166534;color:#166534;font-weight:700;font-size:15px;margin:0}'
  + '.btn.verde{background:#166534;color:#fff}.ayuda{font-size:13px;color:#64748b;margin:8px 0 12px}'
  + '.foto{display:flex;gap:10px;align-items:center;background:#fff;border-radius:10px;padding:8px;margin-bottom:8px;box-shadow:0 1px 3px #0001}'
  + '.foto img{width:64px;height:64px;object-fit:cover;border-radius:6px;flex:none}.foto .t{font-size:14px;flex:1;min-width:0}.foto select{font-size:14px;padding:6px}'
  + '.ok{color:#166534;font-weight:700}.man{color:#1d4ed8;font-weight:700}.no{color:#b45309;font-weight:700}.err{color:#b91c1c;font-weight:700}'
  + '#estado{font-size:14px;margin:8px 0}.env{font-size:14px;padding:6px 8px;border-bottom:1px solid #e2e8f0;background:#fff}.env.sin{color:#b45309}h3{font-size:15px;margin:18px 0 6px}';

const SW_JS = String.raw`
var CACHE = "fotos-seur-v2";
self.addEventListener("install", function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(["/fotos-seur", "/fotos-seur/icono-192.png"]); })); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method === "GET" && u.pathname === "/fotos-seur") {
    e.respondWith(fetch(e.request).then(function (r) { var copia = r.clone(); if (r.ok) caches.open(CACHE).then(function (c) { c.put("/fotos-seur", copia); }); return r; }).catch(function () { return caches.match("/fotos-seur"); }));
  }
});
`;

// Sin conexión (Jennifer, 2026-12-04: "el móvil del almacén no tiene siempre
// conexión... que las fotos queden retenidas en el programa hasta que alcance
// la zona con wifi"): cada foto se guarda en el móvil (IndexedDB) y se envía
// sola cuando vuelve la conexión.
const JS_MOVIL = String.raw`
var $ = function (id) { return document.getElementById(id); };
var envios = [], fotosCarga = [], trabajando = false, divs = {};
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function fechaCorta(f) { return f.slice(8, 10) + "/" + f.slice(5, 7); }
function hoyLocal() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
async function getJSON(url, clave) {
  try {
    var r = await fetch(url, { cache: "no-store" }); var d = await r.json();
    if (r.ok && d.ok) { localStorage.setItem(clave, JSON.stringify(d)); return d; }
    throw new Error(d.error || "error");
  } catch (e) { var g = localStorage.getItem(clave); if (g) { var x = JSON.parse(g); x.guardado = true; return x; } throw e; }
}
// --- Cola en el móvil (IndexedDB) ---
var dbP = null;
function db() {
  if (!dbP) dbP = new Promise(function (ok, ko) { var r = indexedDB.open("fotosSeur", 1); r.onupgradeneeded = function () { r.result.createObjectStore("cola", { keyPath: "id" }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; });
  return dbP;
}
async function tx(modo, fn) { var d = await db(); return new Promise(function (ok, ko) { var t = d.transaction("cola", modo); var st = t.objectStore("cola"); var res = fn(st); t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function () { ko(t.error); }; }); }
function colaGuardar(item) { return tx("readwrite", function (st) { st.put(item); }); }
function colaBorrar(id) { return tx("readwrite", function (st) { st.delete(id); }); }
function colaTodas() { return tx("readonly", function (st) { return st.getAll(); }); }

function pintarConexion(pend) {
  var n = pend == null ? "" : pend;
  $("conexion").innerHTML = (navigator.onLine ? '<span class="ok">🟢 Con conexión</span>' : '<span class="no">🔴 Sin conexión</span>')
    + (n ? ' · <b>' + n + ' foto' + (n > 1 ? "s" : "") + ' guardada' + (n > 1 ? "s" : "") + ' en el móvil</b>, se enviará' + (n > 1 ? "n" : "") + ' sola' + (n > 1 ? "s" : "") + ' al tener conexión' : "");
}
async function iniciar() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/fotos-seur/sw.js", { scope: "/fotos-seur" }).catch(function () {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  var d;
  try { d = await getJSON("/api/seur-fotos/cargas", "fotosSeurCargas"); }
  catch (e) { $("estado").innerHTML = '<span class="err">Sin conexión y sin datos guardados: abre la página una vez con conexión.</span>'; return; }
  var u = localStorage.getItem("fotosSeurUsuario") || "";
  $("usuario").innerHTML = '<option value="">— Elige —</option>' + d.usuarios.map(function (x) { return '<option' + (x === u ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("");
  $("usuario").onchange = function () { localStorage.setItem("fotosSeurUsuario", this.value); };
  var hoy = hoyLocal();
  var cargas = d.cargas.filter(function (c) { return c.fecha <= hoy; });
  if (!cargas.length) { $("carga").innerHTML = "<option value=''>No hay cargas de SEUR estos días</option>"; }
  else {
    $("carga").innerHTML = cargas.map(function (c) { return '<option value="' + c.id + '">' + esc((c.fecha === hoy ? "HOY · " : "") + (c.dia || "") + " " + fechaCorta(c.fecha) + (c.estado === "cerrada" ? " (cerrada)" : "")) + "</option>"; }).join("");
    $("carga").onchange = cargarCarga;
  }
  // Lo que se quedó en el móvil de otra vez.
  var pend = await colaTodas().catch(function () { return []; });
  pend.sort(function (a, b) { return a.id.localeCompare(b.id); }).forEach(function (it) { pintarItem(it, "📶 Guardada en el móvil, pendiente de enviar"); });
  pintarConexion(pend.length);
  await cargarCarga();
  procesar();
}
async function cargarCarga() {
  var id = $("carga").value; if (!id) return;
  try {
    var r = await Promise.all([getJSON("/api/seur-fotos/candidatos?cargaId=" + id, "fotosSeurCand-" + id), getJSON("/api/seur-fotos?cargaId=" + id, "fotosSeurFotos-" + id)]);
    envios = r[0].envios || []; fotosCarga = r[1].fotos || [];
  } catch (e) { envios = []; fotosCarga = []; }
  pintarResumen();
}
function pintarResumen() {
  var con = {}; var man = false;
  fotosCarga.forEach(function (f) { if (f.tipo === "etiqueta") con[f.ref] = true; if (f.tipo === "manifiesto") man = true; });
  var sin = envios.filter(function (e) { return !con[e.ref]; });
  var sinId = fotosCarga.filter(function (f) { return f.tipo === "sin-identificar"; }).length;
  $("tit-resumen").textContent = envios.length ? (envios.length - sin.length) + " de " + envios.length + " envíos con foto · Manifiesto " + (man ? "✅" : "❌ falta") + (sinId ? " · " + sinId + " sin identificar" : "") + (navigator.onLine ? "" : " (datos de la última conexión)") : "";
  $("resumen").innerHTML = sin.map(function (e) { return '<div class="env sin">⏳ ' + esc(e.ref) + " · " + esc(e.nombre) + "</div>"; }).join("");
}
function opcionesEnvio() { return '<option value="">¿De qué envío es?</option><option value="__man">📄 Es el manifiesto</option>' + envios.map(function (e, i) { return '<option value="' + i + '">' + esc(e.ref + " · " + e.nombre) + "</option>"; }).join(""); }
function textoFoto(f) {
  if (f.tipo === "etiqueta") return '<span class="ok">✅ ' + esc(f.ref) + "</span><br>" + esc(f.nombre);
  if (f.tipo === "manifiesto") return '<span class="man">📄 Manifiesto</span>';
  return '<span class="no">❓ Sin identificar</span>' + (f.leido ? "<br><small>Leído: " + esc(f.leido) + "</small>" : "") + '<br><select class="asig">' + opcionesEnvio() + "</select>";
}
function comprimir(file) {
  return new Promise(function (ok, ko) {
    var img = new Image(); var u = URL.createObjectURL(file);
    img.onload = function () {
      var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error("No se pudo preparar la foto")); }, "image/jpeg", 0.78);
    };
    img.onerror = function () { URL.revokeObjectURL(u); ko(new Error("Formato de foto no válido")); };
    img.src = u;
  });
}
function pintarItem(it, texto) {
  var div = document.createElement("div"); div.className = "foto";
  div.innerHTML = '<img alt=""><div class="t"></div>';
  div.querySelector("img").src = URL.createObjectURL(it.blob);
  div.querySelector(".t").innerHTML = esc(texto);
  $("cola").prepend(div); divs[it.id] = div;
  return div;
}
async function anadir(files) {
  if (!$("usuario").value) { alert("Elige primero quién eres."); return; }
  if (!$("carga").value) { alert("No hay carga elegida."); return; }
  var lista = Array.prototype.slice.call(files);
  for (var i = 0; i < lista.length; i++) {
    var file = lista[i];
    try {
      var blob = await comprimir(file);
      var it = { id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), blob: blob, cargaId: $("carga").value, usuario: $("usuario").value, fecha: new Date(file.lastModified || Date.now()).toISOString() };
      await colaGuardar(it);
      pintarItem(it, navigator.onLine ? "⏳ En cola…" : "📶 Guardada en el móvil, se enviará al tener conexión");
    } catch (e) { alert("No se ha podido guardar una foto: " + e.message); }
  }
  pintarConexion((await colaTodas()).length);
  procesar();
}
async function procesar() {
  if (trabajando) return; trabajando = true;
  try {
    var pend = (await colaTodas()).sort(function (a, b) { return a.id.localeCompare(b.id); });
    for (var i = 0; i < pend.length; i++) {
      var it = pend[i]; var div = divs[it.id] || pintarItem(it, ""); var t = div.querySelector(".t");
      $("estado").textContent = "Enviando… quedan " + (pend.length - i);
      t.textContent = "⬆️ Enviando y leyendo la etiqueta…";
      var r, d;
      try {
        r = await fetch("/api/seur-fotos/subir?cargaId=" + encodeURIComponent(it.cargaId) + "&usuario=" + encodeURIComponent(it.usuario) + "&fecha=" + encodeURIComponent(it.fecha), { method: "POST", headers: { "content-type": "image/jpeg" }, body: it.blob });
        d = await r.json().catch(function () { return {}; });
      } catch (e) {
        // Sin conexión: se queda guardada y se reintenta.
        t.textContent = "📶 Guardada en el móvil, se enviará al tener conexión";
        $("estado").textContent = "Sin conexión: las fotos siguen guardadas en el móvil.";
        pintarConexion(pend.length - i); trabajando = false; return;
      }
      if (!r.ok || !d.ok) { t.innerHTML = '<span class="err">⚠ ' + esc(d.error || "Error al enviar") + "</span> — se reintentará"; pintarConexion(pend.length - i); trabajando = false; return; }
      await colaBorrar(it.id);
      if (it.cargaId === $("carga").value) fotosCarga.push(d.foto);
      t.innerHTML = textoFoto(d.foto); enlazarAsignar(div, d.foto);
      pintarResumen(); pintarConexion(pend.length - i - 1);
    }
    $("estado").textContent = pend.length ? "✅ Todo enviado." : "";
  } finally { trabajando = false; }
}
function enlazarAsignar(div, foto) {
  var s = div.querySelector(".asig"); if (!s) return;
  s.onchange = async function () {
    if (!s.value) return;
    var body = s.value === "__man" ? { key: foto.key, tipo: "manifiesto" } : { key: foto.key, tipo: "etiqueta", ref: envios[+s.value].ref, orderId: String(envios[+s.value].orderId || ""), nombre: envios[+s.value].nombre };
    body.usuario = $("usuario").value;
    try {
      var d = await (await fetch("/api/seur-fotos/asignar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
      if (!d.ok) throw new Error(d.error || "No se pudo asignar.");
      fotosCarga = fotosCarga.map(function (f) { return f.key === foto.key ? d.foto : f; });
      div.querySelector(".t").innerHTML = textoFoto(d.foto); pintarResumen();
    } catch (e) { alert(navigator.onLine ? e.message : "Sin conexión: asígnala cuando haya wifi (o lo hará Jennifer desde el programa)."); s.value = ""; }
  };
}
$("cam").onchange = function () { anadir(this.files); this.value = ""; };
$("gal").onchange = function () { anadir(this.files); this.value = ""; };
window.addEventListener("online", function () { pintarConexion(); colaTodas().then(function (p) { pintarConexion(p.length); }); cargarCarga(); procesar(); });
window.addEventListener("offline", function () { colaTodas().then(function (p) { pintarConexion(p.length); }); });
document.addEventListener("visibilitychange", function () { if (!document.hidden) procesar(); });
setInterval(function () { if (navigator.onLine) procesar(); }, 30000);
iniciar();
`;

// ===================== Panel en el programa (PC) =====================
const CLIENTE_PC = String.raw`
(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function img(f) { return '<a href="/api/seur-fotos/img?key=' + encodeURIComponent(f.key) + '" target="_blank" title="' + esc((f.usuario || "") + " · " + new Date(f.fecha).toLocaleString("es-ES")) + '"><img src="/api/seur-fotos/img?key=' + encodeURIComponent(f.key) + '" style="width:96px;height:96px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1" loading="lazy"></a>'; }
  async function datos(cargaId) {
    var r = await Promise.all([fetch("/api/seur-fotos/candidatos?cargaId=" + cargaId).then(function (x) { return x.json(); }), fetch("/api/seur-fotos?cargaId=" + cargaId).then(function (x) { return x.json(); })]);
    return { envios: r[0].envios || [], fotos: r[1].fotos || [] };
  }
  var overlay = null, actual = null;
  async function abrir(cargaId, titulo) {
    actual = { cargaId: cargaId, titulo: titulo };
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.style.cssText = "position:fixed;inset:0;background:#0007;z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:30px 10px";
      overlay.addEventListener("click", function (e) { if (e.target === overlay) overlay.style.display = "none"; });
      document.body.appendChild(overlay);
    }
    overlay.style.display = "flex";
    overlay.innerHTML = '<div style="background:#fff;border-radius:12px;padding:20px;max-width:1100px;width:100%">Cargando fotos…</div>';
    var d = await datos(cargaId);
    var porRef = {}; d.fotos.forEach(function (f) { if (f.tipo === "etiqueta") (porRef[f.ref] = porRef[f.ref] || []).push(f); });
    var man = d.fotos.filter(function (f) { return f.tipo === "manifiesto"; });
    var sinId = d.fotos.filter(function (f) { return f.tipo === "sin-identificar"; });
    var refsCarga = {}; d.envios.forEach(function (e) { refsCarga[e.ref] = true; });
    var otras = d.fotos.filter(function (f) { return f.tipo === "etiqueta" && !refsCarga[f.ref]; });
    var conFoto = d.envios.filter(function (e) { return porRef[e.ref]; }).length;
    var opciones = '<option value="">Asignar a…</option><option value="__man">📄 Es el manifiesto</option>' + d.envios.map(function (e, i) { return '<option value="' + i + '">' + esc(e.ref + " · " + e.nombre) + "</option>"; }).join("");
    var h = '<div style="background:#fff;border-radius:12px;padding:20px;max-width:1100px;width:100%;box-shadow:0 10px 40px #0004">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">📸 Fotos · ' + esc(titulo || "") + '</h2><div>'
      + '<a href="/fotos-seur" target="_blank" class="secondary" style="margin-right:8px">Abrir la página del móvil</a><button type="button" id="fs-cerrar">Cerrar</button></div></div>'
      + '<p style="margin:8px 0 14px;font-size:14px"><b>' + conFoto + " de " + d.envios.length + "</b> envíos con foto · Manifiesto " + (man.length ? "✅" : '<b style="color:#b91c1c">❌ falta</b>') + (sinId.length ? ' · <b style="color:#b45309">' + sinId.length + " sin identificar</b>" : "") + "</p>";
    h += '<h3 style="margin:12px 0 6px">📄 Manifiesto</h3>' + (man.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + man.map(function (f) { return '<div>' + img(f) + '<br><button type="button" class="secondary fs-quitar" data-key="' + esc(f.key) + '" style="font-size:11px;padding:1px 6px">No es el manifiesto</button></div>'; }).join("") + "</div>" : d.envios.length ? '<p style="color:#b91c1c;margin:0">Falta la foto del manifiesto firmado por el transportista.</p>' : '<p style="color:var(--muted);margin:0">Carga sin envíos: no hace falta manifiesto.</p>');
    if (sinId.length) {
      h += '<h3 style="margin:16px 0 6px;color:#b45309">❓ Sin identificar</h3><div style="display:flex;gap:12px;flex-wrap:wrap">' + sinId.map(function (f) {
        return '<div style="width:200px;font-size:12px">' + img(f) + '<div style="color:#64748b">' + esc(f.leido ? "Leído: " + f.leido : (f.motivo || "")) + '</div><select class="fs-asig" data-key="' + esc(f.key) + '" style="width:100%;font-size:12px">' + opciones + '</select>'
          + '<button type="button" class="secondary fs-releer" data-key="' + esc(f.key) + '" style="font-size:11px;padding:1px 6px;margin-top:3px">🔎 Volver a leer</button> <button type="button" class="secondary fs-borrar" data-key="' + esc(f.key) + '" style="font-size:11px;padding:1px 6px">🗑</button></div>';
      }).join("") + "</div>";
    }
    h += '<h3 style="margin:16px 0 6px">📦 Envíos de la carga</h3><table style="width:100%;border-collapse:collapse;font-size:13px">' + d.envios.map(function (e) {
      var fs = porRef[e.ref] || [];
      return '<tr style="border-top:1px solid #e2e8f0"><td style="padding:6px;white-space:nowrap"><b>' + esc(e.ref) + '</b></td><td style="padding:6px">' + esc(e.nombre) + '</td><td style="padding:6px">' + (fs.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + fs.map(function (f) { return '<div>' + img(f) + '<br><button type="button" class="secondary fs-quitar" data-key="' + esc(f.key) + '" style="font-size:11px;padding:1px 6px" title="Esta foto no es de este envío">✕ No es de este</button></div>'; }).join("") + "</div>" : '<span style="color:#b45309">⏳ Sin foto</span>') + "</td></tr>";
    }).join("") + "</table>";
    if (otras.length) h += '<h3 style="margin:16px 0 6px">Otras fotos (envíos que ya no están en esta carga)</h3><div style="display:flex;gap:8px;flex-wrap:wrap">' + otras.map(function (f) { return '<div style="font-size:12px">' + img(f) + "<br>" + esc(f.ref) + "</div>"; }).join("") + "</div>";
    h += '<p style="font-size:12px;color:#64748b;margin-top:14px">Las fotos se guardan 6 meses y después se borran solas.</p></div>';
    overlay.innerHTML = h;
    overlay.querySelector("#fs-cerrar").onclick = function () { overlay.style.display = "none"; };
    var post = async function (ruta, body) { var r = await fetch("/api/seur-fotos/" + ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); var j = await r.json().catch(function () { return {}; }); if (!r.ok || j.ok === false) alert(j.error || "No se pudo hacer."); return j; };
    var usuario = (typeof currentUser !== "undefined" && currentUser) || "";
    overlay.querySelectorAll(".fs-asig").forEach(function (s) { s.onchange = async function () {
      if (!s.value) return;
      var e = d.envios[+s.value];
      await post("asignar", s.value === "__man" ? { key: s.dataset.key, tipo: "manifiesto", usuario: usuario } : { key: s.dataset.key, tipo: "etiqueta", ref: e.ref, orderId: String(e.orderId || ""), nombre: e.nombre, usuario: usuario });
      abrir(actual.cargaId, actual.titulo);
    }; });
    overlay.querySelectorAll(".fs-quitar").forEach(function (b) { b.onclick = async function () { await post("asignar", { key: b.dataset.key, tipo: "sin-identificar", usuario: usuario }); abrir(actual.cargaId, actual.titulo); }; });
    overlay.querySelectorAll(".fs-releer").forEach(function (b) { b.onclick = async function () { b.disabled = true; b.textContent = "Leyendo…"; await post("releer", { key: b.dataset.key }); abrir(actual.cargaId, actual.titulo); }; });
    overlay.querySelectorAll(".fs-borrar").forEach(function (b) { b.onclick = async function () { if (!confirm("¿Borrar esta foto?")) return; await post("borrar", { key: b.dataset.key }); abrir(actual.cargaId, actual.titulo); }; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".fotos-seur-btn"); if (!b) return;
    e.preventDefault(); abrir(b.dataset.id, b.dataset.titulo || "");
  });
  // Al cerrar una carga de SEUR: avisa si falta el manifiesto o hay envíos sin foto.
  window.avisoFotosAlCerrarSeur = async function (cargaId) {
    try {
      var d = await datos(cargaId);
      // Carga sin envíos (Jennifer, 2026-12-09): no hay manifiesto que subir.
      if (!d.envios.length && !d.fotos.some(function (f) { return f.tipo === "sin-identificar"; })) return true;
      var con = {}; var man = false;
      d.fotos.forEach(function (f) { if (f.tipo === "etiqueta") con[f.ref] = true; if (f.tipo === "manifiesto") man = true; });
      var sin = d.envios.filter(function (e) { return !con[e.ref]; });
      var sinId = d.fotos.filter(function (f) { return f.tipo === "sin-identificar"; }).length;
      var avisos = [];
      if (!man) avisos.push("❌ Falta la foto del MANIFIESTO firmado por el transportista.");
      if (sin.length) avisos.push("⏳ " + sin.length + " envío(s) sin foto: " + sin.slice(0, 15).map(function (e) { return e.ref; }).join(", ") + (sin.length > 15 ? "…" : ""));
      if (sinId) avisos.push("❓ " + sinId + " foto(s) sin identificar (asígnalas en 📸 Fotos).");
      if (!avisos.length) return true;
      return confirm("📸 Fotos de esta carga:\n\n" + avisos.join("\n\n") + "\n\n¿Cerrar la carga igualmente?");
    } catch (err) { return true; }
  };
})();
`;
