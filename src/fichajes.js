// Fichajes (registro de jornada) — Jennifer, 2026-12-02.
// Fichan Giselle, Jonathan y Sergio desde su enlace personal de vacaciones,
// SOLO desde ordenadores autorizados de la nave (cookie hd_equipo puesta
// desde la app con "Autorizar este ordenador"). Cuatro fichajes al día:
// entrada, salida a comer, vuelta de comer y salida (viernes sin comida).
// Los registros nunca se borran: una corrección aprobada añade un registro
// con origen "correccion"; si se deshace, ese registro queda "anulado".
// Guardado por meses en el OrdersStore: "fichajes:YYYY-MM" (registro de
// jornada: hay que conservarlo 4 años).
import { CALENDARIOS } from "./vacaciones.js";

export const TIPOS_FICHAJE = { entrada: "Entrada", "salida-comida": "Salida a comer", "vuelta-comida": "Vuelta de comer", salida: "Salida" };
export const COOKIE_EQUIPO = "hd_equipo";

export async function hashEquipo(token) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hd-equipo-v1:" + token));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function tokenEquipoDeCookie(request) {
  const c = (request.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(COOKIE_EQUIPO + "="));
  const v = c ? c.slice(COOKIE_EQUIPO.length + 1) : "";
  return /^[a-f0-9]{48}$/.test(v) ? v : "";
}
// 400 días es lo máximo que guardan los navegadores; se renueva cada vez que se ficha.
export function cookieEquipo(token) {
  return COOKIE_EQUIPO + "=" + token + "; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax";
}

export function ahoraMadrid() {
  const d = new Date();
  return {
    fecha: d.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }),
    hora: d.toLocaleTimeString("en-GB", { timeZone: "Europe/Madrid", hour12: false }),
  };
}

const ordenar = (l) => l.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
export const validos = (l) => ordenar(l.filter((r) => !r.anulado));

// Horario de cada trabajador (Jennifer, 2026-12-02: Giselle hace 5 h, de 9 a
// 14, sin comida). Por defecto el general del calendario 2027.
// Comida 14:30–15:30 con 10 min de margen (Jennifer, 2026-12-02).
export const HORARIO_GENERAL = { lj: 480, v: 330, comida: true, comidaDesde: "14:30", comidaHasta: "15:30", entrada: "09:00", salidaLJ: "18:00", salidaV: "14:30" };
export const MARGEN_FICHAJE = 10;

// "Has olvidado fichar": a partir de qué hora (en punto, el cron es horario)
// se avisa de cada fichaje que falta. Entrada y salida: media hora de margen;
// comida: 10 minutos.
export function horasAvisoFichaje(h, viernes) {
  const m = (s) => { const [a, b] = String(s).split(":").map(Number); return a * 60 + b; };
  const enPunto = (mins) => Math.ceil(mins / 60);
  const out = { entrada: enPunto(m(h.entrada) + 30), salida: enPunto(m(viernes ? h.salidaV : h.salidaLJ) + 30) };
  if (h.comida && !viernes) { out["salida-comida"] = enPunto(m(h.comidaDesde) + MARGEN_FICHAJE); out["vuelta-comida"] = enPunto(m(h.comidaHasta) + MARGEN_FICHAJE); }
  return out;
}
export function horarioDe(t) {
  const h = Object.assign({}, HORARIO_GENERAL, (t && t.horario) || {});
  return h;
}
export function textoHorario(h) {
  const hh = (m) => (m / 60).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " h";
  return h.lj === h.v && h.salidaLJ === h.salidaV
    ? "L–V " + h.entrada + "–" + h.salidaLJ + (h.comida ? " (con comida)" : "") + " · " + hh(h.lj) + "/día"
    : "L–J " + h.entrada + "–" + h.salidaLJ + (h.comida ? " (1 h comida)" : "") + ", V " + h.entrada + "–" + h.salidaV + " · " + hh(h.lj * 4 + h.v) + "/semana";
}

// Qué se puede fichar ahora según el último fichaje del día.
export function siguientesFichajes(delDia, comida) {
  const l = validos(delDia), u = l.length ? l[l.length - 1].tipo : null;
  if (!u || u === "salida") return ["entrada"];
  if (u === "entrada") return comida === false ? ["salida"] : ["salida-comida", "salida"];
  if (u === "salida-comida") return ["vuelta-comida"];
  return ["salida"];
}

