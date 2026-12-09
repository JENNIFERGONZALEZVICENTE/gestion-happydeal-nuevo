// Vacaciones (Jennifer, 2026-12-02): cada trabajador tiene un enlace personal
// /vacaciones/<token> que SOLO sirve para pedir sus días; Jennifer aprueba o
// rechaza desde la app (Personal › Vacaciones) y le llega un email por cada
// solicitud. Calendario según "Calendario laboral 2027 - Global Happy Deal.pdf"
// (Convenio Comercio Vario C. de Madrid: 31 días naturales ≈ 22 laborables
// + 2 días de empresa = 24; 9 obligatorios fijados → 15 a elegir).

export const CALENDARIOS = {
  2027: {
    festivos: {
      "2027-01-01": "Año Nuevo", "2027-01-06": "Epifanía del Señor", "2027-03-19": "San José",
      "2027-03-25": "Jueves Santo", "2027-03-26": "Viernes Santo", "2027-05-01": "Fiesta del Trabajo",
      "2027-05-14": "San Isidro (local Madrid)", "2027-08-16": "Lunes siguiente a la Asunción",
      "2027-10-12": "Fiesta Nacional de España", "2027-11-01": "Todos los Santos",
      "2027-11-09": "Ntra. Sra. de la Almudena (local Madrid)", "2027-12-06": "Día de la Constitución",
      "2027-12-08": "Inmaculada Concepción", "2027-12-25": "Natividad del Señor",
    },
    obligatorias: ["2027-10-11", "2027-11-08", "2027-12-07", "2027-12-24", "2027-12-27", "2027-12-28", "2027-12-29", "2027-12-30", "2027-12-31"],
    diasElegir: 15,
  },
};
export const ANIO_VAC = 2027;

// Destinatario del aviso de cada solicitud (clave en el Apps Script de vacaciones).
export const VAC_AVISO_PARA = "RESPONSABLE";

export const TRABAJADORES_INICIALES = ["Giselle", "Jonathan", "Sergio", "Jennifer"];

// Recordatorio automático por email de los días sin pedir (Jennifer,
// 2026-12-02: "que lo hiciera solo al correo electrónico para que así se los
// cogieran"). Días del año en que sale (desde las 9:00 de Madrid), solo a quien
// le queden días sin pedir. El de octubre es el aviso formal de que se pierden.
export const FECHAS_RECORDATORIO_VAC = ["05-03", "06-01", "07-01", "09-01", "10-01", "11-02", "12-01", "12-15"];