const min = (h) => { const [a, b, c] = String(h).split(":").map(Number); return a * 60 + b + (c || 0) / 60; };

// Minutos trabajados: de entrada/vuelta a la siguiente salida (a comer o final).
export function minutosDia(delDia) {
  let total = 0, desde = null, abierto = false;
  for (const r of validos(delDia)) {
    if (r.tipo === "entrada" || r.tipo === "vuelta-comida") { desde = min(r.hora); abierto = true; }
    else if (abierto) { total += Math.max(0, min(r.hora) - desde); abierto = false; }
  }
  return { minutos: Math.round(total), incompleto: abierto };
}

// Jornada que toca: L–J 8 h, V 5,5 h; 0 en fin de semana, festivo,
// vacaciones obligatorias o vacaciones aprobadas.
export function minutosTeoricos(fecha, vacAprobadas, horario) {
  const h = horario || HORARIO_GENERAL;
  const w = new Date(fecha + "T12:00:00Z").getUTCDay();
  const cal = CALENDARIOS[Number(fecha.slice(0, 4))];
  if (w === 0 || w === 6) return 0;
  if (cal && (cal.festivos[fecha] || cal.obligatorias.includes(fecha))) return 0;
  if (vacAprobadas && vacAprobadas.has(fecha)) return 0;
  return w === 5 ? h.v : h.lj;
}

export const hhmm = (m) => (m < 0 ? "-" : "") + Math.floor(Math.abs(m) / 60) + ":" + String(Math.round(Math.abs(m) % 60)).padStart(2, "0");

// Filas de un mes para un trabajador.
export function resumenMes({ mes, trabajador, registros, solicitudes, hoy }) {
  const trabajadorId = trabajador.id, horario = horarioDe(trabajador);
  const [y, m] = mes.split("-").map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const suyas = solicitudes.filter((s) => s.trabajadorId === trabajadorId && s.estado === "aprobada");
  const vac = new Set(suyas.filter((s) => !s.tipo || s.tipo === "vacaciones").flatMap((s) => s.dias));
  const cal = CALENDARIOS[y];
  const filas = [];
  let tot = 0, totT = 0;
  for (let d = 1; d <= n; d++) {
    const fecha = mes + "-" + String(d).padStart(2, "0");
    const delDia = registros.filter((r) => r.trabajadorId === trabajadorId && r.fecha === fecha);
    const { minutos, incompleto } = minutosDia(delDia);
    const teo = fecha <= hoy ? minutosTeoricos(fecha, vac, horario) : 0;
    const notas = [];
    if (cal && cal.festivos[fecha]) notas.push("Festivo: " + cal.festivos[fecha]);
    else if (cal && cal.obligatorias.includes(fecha)) notas.push("Vacaciones obligatorias");
    else if (vac.has(fecha)) notas.push("Vacaciones");
    suyas.filter((s) => s.desde === fecha && (s.tipo === "medico" || s.tipo === "otra")).forEach((s) => notas.push(s.tipo === "medico" ? "Médico " + s.horaDesde + "–" + s.horaHasta : "Permiso: " + String(s.nota || "").slice(0, 60)));
    if (incompleto && fecha < hoy) notas.push("⚠ Falta fichar la salida");
    if (!delDia.filter((r) => !r.anulado).length && teo && fecha < hoy) notas.push("⚠ Sin fichajes");
    if (delDia.some((r) => !r.anulado && r.origen === "correccion")) notas.push("Corregido");
    tot += minutos; totT += teo;
    filas.push({ fecha, registros: validos(delDia), minutos, teoricos: teo, notas });
  }
  return { filas, minutos: tot, teoricos: totT };
}

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const horaDe = (regs, tipo, n) => { const l = regs.filter((r) => r.tipo === tipo); const r = l[n || 0]; return r ? r.hora.slice(0, 5) + (r.origen === "correccion" ? "*" : "") : ""; };