// Clave del trabajador en el Apps Script (acción "vacaciones-aviso", emails fijos allí).
export const claveVac = (nombre) => String(nombre || "").trim().split(/\s+/)[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

// Días del año anterior (Jennifer, 2026-12-02: Jonathan tiene 7 de 2026 sin
// disfrutar, con un plazo máximo). Cada trabajador puede tener diasAnterior y
// limiteAnterior (YYYY-MM-DD). Los días pedidos hasta esa fecha gastan primero
// los del año anterior; pasada la fecha, los que no se pidieron se pierden.
// La página del trabajador lleva una copia de esta cuenta (función saldo()).
export function saldoVac(t, dias, hoy) {
  const ant = Math.max(0, Number(t.diasAnterior) || 0), lim = ant ? t.limiteAnterior || "" : "";
  const antUsados = Math.min(ant, dias.filter((d) => !lim || d <= lim).length);
  const delAnio = dias.length - antUsados;
  const caducado = !!lim && !!hoy && hoy > lim;
  const antDisp = caducado ? antUsados : ant;
  return { ant, lim, antUsados, antQuedan: antDisp - antUsados, antCaducados: ant - antDisp, delAnio, total: t.diasElegir + antDisp, quedan: t.diasElegir + antDisp - dias.length, valido: delAnio <= t.diasElegir };
}

// Empresa de cada trabajador (Jennifer, 2026-12-09): Jonathan es de Dianelum S.A.
export const EMPRESAS = {
  ghd: { nombre: "Global Happy Deal S.L.", firma: "Global Happy Deal" },
  dianelum: { nombre: "Dianelum S.A.", firma: "Dianelum S.A." },
};
export const empresaDe = (t) => EMPRESAS[t && t.empresa] || EMPRESAS.ghd;

export function textoRecordatorioVac({ nombre, anio, sinPedir, pendientes, enlace, fecha, antQuedan, lim, firma }) {
  const final = fecha >= anio + "-12-01";
  const avisoAnt = antQuedan > 0 && lim;
  const asunto = final
    ? "⚠ Te quedan " + sinPedir + " días de vacaciones de " + anio + " sin coger"
    : avisoAnt && fecha >= restarDias(lim, 31)
      ? "⚠ Tienes " + antQuedan + " días de vacaciones de " + (anio - 1) + " que caducan el " + fechaCorta(lim)
      : "Recordatorio: te quedan " + sinPedir + " días de vacaciones de " + anio;
  const texto = "Hola, " + nombre + ":\n\n"
    + "Te quedan " + sinPedir + (sinPedir === 1 ? " día laborable" : " días laborables") + " de vacaciones sin pedir"
    + (pendientes ? " (y " + pendientes + (pendientes === 1 ? " día pedido" : " días pedidos") + " pendientes de aprobar)" : "") + ".\n\n"
    + (avisoAnt ? "De ellos, " + antQuedan + (antQuedan === 1 ? " es un día pendiente" : " son días pendientes") + " de " + (anio - 1) + ": tienes que cogerlos como muy tarde el " + fechaCorta(lim) + ". Los que no se cojan antes de esa fecha se pierden.\n\n" : "")
    + "Las vacaciones hay que disfrutarlas dentro del año: los días de " + anio + " que no se cojan antes del 31 de diciembre de " + anio + " se pierden y no se pueden pagar.\n\n"
    + "Pídelos desde tu enlace personal:\n" + enlace + "\n\n"
    + "Un saludo,\n" + (firma || EMPRESAS.ghd.firma);
  return { asunto, texto };
}

const iso = (d) => d.toISOString().slice(0, 10);
const diaUTC = (s) => new Date(s + "T12:00:00Z");
export function restarDias(s, n) { const d = diaUTC(s); d.setUTCDate(d.getUTCDate() - n); return iso(d); }

// Días laborables que gasta una solicitud: lunes a viernes, sin festivos ni
// vacaciones obligatorias (esas ya están descontadas del saldo).
export function diasLaborables(desde, hasta) {
  const cal = CALENDARIOS[Number(String(desde).slice(0, 4))];
  if (!cal) return [];
  const out = [];
  for (let d = diaUTC(desde); iso(d) <= hasta; d.setUTCDate(d.getUTCDate() + 1)) {
    const s = iso(d), wd = d.getUTCDay();
    if (wd === 0 || wd === 6 || cal.festivos[s] || cal.obligatorias.includes(s)) continue;
    out.push(s);
  }
  return out;
}

// Avisos del art. 43 del convenio (no bloquean: decide Jennifer).
export function avisosConvenio(desde, hasta) {
  const y = String(desde).slice(0, 4), cal = CALENDARIOS[Number(y)];
  const avisos = [];
  if (desde < y + "-06-20" || hasta > y + "-09-30") avisos.push("Fuera del periodo del convenio (20 de junio – 30 de septiembre): necesita el acuerdo de la empresa.");
  if (cal && !desde.endsWith("-01")) {
    const sig = diaUTC(desde); sig.setUTCDate(sig.getUTCDate() + 1);
    if (cal.festivos[iso(sig)]) avisos.push("Empieza la víspera de un festivo (el convenio no lo permite salvo si empieza el día 1).");
  }
  return avisos;
}

export function fechaCorta(s) {
  const [y, m, d] = String(s).split("-");
  return d + "/" + m + "/" + y;
}

// Permiso de médico (Jennifer, 2026-12-02): propio o de hijo/a menor de 16
// (art. 45 del convenio). No gasta vacaciones; el justificante lo sube el
// trabajador desde su enlace y, si falta, se le recuerda por email esa tarde
// (desde las 17:00) y a la mañana siguiente (desde las 9:00).
export function textoJustificanteVac({ nombre, s, enlace, cual, firma }) {
  const cuando = fechaCorta(s.desde) + " (" + s.horaDesde + "–" + s.horaHasta + ")";
  return {
    asunto: (cual === "dia-siguiente" ? "⚠ " : "") + "Sube el justificante del médico del " + fechaCorta(s.desde),
    texto: "Hola, " + nombre + ":\n\n"
      + "Tienes pendiente entregar el justificante del médico del " + cuando + (s.paraQuien === "hijo" ? ", de tu hijo/a" : "") + ".\n\n"
      + (cual === "dia-siguiente" ? "Hoy es el último día para entregarlo. " : "") + "Haz una foto al volante o justificante y súbelo desde tu enlace:\n" + enlace + "\n\n"
      + "Un saludo,\n" + (firma || EMPRESAS.ghd.firma),
  };
}

export function paginaVacNoDisponible() {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Enlace no disponible</title>
<style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f4f6f9;color:#1f2a37}div{background:#fff;padding:28px;border-radius:14px;max-width:340px;text-align:center;box-shadow:0 2px 12px #0001}</style></head>
<body><div><h2>Enlace no disponible</h2><p>Este enlace de vacaciones ya no funciona. Pide uno nuevo a Jennifer.</p></div></body></html>`;
}

// Página del trabajador. Todo se pide a /api/vac/<token>.
export function paginaVacaciones(token) {
  const cal = CALENDARIOS[ANIO_VAC];
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Mis vacaciones ${ANIO_VAC}</title>
<style>
*{box-sizing:border-box}body{font-family:system-ui,"Segoe UI",Arial,sans-serif;margin:0;background:#f4f6f9;color:#1f2a37}
.wrap{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:20px;margin:6px 0 2px;color:#1f3a5f}.sub{color:#64748b;font-size:13px;margin-bottom:14px}
.card{background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 6px #0000000d}
.saldo{display:flex;gap:8px}.saldo div{flex:1;background:#f1f5f9;border-radius:10px;padding:10px;text-align:center}
.saldo b{display:block;font-size:24px;color:#1f3a5f}.saldo span{font-size:12px;color:#64748b}
.saldo .ok b{color:#15803d}
label{font-size:13px;color:#475569;display:block;margin:8px 0 3px}
select{width:100%;padding:10px 6px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:12.5px;font-weight:600;background:#fff;color:#1f3a5f}
input,textarea{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:15px}
.fila{display:flex;gap:10px}.fila>div{flex:1;min-width:0}input{min-width:0;max-width:100%}
html,body{overflow-x:hidden}.saldo div{min-width:0}
button{background:#1f3a5f;color:#fff;border:0;border-radius:9px;padding:11px 16px;font:inherit;font-weight:600;font-size:15px;cursor:pointer;width:100%;margin-top:12px}
button:disabled{opacity:.5}
.calc{font-size:14px;margin-top:8px;min-height:20px}.aviso{background:#fff7e6;border-left:3px solid #e8a33d;padding:6px 9px;font-size:13px;margin-top:6px;border-radius:4px}
.err{color:#b91c1c;font-size:14px;margin-top:8px}.okmsg{color:#15803d;font-size:14px;margin-top:8px}
.sol{border-top:1px solid #eef2f6;padding:9px 0;font-size:14px;display:flex;justify-content:space-between;gap:8px;align-items:center}
.est{font-size:12px;font-weight:700;border-radius:20px;padding:3px 9px;white-space:nowrap}
.pendiente{background:#fef3c7;color:#92400e}.aprobada{background:#dcfce7;color:#166534}.rechazada{background:#fee2e2;color:#991b1b}.cancelada{background:#e2e8f0;color:#475569}
.mini{background:none;color:#b91c1c;border:1px solid #fecaca;width:auto;padding:4px 9px;font-size:12px;margin:4px 0 0}
.meses{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.mes h3{font-size:12px;margin:0 0 3px;background:#1f3a5f;color:#fff;padding:3px 6px;border-radius:4px}
.mes table{width:100%;border-collapse:collapse}.mes th{font-size:9px;color:#94a3b8}.mes td{font-size:11px;text-align:center;padding:2px 0}
td.w{color:#cbd5e1}td.f{background:#c0392b;color:#fff;border-radius:3px;font-weight:700}td.o{background:#e8a33d;color:#fff;border-radius:3px;font-weight:700}
td.a{background:#16a34a;color:#fff;border-radius:3px;font-weight:700}td.p{background:#fde68a;border-radius:3px;font-weight:700}
.tabs{display:flex;gap:8px;margin-bottom:10px}.tab{margin:0;background:#e2e8f0;color:#1f3a5f}.tab.on{background:#1f3a5f;color:#fff}
label.op{display:flex;align-items:center;gap:6px;font-size:14px;color:#1f2a37;margin:4px 0}label.op input{width:auto}
.just{margin-top:6px;font-size:13px}.just.falta{color:#b91c1c;font-weight:600}.subir{background:#16a34a;width:auto;padding:7px 12px;font-size:13px;margin:5px 0 0}
.ley{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;margin-bottom:8px}.ley i{display:inline-block;width:11px;height:11px;border-radius:2px;vertical-align:-1px;margin-right:4px}
</style></head><body><div class="wrap">
<h1>Mis vacaciones y permisos ${ANIO_VAC}</h1><div class="sub" id="hola">Cargando…</div>
<div class="card" id="card-fich" style="display:none;border:2px solid #1f3a5f"><div style="display:flex;justify-content:space-between;align-items:center"><b>⏱ Fichaje de hoy</b><span id="f-reloj" style="font-size:22px;font-weight:700;color:#1f3a5f"></span></div>
<div id="f-hoy" style="font-size:14px;margin-top:6px"></div><div id="f-botones"></div><div id="f-msg"></div>
<div style="font-size:12px;color:#64748b;margin-top:8px">Solo se puede fichar desde tu ordenador de la nave. Los fichajes no se pueden cambiar: comprueba antes de pulsar.</div></div>
<div class="card"><div class="saldo"><div><b id="s-total">–</b><span>días a elegir</span></div><div><b id="s-usados">–</b><span>pedidos / aprobados</span></div><div class="ok"><b id="s-quedan">–</b><span>te quedan</span></div></div>
<div id="s-ant" class="aviso" style="display:none;margin-top:10px"></div>
<div style="font-size:12px;color:#64748b;margin-top:8px">Días laborables (lunes a viernes). Los 9 días de vacaciones obligatorias de la empresa ya están descontados.</div></div>
<div class="card" style="padding:12px 16px"><label style="margin-top:0">¿Qué quieres solicitar?</label><select id="tipo-sol"><option value="vac">SOLICITUD VACACIONES</option><option value="med">SOLICITUD PERMISO POR ASISTENCIA SANITARIA</option><option value="otra">OTRO TIPO DE SOLICITUDES</option></select></div>
<div class="card" id="card-otra" style="display:none"><b>Otro tipo de solicitudes</b>
<div style="font-size:12px;color:#64748b;margin-top:4px">Para cualquier otra cosa: llegar más tarde, salir antes, cambiar el horario un día…</div>
<label>¿Qué necesitas?</label><textarea id="o-nota" rows="3" maxlength="500" placeholder="Ej.: llegar 15 minutos más tarde porque tengo que llevar al niño al colegio"></textarea>
<label>Día</label><input type="date" id="o-fecha">
<div class="fila"><div><label>Desde (hora, opcional)</label><input type="time" id="o-desde"></div><div><label>Hasta (hora, opcional)</label><input type="time" id="o-hasta"></div></div>
<button id="o-enviar">Enviar solicitud</button><div id="o-msg"></div></div>
<div class="card" id="card-med" style="display:none"><b>Permiso por asistencia sanitaria</b>
<div style="font-size:12px;color:#64748b;margin-top:4px">Para tu propia consulta o la de un hijo/a menor de 16 años. Después tendrás que subir aquí el justificante del médico (esa misma tarde o al día siguiente).</div>
<label>¿Para quién?</label><div class="fila"><label class="op"><input type="radio" name="quien" value="propio" checked> Para mí</label><label class="op"><input type="radio" name="quien" value="hijo"> Hijo/a menor de 16</label></div>
<label>Día</label><input type="date" id="m-fecha">
<div class="fila"><div><label>Desde (hora)</label><input type="time" id="m-desde" value="09:00"></div><div><label>Hasta (hora)</label><input type="time" id="m-hasta" value="11:00"></div></div>
<label>Comentario (opcional)</label><textarea id="m-nota" rows="2" maxlength="500" placeholder="Ej.: revisión en el centro de salud"></textarea>
<button id="m-enviar">Enviar solicitud</button><div id="m-msg"></div></div>
<div class="card" id="card-vac"><b>Solicitar vacaciones</b>
<div class="fila"><div><label>Desde</label><input type="date" id="desde" min="${ANIO_VAC}-01-01" max="${ANIO_VAC}-12-31"></div><div><label>Hasta</label><input type="date" id="hasta" min="${ANIO_VAC}-01-01" max="${ANIO_VAC}-12-31"></div></div>
<label>Comentario (opcional)</label><textarea id="nota" rows="2" maxlength="500"></textarea>
<div class="calc" id="calc"></div><div id="avisos"></div>
<button id="enviar" disabled>Enviar solicitud</button><div id="msg"></div></div>
<div class="card"><b>Mis solicitudes</b><div id="lista"><div style="color:#64748b;font-size:14px;padding-top:6px">Todavía no has pedido días.</div></div></div>
<div class="card"><b>Calendario ${ANIO_VAC}</b><div class="ley" style="margin-top:8px"><span><i style="background:#c0392b"></i>Festivo</span><span><i style="background:#e8a33d"></i>Vacaciones obligatorias</span><span><i style="background:#16a34a"></i>Tus vacaciones aprobadas</span><span><i style="background:#fde68a"></i>Pendientes</span></div><div class="meses" id="meses"></div></div>
</div>
<script>
const TOKEN = ${JSON.stringify(token)};
const FEST = ${JSON.stringify(cal.festivos)};
const OBLIG = ${JSON.stringify(cal.obligatorias)};
const Y = ${ANIO_VAC};
let datos = null;
const iso = d => d.toISOString().slice(0, 10);
const fc = s => s.split("-").reverse().join("/");
const HOY = new Date().toLocaleDateString("en-CA");
// Copia de saldoVac() del servidor.
function saldo(dias) {
  const ant = Math.max(0, Number(datos.diasAnterior) || 0), lim = ant ? datos.limiteAnterior || "" : "";
  const antUsados = Math.min(ant, dias.filter(d => !lim || d <= lim).length);
  const delAnio = dias.length - antUsados, antDisp = lim && HOY > lim ? antUsados : ant;
  return { ant, lim, antUsados, antQuedan: antDisp - antUsados, antCaducados: ant - antDisp, delAnio, total: datos.diasElegir + antDisp, quedan: datos.diasElegir + antDisp - dias.length, valido: delAnio <= datos.diasElegir };
}
function laborables(a, b) { const out = []; if (!a || !b || b < a) return out; for (let d = new Date(a + "T12:00:00Z"); iso(d) <= b; d.setUTCDate(d.getUTCDate() + 1)) { const s = iso(d), w = d.getUTCDay(); if (w && w !== 6 && !FEST[s] && !OBLIG.includes(s)) out.push(s); } return out; }
async function cargar() {
  const r = await fetch("/api/vac/" + TOKEN, { cache: "no-store" }).then(x => x.json()).catch(() => null);
  if (!r || !r.ok) { document.body.innerHTML = '<div class="wrap"><div class="card">Este enlace ya no funciona. Pide uno nuevo a Jennifer.</div></div>'; return; }
  datos = r; pintar();
}
function pintar() {
  document.getElementById("hola").textContent = (datos.empresa ? datos.empresa + " · " : "") + "Hola, " + datos.nombre + ". Pide aquí tus vacaciones, permisos y cualquier otra solicitud; Jennifer te la aprueba.";
  const sv = saldo(datos.diasVac || []);
  document.getElementById("s-total").textContent = sv.total;
  document.getElementById("s-usados").textContent = datos.usados;
  document.getElementById("s-quedan").textContent = sv.quedan;
  const sa = document.getElementById("s-ant");
  sa.style.display = sv.ant ? "block" : "none";
  if (sv.ant) sa.innerHTML = "Incluye <b>" + sv.ant + " día" + (sv.ant === 1 ? "" : "s") + " pendiente" + (sv.ant === 1 ? "" : "s") + " de " + (Y - 1) + "</b>"
    + (sv.lim ? ", que tienes que coger como muy tarde el <b>" + fc(sv.lim) + "</b>" : "") + ". "
    + (sv.antCaducados ? "Caducaron " + sv.antCaducados + " sin coger." : sv.antQuedan ? "Te queda" + (sv.antQuedan === 1 ? " 1" : "n " + sv.antQuedan) + " por pedir." : "Ya los tienes todos pedidos.");
  const L = datos.solicitudes.slice().sort((a, b) => b.creado.localeCompare(a.creado));
  const txt = { pendiente: "Pendiente", aprobada: "Aprobada", rechazada: "Rechazada", cancelada: "Cancelada" };
  if (L.length) document.getElementById("lista").innerHTML = L.map(s => {
    const med = s.tipo === "medico";
    const cab = med ? '🩺 <b>Asistencia sanitaria</b> · ' + fc(s.desde) + ' · ' + s.horaDesde + '–' + s.horaHasta + (s.paraQuien === "hijo" ? " (hijo/a)" : "")
      : s.tipo === "otra" ? '✏️ <b>' + fc(s.desde) + '</b>' + (s.horaDesde || s.horaHasta ? ' · ' + (s.horaDesde || "") + (s.horaHasta ? "–" + s.horaHasta : "") : "") + '<div style="font-size:13px">' + esc(s.nota) + '</div>'
      : '<b>' + fc(s.desde) + (s.hasta !== s.desde ? " – " + fc(s.hasta) : "") + '</b> · ' + s.dias.length + ' día' + (s.dias.length === 1 ? "" : "s");
    const just = !med || s.estado === "rechazada" || s.estado === "cancelada" ? ""
      : s.justificante ? '<div class="just">📎 Justificante entregado ✔ (' + esc(s.justificante) + ')</div>'
      : '<div class="just falta">⚠ Falta el justificante del médico</div><label class="subir" style="display:inline-block;color:#fff;border-radius:9px;cursor:pointer">📎 Subir justificante (foto o PDF)<input type="file" accept="image/*,application/pdf" data-subir="' + s.id + '" style="display:none"></label>';
    return '<div class="sol"><div>' + cab
      + (s.motivo ? '<div style="font-size:12px;color:#64748b">Jennifer: ' + esc(s.motivo) + '</div>' : "") + just
      + (s.estado === "pendiente" ? '<div><button class="mini" data-cancelar="' + s.id + '">Cancelar solicitud</button></div>' : "") + '</div><span class="est ' + s.estado + '">' + txt[s.estado] + '</span></div>';
  }).join("");
  const apr = new Set(), pen = new Set();
  datos.solicitudes.filter(s => s.tipo !== "medico").forEach(s => s.dias.forEach(d => (s.estado === "aprobada" ? apr : s.estado === "pendiente" ? pen : new Set()).add(d)));
  const M = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  let h = "";
  for (let m = 0; m < 12; m++) {
    const off = (new Date(Date.UTC(Y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(Y, m + 1, 0)).getUTCDate();
    let c = "<tr>" + "<td></td>".repeat(off);
    for (let d = 1; d <= n; d++) { const s = Y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"), w = new Date(s + "T12:00:00Z").getUTCDay();
      const cl = FEST[s] ? "f" : OBLIG.includes(s) ? "o" : apr.has(s) ? "a" : pen.has(s) ? "p" : (w === 0 || w === 6) ? "w" : "";
      c += '<td class="' + cl + '"' + (FEST[s] ? ' title="' + FEST[s] + '"' : "") + '>' + d + '</td>'; if ((off + d) % 7 === 0 && d < n) c += "</tr><tr>"; }
    h += '<div class="mes"><h3>' + M[m] + '</h3><table><tr><th>L</th><th>M</th><th>X</th><th>J</th><th>V</th><th>S</th><th>D</th></tr>' + c + '</tr></table></div>';
  }
  document.getElementById("meses").innerHTML = h;
  calc();
}
function esc(t) { return String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function calc() {
  const a = document.getElementById("desde").value, b = document.getElementById("hasta").value || a;
  const btn = document.getElementById("enviar"), el = document.getElementById("calc"), av = document.getElementById("avisos");
  av.innerHTML = ""; btn.disabled = true;
  if (!a) { el.textContent = ""; return; }
  if (b < a) { el.innerHTML = '<span class="err">La fecha "hasta" es anterior a "desde".</span>'; return; }
  const nuevos = laborables(a, b), n = nuevos.length;
  if (!n) { el.innerHTML = '<span class="err">En esas fechas no hay ningún día laborable que gastar.</span>'; return; }
  const antes = saldo(datos.diasVac || []), sv = saldo((datos.diasVac || []).concat(nuevos));
  el.innerHTML = "Gastas <b>" + n + "</b> día" + (n === 1 ? "" : "s") + " laborable" + (n === 1 ? "" : "s")
    + (sv.antUsados > antes.antUsados ? " (" + (sv.antUsados - antes.antUsados) + " de " + (Y - 1) + ")" : "") + ". Te quedarían <b>" + sv.quedan + "</b>.";
  if (!sv.valido) {
    el.innerHTML += '<div class="err">' + (sv.ant && sv.lim && sv.antQuedan > 0 && nuevos.some(d => d > sv.lim)
      ? "Los días de " + (Y - 1) + " hay que cogerlos como muy tarde el " + fc(sv.lim) + ". Para fechas posteriores no te quedan días suficientes."
      : "No te quedan días suficientes.") + '</div>';
    return;
  }
  btn.disabled = false;
}
document.getElementById("desde").addEventListener("change", e => { const h = document.getElementById("hasta"); if (!h.value || h.value < e.target.value) h.value = e.target.value; calc(); });
document.getElementById("hasta").addEventListener("change", calc);
document.getElementById("enviar").addEventListener("click", async () => {
  const btn = document.getElementById("enviar"), msg = document.getElementById("msg");
  btn.disabled = true; msg.innerHTML = "";
  const a = document.getElementById("desde").value, b = document.getElementById("hasta").value || a;
  const r = await fetch("/api/vac/" + TOKEN + "/solicitar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ desde: a, hasta: b, nota: document.getElementById("nota").value }) }).then(x => x.json()).catch(() => null);
  if (!r || !r.ok) { msg.innerHTML = '<div class="err">' + ((r && r.error) || "No se pudo enviar. Inténtalo otra vez.") + '</div>'; btn.disabled = false; return; }
  msg.innerHTML = '<div class="okmsg">✔ Solicitud enviada. Jennifer la revisará y aquí verás si está aprobada.</div>';
  document.getElementById("desde").value = ""; document.getElementById("hasta").value = ""; document.getElementById("nota").value = "";
  datos = r.datos; pintar();
});
// Pestañas Vacaciones / Médico.
document.getElementById("tipo-sol").addEventListener("change", e => {
  ["vac", "med", "otra"].forEach(k => { document.getElementById("card-" + k).style.display = k === e.target.value ? "block" : "none"; });
});
document.getElementById("o-enviar").addEventListener("click", async () => {
  const btn = document.getElementById("o-enviar"), msg = document.getElementById("o-msg");
  const nota = document.getElementById("o-nota").value.trim(), fecha = document.getElementById("o-fecha").value, hd = document.getElementById("o-desde").value, hh = document.getElementById("o-hasta").value;
  msg.innerHTML = "";
  if (!nota) { msg.innerHTML = '<div class="err">Escribe qué necesitas.</div>'; return; }
  if (!fecha) { msg.innerHTML = '<div class="err">Elige el día.</div>'; return; }
  if (hd && hh && hh <= hd) { msg.innerHTML = '<div class="err">Revisa las horas.</div>'; return; }
  btn.disabled = true;
  const r = await fetch("/api/vac/" + TOKEN + "/solicitar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tipo: "otra", desde: fecha, horaDesde: hd, horaHasta: hh, nota }) }).then(x => x.json()).catch(() => null);
  btn.disabled = false;
  if (!r || !r.ok) { msg.innerHTML = '<div class="err">' + ((r && r.error) || "No se pudo enviar. Inténtalo otra vez.") + '</div>'; return; }
  msg.innerHTML = '<div class="okmsg">✔ Solicitud enviada. Jennifer la revisará y aquí verás la respuesta.</div>';
  document.getElementById("o-nota").value = ""; document.getElementById("o-fecha").value = ""; document.getElementById("o-desde").value = ""; document.getElementById("o-hasta").value = "";
  datos = r.datos; pintar();
});
document.getElementById("m-enviar").addEventListener("click", async () => {
  const btn = document.getElementById("m-enviar"), msg = document.getElementById("m-msg");
  const fecha = document.getElementById("m-fecha").value, hd = document.getElementById("m-desde").value, hh = document.getElementById("m-hasta").value;
  msg.innerHTML = "";
  if (!fecha) { msg.innerHTML = '<div class="err">Elige el día.</div>'; return; }
  if (!hd || !hh || hh <= hd) { msg.innerHTML = '<div class="err">Revisa las horas.</div>'; return; }
  btn.disabled = true;
  const quien = document.querySelector('input[name="quien"]:checked').value;
  const r = await fetch("/api/vac/" + TOKEN + "/solicitar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tipo: "medico", desde: fecha, horaDesde: hd, horaHasta: hh, paraQuien: quien, nota: document.getElementById("m-nota").value }) }).then(x => x.json()).catch(() => null);
  btn.disabled = false;
  if (!r || !r.ok) { msg.innerHTML = '<div class="err">' + ((r && r.error) || "No se pudo enviar. Inténtalo otra vez.") + '</div>'; return; }
  msg.innerHTML = '<div class="okmsg">✔ Solicitud enviada. Recuerda subir aquí el justificante del médico esa misma tarde o al día siguiente.</div>';
  document.getElementById("m-fecha").value = ""; document.getElementById("m-nota").value = "";
  datos = r.datos; pintar();
});
// Subir el justificante (foto o PDF, hasta 10 MB).
document.getElementById("lista").addEventListener("change", async e => {
  const id = e.target.dataset && e.target.dataset.subir; if (!id) return;
  const f = e.target.files[0]; if (!f) return;
  const lab = e.target.parentNode;
  if (f.size > 10 * 1024 * 1024) { alert("El archivo es demasiado grande (máximo 10 MB)."); return; }
  lab.firstChild.textContent = "Subiendo…";
  const r = await fetch("/api/vac/" + TOKEN + "/justificante?id=" + encodeURIComponent(id) + "&nombre=" + encodeURIComponent(f.name), { method: "POST", headers: { "content-type": f.type || "application/octet-stream" }, body: f }).then(x => x.json()).catch(() => null);
  if (!r || !r.ok) { lab.firstChild.textContent = "📎 Subir justificante (foto o PDF)"; alert((r && r.error) || "No se pudo subir. Inténtalo otra vez."); return; }
  datos = r.datos; pintar();
});
// Fichaje (2026-12-02): solo desde ordenadores autorizados; no se puede cambiar.
const FT = { entrada: "Entrada", "salida-comida": "Salida a comer", "vuelta-comida": "Vuelta de comer", salida: "Salida" };
const FC = { entrada: "#16a34a", "salida-comida": "#d97706", "vuelta-comida": "#2563eb", salida: "#b91c1c" };
let fich = null;
function reloj() { document.getElementById("f-reloj").textContent = new Date().toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }); }
async function cargarFichaje() {
  const r = await fetch("/api/vac/" + TOKEN + "/fichaje", { cache: "no-store" }).then(x => x.json()).catch(() => null);
  if (!r || !r.ok || !r.ficha) return;
  fich = r; document.getElementById("card-fich").style.display = "block"; reloj(); pintarFichaje();
}
function pintarFichaje() {
  const r = fich, hm = m => Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
  document.getElementById("f-hoy").innerHTML = r.hoy.length
    ? r.hoy.map(x => '<div>✔ ' + FT[x.tipo] + ': <b>' + x.hora.slice(0, 5) + '</b></div>').join("") + (r.minutos ? '<div style="color:#64748b;font-size:13px;margin-top:4px">Llevas ' + hm(r.minutos) + ' trabajadas hoy.</div>' : "")
    : '<div style="color:#64748b">Todavía no has fichado hoy.</div>';
  const viernes = new Date(r.fecha + "T12:00:00Z").getUTCDay() === 5;
  const sig = r.siguientes.filter(t => !((viernes || r.comida === false) && t === "salida-comida"));
  document.getElementById("f-botones").innerHTML = !r.equipo
    ? '<div class="aviso" style="margin-top:10px">Este ordenador no está autorizado para fichar. Ficha desde tu ordenador de la nave.</div>'
    : '<div class="fila">' + sig.map(t => '<div><button data-fichar="' + t + '" style="background:' + FC[t] + ';font-size:17px;padding:14px">' + FT[t] + '</button></div>').join("") + '</div>';
}
document.getElementById("f-botones").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || !b.dataset.fichar) return;
  const msg = document.getElementById("f-msg");
  if (b.dataset.armado !== "1") {
    document.querySelectorAll("#f-botones button").forEach(x => { x.dataset.armado = ""; x.textContent = FT[x.dataset.fichar]; });
    b.dataset.armado = "1"; b.textContent = "¿Fichar " + FT[b.dataset.fichar].toUpperCase() + "? Pulsa otra vez";
    setTimeout(() => { if (b.dataset.armado === "1") { b.dataset.armado = ""; b.textContent = FT[b.dataset.fichar]; } }, 6000);
    return;
  }
  b.disabled = true; msg.innerHTML = "";
  const r = await fetch("/api/vac/" + TOKEN + "/fichar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tipo: b.dataset.fichar }) }).then(x => x.json()).catch(() => null);
  if (!r || !r.ok) { msg.innerHTML = '<div class="err">' + ((r && r.error) || "No se pudo fichar. Inténtalo otra vez.") + '</div>'; b.disabled = false; b.dataset.armado = ""; b.textContent = FT[b.dataset.fichar]; return; }
  msg.innerHTML = '<div class="okmsg">✔ ' + FT[r.tipo] + ' fichada a las ' + r.hora.slice(0, 5) + '.</div>';
  await cargarFichaje();
});
setInterval(() => { if (fich) reloj(); }, 15000);
cargarFichaje();
document.getElementById("lista").addEventListener("click", async e => {
  const id = e.target.dataset && e.target.dataset.cancelar; if (!id) return;
  e.target.disabled = true;
  const r = await fetch("/api/vac/" + TOKEN + "/cancelar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).then(x => x.json()).catch(() => null);
  if (r && r.ok) { datos = r.datos; pintar(); } else e.target.disabled = false;
});
cargar();
</script></body></html>`;
}