// Informe mensual imprimible (Guardar como PDF) para que lo firme el trabajador.
export function paginaInformeFichajes({ nombre, mes, resumen, horario, empresa }) {
  const [y, m] = mes.split("-").map(Number);
  const filas = resumen.filas.map((f) => {
    const w = new Date(f.fecha + "T12:00:00Z").getUTCDay();
    return '<tr' + (w === 0 || w === 6 ? ' class="fs"' : "") + '><td>' + DIAS[w] + " " + f.fecha.slice(8) + '</td><td>' + horaDe(f.registros, "entrada") + '</td><td>' + horaDe(f.registros, "salida-comida") + '</td><td>' + horaDe(f.registros, "vuelta-comida") + '</td><td>' + horaDe(f.registros, "salida") + '</td><td>' + (f.minutos ? hhmm(f.minutos) : "") + '</td><td class="n">' + esc(f.notas.filter((x) => !x.startsWith("⚠")).join(" · ")) + "</td></tr>";
  }).join("");
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Registro de jornada ' + esc(nombre) + " " + MESES[m - 1] + " " + y + '</title><style>'
    + '@page{size:A4;margin:12mm}body{font-family:Arial,sans-serif;font-size:11px;color:#111}h1{font-size:16px;margin:0}.sub{margin:4px 0 10px;color:#444}'
    + 'table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;text-align:center}th{background:#e5e7eb}td.n{text-align:left;font-size:10px}tr.fs td{background:#f3f4f6;color:#888}'
    + '.tot{margin-top:8px;font-size:12px}.firmas{display:flex;gap:40px;margin-top:40px}.firmas div{flex:1;border-top:1px solid #333;padding-top:4px;text-align:center}.ley{font-size:9px;color:#555;margin-top:14px}'
    + '@media print{.np{display:none}}</style></head><body>'
    + '<div class="np" style="margin-bottom:10px"><button onclick="print()" style="padding:8px 14px;font-size:14px">🖨 Imprimir / Guardar como PDF</button></div>'
    + '<h1>Registro diario de jornada — ' + MESES[m - 1] + " " + y + '</h1>'
    + '<div class="sub"><b>Empresa:</b> ' + esc(empresa || "Global Happy Deal S.L.") + ' · Av. de las Arboledas 25, 28342 Valdemoro (Madrid)<br><b>Trabajador/a:</b> ' + esc(nombre) + ' · <b>Jornada:</b> ' + esc(textoHorario(horario || HORARIO_GENERAL)) + '</div>'
    + '<table><tr><th>Día</th><th>Entrada</th><th>Salida comer</th><th>Vuelta comer</th><th>Salida</th><th>Horas</th><th>Observaciones</th></tr>' + filas + '</table>'
    + '<div class="tot"><b>Total horas trabajadas:</b> ' + hhmm(resumen.minutos) + ' · <b>Jornada prevista:</b> ' + hhmm(resumen.teoricos) + '</div>'
    + '<div class="ley">* Hora corregida a petición del trabajador y aprobada por la empresa. Registro conforme al art. 34.9 del Estatuto de los Trabajadores; se conserva durante cuatro años.</div>'
    + '<div class="firmas"><div>Firma del trabajador/a</div><div>Firma de la empresa (' + esc(empresa || "Global Happy Deal S.L.") + ')</div></div></body></html>';
}

// Exportación de todos los registros (por si lo pide Inspección).
export function csvFichajes(registros, nombres, equipos, empresas) {
  const q = (t) => '"' + String(t == null ? "" : t).replace(/"/g, '""') + '"';
  const eq = {}; (equipos || []).forEach((e) => { eq[e.id] = e.nombre; });
  return "﻿" + ["Fecha;Hora;Empresa;Trabajador;Fichaje;Origen;Ordenador;Anulado"].concat(ordenar(registros).map((r) => [r.fecha, r.hora, (empresas || {})[r.trabajadorId] || "", nombres[r.trabajadorId] || "?", TIPOS_FICHAJE[r.tipo] || r.tipo, r.origen === "correccion" ? "Corrección aprobada" : "Fichaje", eq[r.equipoId] || "", r.anulado ? "Sí " + (r.anulado.cuando || "").slice(0, 10) : ""].map(q).join(";"))).join("\r\n");
}
