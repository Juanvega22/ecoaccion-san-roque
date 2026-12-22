/* ============================================================
SITIO: la parte «viva» de la página (todo lo fijo ya viene escrito en index.html).
   Orden de este archivo:
     1. Estado de la persona: calificaciones, planeta, tutoriales practicados
     2. Cabecera, vista de equipo y cuentas (entrar, crear, cerrar sesión, mi cuenta)
     3. Buscador de residuos y datos curiosos
     4. Micro-talleres (candados, evaluación, planeta en vivo)
     5. Tutoriales de Reutiliza
     6. Comunidad: fotos y reseñas
     7. Impacto y ranking
     8. Avisos del equipo, scroll, texto grande y arranque
   Todo se comunica con la nube a través de Nube.xxx() (js/nube.js).
   ============================================================ */

/* ---------- 1. ESTADO DE LA PERSONA ---------- */
const PUNTOS_TUT = 15; // puntos por tutorial practicado (solo en este dispositivo)
const SALUD_TUT = 3; // % que suma cada tutorial practicado al planeta…
const SALUD_TUT_MAX = 15; // …hasta este tope
const ESTADOS = [
  { min: 0, max: 29, nombre: "Crítico / Descuidado", barra: "bg-red-500", txt: "text-red-700", msg: "Tu planeta pide ayuda. Cada respuesta correcta lo empieza a sanar." },
  { min: 30, max: 59, nombre: "En Recuperación", barra: "bg-amberEco", txt: "text-amber-700", msg: "Tu planeta se está recuperando. ¡Sigue aprendiendo!" },
  { min: 60, max: 84, nombre: "Ambiente Saludable", barra: "bg-emerald-500", txt: "text-emerald-700", msg: "Tu planeta está sano y verde. Gracias por cuidar el barrio." },
  { min: 85, max: 100, nombre: "Planeta Equilibrado", barra: "bg-sky-500", txt: "text-sky-700", msg: "¡Planeta en equilibrio! Eres un guardián del barrio." },
];
const estadoDe = (h) => ESTADOS.find((e) => h >= e.min && h <= e.max) || ESTADOS[1];
const NIVELES = [
  [0, "Semilla"],
  [5, "Brote Verde"],
  [12, "Guardián de San Roque"],
  [TW.length, "Guardián Máster"],
];
const nivelDe = (hechos) => NIVELES.filter((n) => hechos >= n[0]).pop()[1];
const contribDe = (ok, total) => ok * 1.2 - (total - ok) * 0.8; // lo que un intento suma (o resta) al planeta
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const num1 = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",");

let NOTAS = [], // calificaciones de la cuenta (nube)
  PROG = {}, // por taller: { best, att, ok, total, contrib }
  PRAC = new Set(), // tutoriales practicados "mat:i" (solo este dispositivo)
  SAL_BASE = 50, // salud sin tope (sin clamp)
  DELTA = 0; // cuánto cambió el planeta con el último taller

const claveU = (k) => k + "_" + (U() ? U().usuario : "anon");
function calcularProgreso() {
  PROG = {};
  NOTAS.forEach((n) => {
    const total = +n.total || 5,
      ok = +n.correctas || 0,
      c = contribDe(ok, total),
      q = PROG[n.taller] || { best: 0, att: 0, ok: 0, total, contrib: -99 };
    q.att++;
    q.best = Math.max(q.best, +n.puntaje || 0);
    if (c > q.contrib) {
      q.contrib = c;
      q.ok = ok;
      q.total = total;
    }
    PROG[n.taller] = q;
  });
  PRAC = new Set(U() ? Nube.lsGet(claveU("eco_prac"), []) : []);
  const sumaT = Object.values(PROG).reduce((s, q) => s + q.contrib, 0);
  SAL_BASE = 50 + sumaT + Math.min(SALUD_TUT_MAX, PRAC.size * SALUD_TUT);
  SALUD = clamp(Math.round(SAL_BASE));
}
const hechosT = () => Object.keys(PROG).length;
const puntosT = () => Object.values(PROG).reduce((s, q) => s + q.best, 0);
const hecho = (i) => !!PROG[i];
const desbloqueado = (i) => i == 0 || hecho(i - 1);

async function cargarNotas() {
  NOTAS = [];
  if (U()) {
    try {
      NOTAS = await Nube.cuenta.notas();
    } catch (e) {
      toast("No pude cargar tus calificaciones: " + e.message);
    }
  }
  calcularProgreso();
  DELTA = U() ? Nube.lsGet(claveU("eco_delta"), 0) : 0;
}

/* ---------- 2. CABECERA, VISTA DE EQUIPO Y CUENTAS ---------- */
let PEND = -1,
  avisoTimer = null,
  TITULO0 = document.title,
  DESPUES = null; // acción que se retoma cuando la persona termina de entrar

function pintarCabecera() {
  const p = U();
  $("#btn-entrar").classList.toggle("hidden", !!p);
  const b = $("#barra-usuario");
  b.classList.toggle("hidden", !p);
  b.classList.toggle("flex", !!p);
  if (p) {
    $("#chip-nombre").textContent = p.nombre || p.usuario;
    $("#chip-pct").textContent = SALUD + "%";
    $("#chip-pct").className = "px-2 py-0.5 rounded-full text-xs font-extrabold max-[440px]:hidden " + (esDelEquipo() ? "hidden" : "bg-sage text-forest");
    const n = Math.max(PEND, 0),
      camp = $("#chip-camp");
    camp.classList.toggle("hidden", !(esDelEquipo() && n > 0));
    $("#chip-n").textContent = n;
    $("#chip-usuario").setAttribute("aria-label", `Mi cuenta: ${p.nombre || p.usuario}`);
  }
  // con la sesión abierta el encabezado necesita más espacio: el menú se muestra completo solo en pantallas muy anchas
  const ancho = !!p;
  $("#nav-principal").classList.toggle("xl:flex", !ancho);
  $("#nav-principal").classList.toggle("2xl:flex", ancho);
  $("#btn-menu").classList.toggle("xl:hidden", !ancho);
  $("#btn-menu").classList.toggle("2xl:hidden", ancho);
  $("#menu-movil").classList.toggle("xl:hidden", !ancho);
  $("#menu-movil").classList.toggle("2xl:hidden", ancho);
  document.title = PEND > 0 && esStaff() ? `(${PEND}) ${TITULO0}` : TITULO0;
}
const pintarChip = pintarCabecera; // nombre que usa admin.js

function aplicarVista() {
  const eq = esDelEquipo(),
    panel = eq && Nube.modoEquipo();
  $("#vista-sitio").classList.toggle("hidden", panel);
  $("#vista-panel").classList.toggle("hidden", !panel);
  $("#team-bar").classList.toggle("hidden", !eq);
  $("#nav-inferior").classList.toggle("hidden", panel);
  document.body.classList.toggle("pb-nav", !panel);
  $$('header nav[aria-label="Navegación principal"], #btn-menu, #menu-movil').forEach((e) => e.classList.toggle("!hidden", panel));
  if (eq) {
    $("#team-label").textContent = `${U().nombre || U().usuario} · ${ROLES[U().rol]}`;
    $("#team-toggle-t").textContent = panel ? "Ver sitio como vecino" : "Volver a Mi Panel";
  }
  if (panel) {
    $("#panel-titulo").textContent = U().rol == "master_admin" ? "Panel del administrador máster" : "Panel del administrador";
    admRender();
  }
}

async function sesionCambio() {
  await cargarNotas();
  pintarCabecera();
  aplicarVista();
  pintarTalleres();
  pintarPlaneta();
  pintarPracticados();
  cargarRanking();
  iniciarAvisos();
}

/* ---- Entrar / crear cuenta ---- */
const PAL1 = ["verde", "azul", "sol", "luna", "rio", "monte", "brisa", "trebol", "cielo", "tierra"];
const PAL2 = ["colibri", "ceiba", "iguana", "mariposa", "jaguar", "garza", "palma", "ranita", "tucan", "lombriz"];
const alea = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const limpiarUsuario = (t) => String(t).trim().toLowerCase();
const usuarioValido = (u) => /^[a-z0-9_]{3,20}$/.test(u);
let CTAB = "entrar",
  CEQUIPO = false;
const campo = "w-full min-h-[52px] px-4 rounded-xl bg-warmwhite border border-borderEco text-base text-ink placeholder:text-slate-400 focus:outline-none focus:border-emeraldEco focus:ring-2 focus:ring-emeraldEco/20";

function abrirLogin(tab, motivo, equipo) {
  CTAB = tab || "entrar";
  CEQUIPO = !!equipo;
  const crear = CTAB == "crear";
  abrirModal(
    modalTitulo(CEQUIPO ? "Acceso del equipo" : crear ? "Crea tu cuenta" : "Ingresa a tu cuenta", motivo || (CEQUIPO ? "Solo para el equipo de Cartonet: tu cuenta debe tener rol de administrador." : "Con tu cuenta guardas tus calificaciones, cuidas tu planeta y subes tu foto. Sin correo, solo usuario y contraseña.")) +
      (CEQUIPO
        ? ""
        : `<div class="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-sage mb-4" role="tablist"><button type="button" role="tab" aria-selected="${!crear}" data-act="tab-cuenta" data-t="entrar" class="min-h-[44px] rounded-xl text-sm font-bold ${crear ? "text-forest" : "bg-white text-forest shadow-card"}">Ingresar</button><button type="button" role="tab" aria-selected="${crear}" data-act="tab-cuenta" data-t="crear" class="min-h-[44px] rounded-xl text-sm font-bold ${crear ? "bg-white text-forest shadow-card" : "text-forest"}">Crear cuenta</button></div>`) +
      avisoDemo() +
      `<form id="cform" novalidate class="space-y-3">
${crear ? `<button type="button" data-act="generar-cuenta" class="w-full min-h-[48px] rounded-xl bg-amber-50 border border-amberEco/40 text-amber-900 font-bold text-sm hover:bg-amber-100">Generar usuario y contraseña por mí</button>` : ""}
${crear ? `<div><label for="cn" class="block text-sm font-bold text-forest mb-1">Tu nombre o apodo</label><input id="cn" maxlength="30" autocomplete="nickname" class="${campo}" placeholder="Así te verán en el ranking"></div>` : ""}
<div><label for="cu" class="block text-sm font-bold text-forest mb-1">Usuario</label><input id="cu" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" class="${campo}" placeholder="ej.: maria_p"></div>
<div><label for="cp" class="block text-sm font-bold text-forest mb-1">Contraseña</label><div class="flex gap-2"><input id="cp" type="password" autocomplete="${crear ? "new-password" : "current-password"}" class="${campo}" placeholder="${crear ? "mínimo 8 caracteres" : "tu contraseña"}"><button type="button" data-act="ver-clave" class="shrink-0 min-h-[52px] px-4 rounded-xl border border-borderEco bg-white text-forest text-sm font-bold hover:bg-sage">Ver</button></div></div>
${crear ? `<label class="flex gap-3 items-start text-sm text-slateEco"><input type="checkbox" id="cok" class="mt-0.5 w-6 h-6 shrink-0 accent-emerald-700"><span>Acepto que se guarden mi usuario, mi nombre o apodo, mis calificaciones y lo que yo suba (reseñas y fotos). No se guardan datos personales.</span></label>` : ""}
<button id="cbtn" type="submit" class="w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold transition-colors">${crear ? "Crear mi cuenta" : "Ingresar"}</button>
<div id="cmsg" role="status" aria-live="polite"></div></form>
${Nube.modo == "demo" ? `<p class="mt-3 text-xs text-slateEco">Modo de prueba: para ver los paneles del equipo entra con el usuario <b>jesus</b> o <b>duvan</b> (contraseña <b>demo</b>).</p>` : ""}
${!crear && !CEQUIPO ? `<p class="mt-3 text-xs text-slateEco"><b class="text-forest">¿Olvidaste tu contraseña?</b> No se recupera por correo: pídele al equipo de ECOACCIÓN que te asigne una nueva (escribe a cartonet195@gmail.com con tu usuario) y la cambias al entrar.</p>` : ""}
${crear ? `<p class="mt-3 text-xs text-slateEco">Anota tu usuario y contraseña (o toma captura de pantalla): no hay forma de recuperarlas por correo.</p>` : ""}
${CEQUIPO ? `<button type="button" data-act="entrar" class="mt-4 w-full min-h-[44px] rounded-xl border border-borderEco bg-white text-forest text-sm font-bold hover:bg-sage">← Volver al ingreso de vecinos</button>` : ""}`,
  );
  setTimeout(() => ($(crear ? "#cn" : "#cu") || {}).focus?.(), 60);
  $("#cform").addEventListener("submit", enviarCuenta);
}
function generarCuenta() {
  const u = `${PAL1[alea(10)]}_${PAL2[alea(10)]}_${100 + alea(900)}`,
    A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 10; i++) c += A[alea(A.length)];
  $("#cu").value = u;
  $("#cp").value = c;
  $("#cp").type = "text";
  if (!$("#cn").value.trim()) $("#cn").value = "Vecino " + u.split("_")[2];
  msg("cmsg", "Listo. Anota tu usuario y contraseña (o toma una captura): no hay forma de recuperarlas por correo.", true);
}
async function enviarCuenta(ev) {
  ev.preventDefault();
  const crear = CTAB == "crear",
    usuario = limpiarUsuario($("#cu").value),
    clave = $("#cp").value,
    nombre = crear ? $("#cn").value.trim() : "";
  if (!usuarioValido(usuario)) return msg("cmsg", "El usuario debe tener de 3 a 20 letras minúsculas, números o guion bajo (sin espacios ni tildes).", false);
  if (!clave) return msg("cmsg", "Escribe tu contraseña.", false);
  if (crear) {
    if (clave.length < 8) return msg("cmsg", "La contraseña debe tener mínimo 8 caracteres.", false);
    if (nombre.length < 2) return msg("cmsg", "Escribe un nombre o apodo (mínimo 2 letras). Es el que verán en el ranking, tus reseñas y fotos.", false);
    if (!$("#cok").checked) return msg("cmsg", "Marca la casilla para poder crear la cuenta.", false);
  }
  ocupado("cbtn", true, crear ? "Creando…" : "Entrando…");
  try {
    if (crear) {
      await Nube.cuenta.registrar({ usuario, clave, nombre });
      Nube.ponerModo("usuario");
    } else {
      await Nube.cuenta.entrar(usuario, clave);
      const rol = (U() || {}).rol,
        eq = rol == "master_admin" || rol == "sub_admin";
      if (CEQUIPO && !eq) {
        Nube.cuenta.salir();
        throw new Error("Esta cuenta no es del equipo. Usa «Ingresar» normal para entrar con ella.");
      }
      Nube.ponerModo(eq ? "admin" : "usuario"); // el equipo entra directo a su panel
    }
    cerrarModal();
    await sesionCambio();
    const p = U();
    toast(esDelEquipo() ? `Bienvenido al panel, ${p.nombre || p.usuario}.` : `¡Hola, ${p.nombre || p.usuario}! Ya puedes hacer los micro-talleres.`);
    const d = DESPUES;
    DESPUES = null;
    if (d && !esDelEquipo()) setTimeout(d, 250);
    if (esDelEquipo()) scrollTo(0, 0);
  } catch (e) {
    msg("cmsg", e.message, false);
    ocupado("cbtn", false, crear ? "Crear mi cuenta" : "Ingresar");
  }
}
function pedirIngreso(motivo, despues) {
  DESPUES = despues || null;
  abrirLogin("entrar", motivo);
}
function salir() {
  Nube.cuenta.salir();
  DESPUES = null;
  cerrarModal();
  sesionCambio().then(() => {
    toast("Cerraste sesión. Otra persona ya puede entrar con su cuenta.");
    scrollTo({ top: 0 });
  });
}

/* ---- Mi cuenta (modal) ---- */
async function abrirMiCuenta() {
  const p = U();
  if (!p) return abrirLogin("entrar");
  const eq = esDelEquipo(),
    est = estadoDe(SALUD);
  const filas = Object.keys(PROG)
    .map(Number)
    .sort((a, b) => a - b)
    .map((i) => `<tr class="border-t border-borderEco"><td class="py-2 pr-2 text-sm text-ink">${i + 1}. ${esc(TW[i][0])}</td><td class="py-2 text-right font-bold text-forest whitespace-nowrap">${PROG[i].best}%</td><td class="py-2 pl-3 text-right text-xs text-slateEco whitespace-nowrap">${PROG[i].att} int.</td></tr>`)
    .join("");
  abrirModal(
    modalTitulo(esc(p.nombre || p.usuario), `@${esc(p.usuario)} · ${ROLES[p.rol] || p.rol}`) +
      (eq
        ? `<div class="rounded-2xl bg-sage p-4 mb-4"><p class="text-sm text-forest font-semibold">${esStaff() ? "Estás en tu panel de administración." : "Estás viendo el sitio como un vecino."}</p><p class="text-sm text-slateEco mt-1" id="cpend">${PEND > 0 ? `Tienes ${PEND} cosa${PEND > 1 ? "s" : ""} por aprobar.` : "No hay nada pendiente por aprobar."}</p></div>`
        : `<div class="grid grid-cols-3 gap-2 mb-4 text-center"><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${SALUD}%</p><p class="text-[11px] font-semibold text-slateEco">Tu planeta</p></div><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${hechosT()}/${TW.length}</p><p class="text-[11px] font-semibold text-slateEco">Talleres</p></div><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${puntosT() + PRAC.size * PUNTOS_TUT}</p><p class="text-[11px] font-semibold text-slateEco">Puntos</p></div></div>
<p class="text-sm text-slateEco mb-3"><b class="text-forest">${nivelDe(hechosT())}</b> · ${est.nombre} · ${PRAC.size} tutorial${PRAC.size == 1 ? "" : "es"} practicado${PRAC.size == 1 ? "" : "s"} (+${PUNTOS_TUT} pts c/u, en este dispositivo)</p>
${filas ? `<table class="w-full mb-4"><thead><tr class="text-left text-xs font-bold text-slateEco"><th class="pb-1">Micro-taller</th><th class="pb-1 text-right">Mejor nota</th><th></th></tr></thead><tbody>${filas}</tbody></table>` : `<p class="text-sm text-slateEco mb-4">Todavía no has hecho ningún micro-taller con esta cuenta.</p>`}`) +
      `<details class="rounded-2xl border border-borderEco mb-4"><summary class="min-h-[52px] px-4 flex items-center cursor-pointer font-bold text-forest list-none">Cambiar mi contraseña</summary><form id="fclave" class="px-4 pb-4 space-y-3" novalidate><div><label for="nc1" class="block text-sm font-bold text-forest mb-1">Contraseña nueva (mínimo 8 caracteres)</label><input id="nc1" type="password" autocomplete="new-password" class="${campo}"></div><div><label for="nc2" class="block text-sm font-bold text-forest mb-1">Repite la contraseña</label><input id="nc2" type="password" autocomplete="new-password" class="${campo}"></div><button id="ncb" type="submit" class="w-full min-h-[48px] rounded-xl bg-forest text-white font-bold">Guardar contraseña</button><div id="ncm" role="status"></div></form></details>
<button type="button" data-act="salir" class="w-full min-h-[52px] rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold inline-flex items-center justify-center gap-2">${ico("logout", "w-5 h-5")}Cerrar sesión</button>`,
  );
  $("#fclave").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const a = $("#nc1").value,
      b = $("#nc2").value;
    if (a.length < 8) return msg("ncm", "La contraseña debe tener al menos 8 caracteres.", false);
    if (a != b) return msg("ncm", "Las dos contraseñas no coinciden.", false);
    ocupado("ncb", true);
    try {
      await Nube.cuenta.cambiarClave(a);
      $("#nc1").value = $("#nc2").value = "";
      msg("ncm", "Contraseña cambiada. Úsala la próxima vez que entres.", true);
    } catch (e) {
      msg("ncm", /same|igual/i.test(e.message) ? "La contraseña nueva debe ser distinta a la actual." : e.message, false);
    }
    ocupado("ncb", false);
  });
}

/* ---------- 3. BUSCADOR DE RESIDUOS Y DATOS CURIOSOS ---------- */
function tarjetaResiduo(r, extra) {
  const b = RES_BOLSA[r[1]];
  return `<div class="rounded-2xl border-2 ${b.box} p-4 fade-in"><div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-black/10"><span class="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide border ${b.cls}">${ico("trash", "w-4 h-4")}${b.nombre} · ${b.sub}</span><span class="text-xs font-bold text-forest">${b.estado}</span></div><p class="font-display font-extrabold text-base text-forest mt-2.5">${esc(r[0])}</p><p class="text-sm text-ink mt-1 leading-relaxed">${esc(r[2])}</p>${extra || ""}</div>`;
}
function buscarResiduo(q) {
  const box = $("#residuo-res"),
    t = sinTilde(q.trim());
  $("#residuo-x").classList.toggle("hidden", !t);
  $("#residuo-x").classList.toggle("flex", !!t);
  if (t.length < 2) {
    box.innerHTML = `<p class="text-sm text-slateEco leading-relaxed">Escribe o toca un residuo y te digo <b>en qué bolsa va</b> y qué hacer con él.</p>`;
    return;
  }
  const palabras = t.split(/\s+/).filter((w) => w.length > 1);
  const punt = RES.map((r) => {
    const n = sinTilde(r[0]),
      todo = n + " " + r[3];
    let p = 0;
    if (n == t) p += 100;
    if (n.includes(t)) p += 50;
    if (todo.includes(t)) p += 20;
    palabras.forEach((w) => {
      if (n.includes(w)) p += 10;
      else if (todo.includes(w)) p += 5;
    });
    return [p, r];
  })
    .filter((x) => x[0] > 0)
    .sort((a, b) => b[0] - a[0]);
  if (!punt.length) {
    box.innerHTML = `<div class="rounded-2xl border-2 border-borderEco bg-warmwhite p-4 fade-in"><p class="font-display font-extrabold text-forest">No tengo «${esc(q.trim())}» en mi lista</p><p class="text-sm text-slateEco mt-1 leading-relaxed">Mira la guía de las tres bolsas más abajo o consulta a la empresa de aseo de tu municipio. Si está sucio o no sabes qué es, va a la bolsa negra y nunca al caño ni a la quema.</p></div>`;
    return;
  }
  const otros = punt.slice(1, 4).map((x) => `<button type="button" data-act="residuo" data-v="${esc(x[1][0])}" class="min-h-[44px] px-3 rounded-xl bg-white border border-borderEco text-sm font-semibold text-forest hover:bg-sage">${esc(x[1][0])}</button>`).join("");
  box.innerHTML = tarjetaResiduo(punt[0][1], otros ? `<p class="mt-3 text-xs font-semibold text-slateEco">También podrías estar buscando:</p><div class="mt-2 flex flex-wrap gap-2">${otros}</div>` : "") + `<p class="mt-3 text-xs text-slateEco">Es una guía general: confirma con la empresa de aseo de tu municipio.</p>`;
}
const DATOS = MAT_ORDEN.flatMap((k) => MAT[k].datos.map((d) => [k, d]));
let DATO_I = 0;
function otroDato() {
  DATO_I = (DATO_I + 1) % DATOS.length;
  const t = $("#dato-texto");
  t.classList.remove("fade-in");
  void t.offsetWidth;
  t.textContent = DATOS[DATO_I][1];
  t.classList.add("fade-in");
  $("#dato-mat").textContent = "Sobre: " + MAT[DATOS[DATO_I][0]].n;
}

/* ---------- 4. MICRO-TALLERES ---------- */
// Los micro-talleres van en listas desplegables de 5 en 5. Se abre la lista donde está el siguiente taller.
const GRUPO_T = 5;
let TG_ULT = -1;
function gruposTalleres() {
  const sig = Math.min(TW.length - 1, hechosT()),
    g = Math.floor(sig / GRUPO_T);
  $$("#talleres-lista .tgrupo").forEach((d) => {
    const n = +d.dataset.g,
      a = n * GRUPO_T,
      b = Math.min(TW.length, a + GRUPO_T);
    let hechos = 0;
    for (let i = a; i < b; i++) if (PROG[i]) hechos++;
    const est = $(".tg-est", d);
    if (est) est.textContent = hechos == b - a ? `Completados los ${b - a}` : `${hechos} de ${b - a} completados`;
    if (g != TG_ULT) d.open = n == g;
  });
  TG_ULT = g;
}
function pintarTalleres() {
  gruposTalleres();
  const p = U();
  TW.forEach((t, i) => {
    const c = $("#tc-" + i);
    if (!c) return;
    const q = PROG[i],
      libre = !!p && desbloqueado(i),
      num = $(".tc-num", c),
      est = $(".tc-est", c),
      ic = $(".tc-ico", c),
      barra = $(".tc-barra", c);
    c.classList.toggle("opacity-70", !libre && !!p);
    c.setAttribute("aria-label", `Micro-taller ${i + 1}: ${t[0]}. ${q ? "Completado" : libre ? "Disponible" : "Bloqueado"}`);
    num.className = "tc-num w-10 h-10 rounded-xl font-display font-extrabold flex items-center justify-center shrink-0 " + (q ? "bg-emeraldEco text-white" : libre ? "bg-forest text-white" : "bg-sage text-forest");
    if (q) {
      est.textContent = `Mejor nota: ${q.best}% · ${q.att} intento${q.att > 1 ? "s" : ""}`;
      barra.classList.remove("hidden");
      $("span", barra).style.width = q.best + "%";
      ic.innerHTML = ico("checkc", "w-6 h-6 text-emeraldEco");
    } else {
      barra.classList.add("hidden");
      est.textContent = !p ? "5 preguntas · con retroalimentación" : libre ? "Disponible · toca para empezar" : `Termina el taller ${i} para desbloquearlo`;
      ic.innerHTML = libre ? ico("play", "w-5 h-5 text-emeraldEco") : ico("lock", "w-5 h-5 text-slateEco");
    }
  });
  const av = $("#talleres-aviso");
  av.innerHTML = p
    ? ""
    : `<div class="rounded-2xl bg-amber-50 border border-amberEco/30 p-4 flex flex-wrap items-center justify-between gap-3"><p class="text-sm text-ink font-semibold flex items-center gap-2">${ico("lock", "w-5 h-5 text-amberEco")}Para hacer las evaluaciones y guardar tu progreso necesitas tu cuenta (gratis, sin correo).</p><span class="flex gap-2"><button type="button" data-act="entrar" class="min-h-[44px] px-4 rounded-xl bg-forest hover:bg-emeraldEco text-white text-sm font-bold">Ingresar</button><button type="button" data-act="crear" class="min-h-[44px] px-4 rounded-xl bg-white border border-borderEco text-forest text-sm font-bold hover:bg-sage">Crear cuenta</button></span></div>`;
}
function pintarPlaneta(altura) {
  const est = estadoDe(SALUD),
    p = U();
  const caja = $("#pl-caja");
  if (caja.dataset.h != SALUD || !$(".pl", caja)) {
    caja.innerHTML = planet();
    caja.dataset.h = SALUD;
  }
  $("#pl-estado").textContent = est.nombre;
  $("#pl-estado").className = "font-display font-extrabold text-xl " + est.txt;
  $("#pl-msg").textContent = p ? (hechosT() ? est.msg : "Haz tu primer micro-taller para empezar a cambiar tu planeta.") : "Ingresa y haz los micro-talleres para sanar tu planeta.";
  $("#pl-pct").textContent = SALUD + "%";
  const bar = $("#pl-barra");
  bar.className = "h-full rounded-full transition-all duration-700 " + est.barra;
  bar.style.width = SALUD + "%";
  bar.parentElement.setAttribute("aria-valuenow", SALUD);
  const fl = $("#pl-flecha");
  fl.innerHTML = !p || !DELTA ? "&nbsp;" : DELTA > 0 ? `<span class="text-emerald-700">▲ +${num1(DELTA)} en tu último taller</span>` : `<span class="text-red-700">▼ ${num1(DELTA)} en tu último taller</span>`;
  const nv = $("#pl-nivel");
  nv.classList.toggle("hidden", !p || esDelEquipo());
  nv.textContent = nivelDe(hechosT());
  $("#pl-aviso").innerHTML = !p
    ? `<div class="rounded-2xl bg-white border border-borderEco p-4"><p class="text-sm text-slateEco">Este es el planeta de ejemplo. <b class="text-forest">Ingresa</b> para tener el tuyo: cambia con cada respuesta.</p><button type="button" data-act="entrar" class="mt-3 w-full min-h-[48px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold text-sm">Ingresar o crear cuenta</button></div>`
    : `<div class="grid grid-cols-3 gap-2 text-center"><div class="rounded-xl bg-white border border-borderEco p-2.5"><p class="font-display font-extrabold text-lg text-forest">${hechosT()}/${TW.length}</p><p class="text-[11px] font-semibold text-slateEco">Talleres</p></div><div class="rounded-xl bg-white border border-borderEco p-2.5"><p class="font-display font-extrabold text-lg text-forest">${puntosT() + PRAC.size * PUNTOS_TUT}</p><p class="text-[11px] font-semibold text-slateEco">Puntos</p></div><div class="rounded-xl bg-white border border-borderEco p-2.5"><p class="font-display font-extrabold text-lg text-forest">${PRAC.size}</p><p class="text-[11px] font-semibold text-slateEco">Tutoriales</p></div></div><p class="mt-2 text-xs text-slateEco text-center">${nivelDe(hechosT())} · los tutoriales practicados se guardan en este dispositivo</p>`;
  pintarCabecera();
}

/* ---- La evaluación (ventana) ---- */
let Q = null; // { i, k, resp[], vivo }
function abrirTaller(i) {
  if (!U()) return pedirIngreso("Entra o crea tu cuenta para hacer la evaluación y guardar tu calificación.", () => abrirTaller(i));
  if (!desbloqueado(i)) return toast(`Primero termina el micro-taller ${i}: «${TW[i - 1][0]}».`);
  Q = { i, k: -1, resp: [], vivo: SAL_BASE };
  pintarTaller();
}
const barraVivo = (v) => {
  const e = estadoDe(clamp(Math.round(v)));
  return `<div class="rounded-2xl bg-sage p-3 mb-4"><div class="flex items-center justify-between text-xs font-bold text-forest mb-1.5"><span>Estado del planeta · ${e.nombre}</span><span id="q-pct">${clamp(Math.round(v))}%</span></div><div class="h-2.5 rounded-full bg-white overflow-hidden"><div id="q-barra" class="h-full rounded-full transition-all duration-500 ${e.barra}" style="width:${clamp(v)}%"></div></div></div>`;
};
function pintarTaller() {
  const { i, k, resp } = Q,
    t = TW[i],
    qs = t[2];
  let h = "";
  if (k < 0) {
    h = modalTitulo(`Micro-taller ${i + 1} de ${TW.length}`, esc(t[0])) + barraVivo(Q.vivo) + `<p class="text-sm text-ink leading-relaxed mb-5">${esc(t[1])}</p><p class="text-xs text-slateEco mb-4">${qs.length} preguntas. Cada acierto suma a tu planeta y cada error resta un poco: puedes repetir el taller las veces que quieras (cuenta tu mejor intento).</p><button type="button" data-act="q-empezar" class="w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">Iniciar evaluación</button>`;
  } else if (k < qs.length) {
    const c = qs[k],
      a = resp[k];
    h =
      modalTitulo(`Pregunta ${k + 1} de ${qs.length}`, esc(t[0])) +
      `<div class="h-2 rounded-full bg-borderEco overflow-hidden mb-4"><div class="h-full bg-emeraldEco transition-all" style="width:${(k * 100) / qs.length}%"></div></div>` +
      barraVivo(Q.vivo) +
      `<p class="font-display font-bold text-forest text-lg leading-snug mb-3">${esc(c[0])}</p><div class="space-y-2">${c[1]
        .map((o, n) => {
          const cls = a == null ? "bg-white border-borderEco hover:border-emeraldEco hover:bg-sage" : n == c[2] ? "bg-emerald-50 border-emeraldEco text-forest" : n == a ? "bg-red-50 border-red-400 text-red-900" : "bg-white border-borderEco opacity-60";
          return `<button type="button" ${a != null ? "disabled" : ""} data-act="q-resp" data-n="${n}" class="w-full text-left min-h-[52px] px-4 py-3 rounded-xl border-2 text-base font-medium transition-colors ${cls}">${esc(o)}</button>`;
        })
        .join("")}</div>` +
      (a != null
        ? `<div class="mt-4 rounded-2xl p-4 fade-in ${a == c[2] ? "bg-emerald-50 border border-emeraldEco/40" : "bg-amber-50 border border-amberEco/40"}" role="status"><p class="font-display font-extrabold ${a == c[2] ? "text-emerald-800" : "text-amber-800"}">${a == c[2] ? "¡Correcto! Tu planeta mejora: +1,2%" : "Casi. Tu planeta baja un poco: −0,8%"}</p><p class="text-sm text-ink mt-1 leading-relaxed">${esc(c[3])}</p></div><button type="button" data-act="q-sig" class="mt-4 w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">${k == qs.length - 1 ? "Ver resultados" : "Siguiente pregunta"}</button>`
        : "");
  } else {
    const ok = qs.filter((c, n) => resp[n] == c[2]).length,
      pc = Math.round((ok * 100) / qs.length),
      R_ = Q.res || {},
      sig = i < TW.length - 1;
    h =
      modalTitulo("Resultados", esc(t[0])) +
      `<div class="grid grid-cols-3 gap-2 text-center mb-4"><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${ok}</p><p class="text-xs font-semibold text-slateEco">Correctas</p></div><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${qs.length - ok}</p><p class="text-xs font-semibold text-slateEco">Incorrectas</p></div><div class="rounded-2xl bg-sage p-3"><p class="font-display font-extrabold text-2xl text-forest">${pc}%</p><p class="text-xs font-semibold text-slateEco">Calificación</p></div></div>
<p class="text-sm text-ink mb-3">${pc >= 80 ? "¡Excelente! Eres guardián del barrio." : pc >= 60 ? "¡Aprobado! Revisa los errores para mejorar." : "Buen intento. Lee de nuevo el contenido y vuelve a intentarlo: siempre puedes recuperar el planeta."}</p>
<div class="rounded-2xl border-2 border-emeraldEco/25 p-4 mb-4"><p class="text-xs font-extrabold uppercase tracking-wide text-emeraldEco">Tu planeta</p><div class="flex items-end justify-between mt-1"><p class="font-display font-extrabold text-xl text-forest">${R_.antes ?? "–"}% → ${R_.despues ?? SALUD}%</p><p class="text-sm font-bold ${(R_.cambio || 0) >= 0 ? "text-emerald-700" : "text-red-700"}">${(R_.cambio || 0) > 0 ? "▲ +" + num1(R_.cambio) : (R_.cambio || 0) < 0 ? "▼ " + num1(R_.cambio) : "sin cambios"}</p></div><p class="text-xs text-slateEco mt-1">${R_.mejor ? "Este fue tu mejor intento: el planeta mejoró." : R_.repite ? "Tu mejor intento anterior sigue contando para el planeta." : ""}</p>${R_.error ? `<p class="mt-2 text-xs font-semibold text-red-700">No se guardó tu calificación: ${esc(R_.error)}</p>` : ""}</div>
<details class="rounded-2xl border border-borderEco mb-4"><summary class="min-h-[48px] px-4 flex items-center cursor-pointer font-bold text-forest list-none">Repasar mis respuestas</summary><div class="px-4 pb-3 space-y-2">${qs.map((c, n) => `<p class="text-sm leading-snug"><b class="${resp[n] == c[2] ? "text-emerald-700" : "text-red-700"}">${resp[n] == c[2] ? "Correcta" : "Incorrecta"}.</b> ${esc(c[0])} <span class="text-slateEco">${esc(c[3])}</span></p>`).join("")}</div></details>
<div class="grid gap-2">${sig ? `<button type="button" data-act="q-otro" data-i="${i + 1}" class="min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">Siguiente: Micro-taller ${i + 2} →</button>` : `<button type="button" data-act="q-ranking" class="min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">¡Terminaste todos! Ver el ranking</button>`}<div class="grid grid-cols-2 gap-2"><button type="button" data-act="q-otro" data-i="${i}" class="min-h-[48px] rounded-xl bg-white border border-borderEco text-forest font-bold hover:bg-sage">Repetir taller</button><button type="button" data-act="q-planeta" class="min-h-[48px] rounded-xl bg-white border border-borderEco text-forest font-bold hover:bg-sage">Ver mi planeta</button></div></div>`;
  }
  abrirModal(h);
}
function responder(n) {
  const { i, k } = Q,
    c = TW[i][2][k];
  if (Q.resp[k] != null) return;
  Q.resp[k] = n;
  Q.vivo = clamp(Q.vivo + (n == c[2] ? 1.2 : -0.8), 0, 100);
  pintarTaller();
}
async function terminarTaller() {
  const { i } = Q,
    qs = TW[i][2],
    ok = qs.filter((c, n) => Q.resp[n] == c[2]).length,
    pc = Math.round((ok * 100) / qs.length),
    c = contribDe(ok, qs.length),
    antes = SALUD,
    rawAntes = SAL_BASE,
    previo = PROG[i];
  Q.res = { antes, despues: antes, cambio: 0, mejor: !previo || c > previo.contrib, repite: !!previo && c <= previo.contrib };
  try {
    await Nube.cuenta.guardarNota({ taller: i, correctas: ok, total: qs.length, puntaje: pc });
    NOTAS.push({ taller: i, correctas: ok, total: qs.length, puntaje: pc, creada: new Date().toISOString() });
    calcularProgreso();
    Q.res.despues = SALUD;
    Q.res.cambio = Math.round((clamp(SAL_BASE) - clamp(rawAntes)) * 10) / 10;
    DELTA = Q.res.cambio;
    Nube.lsSet(claveU("eco_delta"), DELTA);
  } catch (e) {
    Q.res.error = e.message;
  }
  pintarTaller();
  pintarTalleres();
  pintarPlaneta();
  cargarRanking();
}

/* ---------- 5. TUTORIALES DE REUTILIZA ---------- */
const yt = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
const DIFC = { Fácil: "bg-emerald-50 text-emerald-800 border-emerald-200", Medio: "bg-amber-50 text-amber-800 border-amber-200", Difícil: "bg-red-50 text-red-800 border-red-200" };
let FILTRO_TUT = "todos",
  TUT_TODOS = false; // al inicio se ven 12; «Ver los 59» muestra el resto
const TUT_INI = 12;
function filtrarTutoriales() {
  const q = sinTilde($("#tut-q").value.trim()),
    recorta = FILTRO_TUT == "todos" && !q && !TUT_TODOS;
  let n = 0,
    total = 0;
  $$("#tut-lista > li").forEach((li) => {
    const coincide = (FILTRO_TUT == "todos" || li.dataset.mat == FILTRO_TUT) && (!q || li.dataset.q.includes(q));
    if (coincide) total++;
    const ver = coincide && !(recorta && total > TUT_INI);
    li.classList.toggle("hidden", !ver);
    if (ver) n++;
  });
  $("#tut-mas-caja").classList.toggle("hidden", !recorta);
  $("#tut-cuenta").textContent = recorta ? `Mostrando ${n} de ${total} tutoriales` : `Mostrando ${n} tutorial${n == 1 ? "" : "es"}`;
  $("#tut-vacio").classList.toggle("hidden", n > 0);
  const lista = $("#tut-mat");
  if (lista && lista.value != FILTRO_TUT) lista.value = FILTRO_TUT;
  $$(".filtro-tut").forEach((b) => {
    const on = b.dataset.k == FILTRO_TUT;
    b.setAttribute("aria-pressed", on);
    b.className = "filtro-tut inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border text-sm font-bold transition-colors " + (on ? "bg-forest text-white border-forest" : "bg-white text-forest border-borderEco hover:bg-sage");
  });
}
function pintarPracticados() {
  $$("#tut-lista [data-tid]").forEach((li) => {
    const ok = PRAC.has(li.dataset.tid),
      e = $(".tut-ok", li);
    e.classList.toggle("hidden", !ok);
    e.classList.toggle("inline-flex", ok);
  });
}
function abrirTutorial(k, i) {
  const c = MAT[k],
    t = c.tuts[i],
    id = k + ":" + i,
    ok = PRAC.has(id),
    bin = RES_BOLSA[c.b] || RES_BOLSA.n,
    taller = c.taller;
  const yid = t[7];
  const video = yid
    ? `<div id="yt-fachada" class="relative block w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 group"><img src="https://i.ytimg.com/vi/${esc(yid)}/hqdefault.jpg" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover opacity-80"><button type="button" data-act="yt-play" data-id="${esc(yid)}" data-t="${esc(t[0])}" aria-label="Reproducir el video: ${esc(t[0])}" class="absolute inset-0 flex items-center justify-center"><span class="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center shadow-soft group-hover:scale-110 transition-transform">${ico("play", "w-7 h-7")}</span></button></div>`
    : `<a href="${yt(t[6])}" target="_blank" rel="noopener" class="flex items-center gap-4 rounded-2xl bg-slate-900 text-white p-4 min-h-[72px] hover:bg-slate-800 transition-colors"><span class="w-12 h-12 shrink-0 rounded-full bg-red-600 flex items-center justify-center">${ico("play", "w-6 h-6")}</span><span><span class="block font-bold text-sm">Ver videos de este tutorial en YouTube</span><span class="block text-xs text-slate-300">Se abre YouTube con la búsqueda «${esc(t[6])}»</span></span></a>`;
  abrirModal(
    modalTitulo(esc(t[0]), `${esc(c.n)}`) +
      `<div class="flex flex-wrap gap-2 mb-4"><span class="px-2.5 py-1 rounded-full border text-xs font-bold ${DIFC[t[1]] || DIFC["Fácil"]}">${esc(t[1])}</span><span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage text-forest text-xs font-bold">${ico("clock", "w-3.5 h-3.5")}${esc(t[2])}</span></div>` +
      video +
      `<h3 class="font-display font-extrabold text-forest mt-5 mb-1">Materiales</h3><p class="text-sm text-ink">${esc(t[3])}</p>
<h3 class="font-display font-extrabold text-forest mt-4 mb-1">Paso a paso</h3><ol class="space-y-2">${t[4].split("|").map((p, n) => `<li class="flex gap-3 text-sm text-ink"><span class="w-7 h-7 shrink-0 rounded-lg bg-forest text-white text-xs font-extrabold flex items-center justify-center">${n + 1}</span><span class="pt-0.5 leading-relaxed">${esc(p)}</span></li>`).join("")}</ol>
<div class="mt-4 rounded-2xl bg-amber-50 border border-amberEco/30 p-4 flex gap-3">${ico("alert", "w-5 h-5 text-amberEco mt-0.5")}<p class="text-sm text-ink leading-relaxed"><b>Ojo:</b> ${esc(t[5])}</p></div>
<div class="mt-4 rounded-2xl border border-borderEco p-4"><p class="text-xs font-extrabold uppercase tracking-wide text-emeraldEco">Antes de usar este material</p><ul class="mt-2 space-y-1 text-sm text-ink list-disc pl-5">${c.prep.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="mt-3 text-sm"><b class="text-forest">¿En qué bolsa va al final?</b> <span class="inline-block mt-1 px-2.5 py-0.5 rounded-lg text-xs font-extrabold border ${bin.cls}">${bin.nombre}</span></p></div>
<div class="mt-5 grid gap-2"><button type="button" id="btn-prac" data-act="practicar" data-k="${k}" data-i="${i}" aria-pressed="${ok}" class="min-h-[52px] rounded-xl font-bold inline-flex items-center justify-center gap-2 ${ok ? "bg-emerald-50 text-emerald-800 border-2 border-emeraldEco" : "bg-forest hover:bg-emeraldEco text-white"}">${ico(ok ? "checkc" : "check", "w-5 h-5")}${ok ? "Practicado (toca para quitar)" : `Marcar como practicado (+${PUNTOS_TUT} pts)`}</button><button type="button" data-act="taller" data-i="${taller}" class="min-h-[48px] rounded-xl bg-white border border-borderEco text-forest font-bold hover:bg-sage">Micro-taller relacionado: ${esc(TW[taller][0])}</button></div>`,
    true,
  );
}
function practicar(k, i) {
  if (!U()) return pedirIngreso("Para marcar tutoriales como practicados y sumar puntos necesitas tu cuenta.", () => abrirTutorial(k, +i));
  const id = k + ":" + i;
  PRAC.has(id) ? PRAC.delete(id) : PRAC.add(id);
  Nube.lsSet(claveU("eco_prac"), [...PRAC]);
  calcularProgreso();
  pintarPracticados();
  pintarPlaneta();
  abrirTutorial(k, +i);
  toast(PRAC.has(id) ? `¡Bien hecho! +${PUNTOS_TUT} puntos y tu planeta mejora.` : "Quitaste la marca de este tutorial.");
}

/* ---------- 6. COMUNIDAD: FOTOS Y RESEÑAS ---------- */
let COM = [],
  LB = { lista: [], i: 0 };
const apoyos = () => new Set(Nube.lsGet("eco_apoyos", []));
function lightbox(lista, i) {
  LB = { lista, i };
  const p = lista[i],
    n = lista.length,
    ap = apoyos().has(p.id);
  abrirModal(
    modalTitulo(esc(p.t)) +
      `<img src="${esc(p.url)}" alt="${esc(p.t)}" class="w-full max-h-[55vh] object-contain rounded-2xl bg-slate-100">${p.d ? `<p class="mt-3 text-sm text-ink leading-relaxed">${esc(p.d)}</p>` : ""}<p class="mt-2 text-xs text-slateEco">${esc(p.meta)}</p>
<div class="mt-4 grid grid-cols-3 gap-2"><button type="button" data-act="lb" data-d="-1" class="min-h-[48px] rounded-xl bg-white border border-borderEco text-forest text-sm font-bold hover:bg-sage" ${n < 2 ? "disabled" : ""}>Anterior</button><button type="button" data-act="apoyar" data-id="${esc(p.id)}" aria-pressed="${ap}" class="min-h-[48px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 ${ap ? "bg-emerald-50 text-emerald-800 border-2 border-emeraldEco" : "bg-white border border-borderEco text-forest hover:bg-sage"}">${ico("heart", "w-4 h-4")}${ap ? "Apoyada" : "Apoyar"}</button><button type="button" data-act="lb" data-d="1" class="min-h-[48px] rounded-xl bg-white border border-borderEco text-forest text-sm font-bold hover:bg-sage" ${n < 2 ? "disabled" : ""}>Siguiente</button></div>`,
    true,
  );
}
const fotoFija = (i) => ({ id: "f" + i, t: GAL[i].t, d: GAL[i].d, url: GAL[i].url, meta: [GAL[i].cat, GAL[i].loc, GAL[i].date].filter(Boolean).join(" · ") });
// Carrusel «Vecinos usando ECOACCIÓN»: se desliza con el dedo, con puntos y con flechas
const ALBUM_CAT = "Álbum";
function albumItems() {
  const pista = $("#album-pista");
  return pista ? [...pista.children] : [];
}
function albumActual() {
  const pista = $("#album-pista"),
    c = pista.scrollLeft + pista.clientWidth / 2;
  let mejor = 0,
    dist = Infinity;
  albumItems().forEach((li, i) => {
    const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - c);
    if (d < dist) (dist = d), (mejor = i);
  });
  return mejor;
}
function albumIr(i) {
  const pista = $("#album-pista"),
    its = albumItems();
  if (!pista || !its.length) return;
  const li = its[Math.max(0, Math.min(its.length - 1, i))];
  pista.scrollTo({ left: li.offsetLeft - (pista.clientWidth - li.offsetWidth) / 2, behavior: "smooth" });
}
function albumPuntos() {
  const pts = $("#album-puntos");
  if (!pts) return;
  const a = albumActual();
  pts.innerHTML = albumItems()
    .map((_, i) => `<button type="button" data-act="album-ir" data-i="${i}" tabindex="-1" class="h-2 rounded-full transition-all ${i == a ? "w-5 bg-emeraldEco" : "w-2 bg-borderEco"}"></button>`)
    .join("");
}
(function () {
  const pista = $("#album-pista");
  if (!pista) return;
  albumPuntos();
  let t = 0;
  pista.addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(albumPuntos, 80);
  }, { passive: true });
})();
async function cargarFotosComunidad() {
  const el = $("#gal-com");
  try {
    COM = await Nube.fotos();
    el.innerHTML = COM.length
      ? COM.map((p, i) => `<button type="button" data-act="foto-com" data-i="${i}" class="group relative block w-full aspect-square rounded-2xl overflow-hidden border border-borderEco bg-borderEco/40"><img src="${esc(p.url)}" alt="${esc(p.titulo)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"><span class="absolute inset-x-0 bottom-0 p-2.5 pt-8 bg-gradient-to-t from-black/75 to-transparent text-left text-xs font-bold text-white leading-snug">${esc(p.titulo)}</span></button>`).join("")
      : `<p class="col-span-full rounded-2xl bg-warmwhite border border-borderEco p-5 text-sm text-slateEco">Todavía no hay fotos de la comunidad. ¡Sube la primera!</p>`;
  } catch (e) {
    el.innerHTML = `<p class="col-span-full text-sm text-slateEco">No pude cargar las fotos ahora. ${esc(e.message)}</p>`;
  }
}
const comoFotoCom = (p) => ({ id: "c" + p.id, t: p.titulo, d: p.descripcion, url: p.url, meta: `${p.categoria} · Compartida por ${p.nombre} · ${fecha(p.creada)}` });
let FOTO_BLOB = null;
function abrirSubirFoto() {
  if (!U()) return pedirIngreso("Para subir una foto necesitas tu cuenta (solo usuario y contraseña). Así evitamos el spam.", abrirSubirFoto);
  abrirModal(
    modalTitulo("Sube tu foto", `Se publicará con tu nombre: ${esc(U().nombre)}`) +
      avisoDemo() +
      `<form id="ffoto" novalidate class="space-y-3">
<div><label for="ff" class="block text-sm font-bold text-forest mb-1">Foto</label><input id="ff" type="file" accept="image/*" class="block w-full text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-xl file:border-0 file:bg-forest file:text-white file:font-bold"></div>
<img id="fprev" alt="Vista previa de la foto" class="hidden w-full max-h-52 object-contain rounded-xl bg-slate-100">
<div><label for="ft" class="block text-sm font-bold text-forest mb-1">Título (qué muestra la foto)</label><input id="ft" maxlength="80" class="${campo}" placeholder="Ej.: Jornada de limpieza en la cuadra"></div>
<div><label for="fd" class="block text-sm font-bold text-forest mb-1">Descripción (opcional)</label><textarea id="fd" rows="2" maxlength="300" class="${campo} py-3"></textarea></div>
<div><label for="fc" class="block text-sm font-bold text-forest mb-1">Categoría</label><select id="fc" class="${campo}">${GC.map((c) => `<option${c == "Nuestra comunidad" ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
<input id="fweb" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">
<label class="flex gap-3 items-start text-sm text-slateEco"><input type="checkbox" id="fok" class="mt-0.5 w-6 h-6 shrink-0 accent-emerald-700"><span>Autorizo que mi nombre y esta foto se muestren en esta página. No aparecen niños ni personas sin su permiso.</span></label>
<button id="fbtn" type="submit" class="w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">Enviar foto</button><div id="fmsg" role="status"></div>
<p class="text-xs text-slateEco">El equipo revisa la foto antes de publicarla. Se reduce de tamaño automáticamente.</p></form>`,
  );
  $("#ff").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0],
      im = $("#fprev");
    im.classList.toggle("hidden", !f);
    if (f) im.src = URL.createObjectURL(f);
  });
  $("#ffoto").addEventListener("submit", enviarFoto);
}
async function enviarFoto(ev) {
  ev.preventDefault();
  const nombre = U() ? U().nombre : "",
    titulo = $("#ft").value.trim(),
    f = $("#ff").files[0];
  if (!U()) return msg("fmsg", "Entra con tu cuenta para subir fotos.", false);
  if (!f) return msg("fmsg", "Elige o toma una foto.", false);
  if (titulo.length < 3) return msg("fmsg", "Escribe un título corto para la foto.", false);
  if (!$("#fok").checked) return msg("fmsg", "Marca la casilla de autorización para poder publicar.", false);
  const esp = frenado("eco_t_foto", 30);
  if (esp) return msg("fmsg", `Espera ${esp} segundos antes de enviar otra foto.`, false);
  if ($("#fweb").value) return msg("fmsg", "¡Gracias! Tu foto será revisada antes de publicarse.", true);
  ocupado("fbtn", true, "Enviando…");
  try {
    msg("fmsg", "Preparando la foto…", true);
    const blob = await Nube.comprimir(f, Nube.modo == "demo" ? 800 : 1280, Nube.modo == "demo" ? 0.7 : 0.82);
    msg("fmsg", "Subiendo… no cierres esta ventana.", true);
    await Nube.subirFoto(blob, { nombre, titulo, descripcion: $("#fd").value.trim() || null, categoria: $("#fc").value });
    Nube.lsSet("eco_t_foto", Date.now());
    $("#ffoto").innerHTML = `<div class="rounded-2xl bg-sage p-4 text-sm text-forest font-semibold" role="status">¡Gracias, ${esc(nombre)}! Tu foto fue enviada y será revisada antes de publicarse.</div><button type="button" data-act="cerrar" class="mt-4 w-full min-h-[48px] rounded-xl bg-forest text-white font-bold">Cerrar</button>`;
    return;
  } catch (e) {
    msg("fmsg", e.message, false);
  }
  ocupado("fbtn", false, "Enviar foto");
}

/* ---------- Proyectos de la Red (videos de YouTube de los compañeros) ---------- */
const TIPOS_VIDEO = ["Tutorial", "Experiencia", "Testimonio"];
let VID = [];
// Saca el código de 11 letras de un enlace de YouTube (watch, youtu.be, shorts, embed, live). Si no es válido, devuelve "".
function ytId(url) {
  const t = String(url || "").trim();
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : "https://" + t);
  } catch (e) {
    return "";
  }
  const h = u.hostname.replace(/^(www|m|music)\./, "");
  let id = "";
  if (h == "youtu.be") id = u.pathname.split("/")[1] || "";
  else if (h == "youtube.com" || h == "youtube-nocookie.com") {
    if (u.pathname == "/watch") id = u.searchParams.get("v") || "";
    else {
      const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
      id = m ? m[2] : "";
    }
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
}
const miniVideo = (v, i) =>
  `<li><button type="button" data-act="video-ver" data-i="${i}" class="group flex flex-col w-full h-full text-left rounded-2xl bg-white border border-borderEco shadow-card overflow-hidden hover:border-emeraldEco/50 transition-colors"><span class="relative block w-full aspect-video bg-slate-900"><img src="https://i.ytimg.com/vi/${esc(v.video_id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-90"><span class="absolute inset-0 flex items-center justify-center"><span class="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-soft group-hover:scale-110 transition-transform">${ico("play", "w-5 h-5 sm:w-6 sm:h-6")}</span></span><span class="absolute left-2 top-2 px-2 py-0.5 rounded-full bg-white/95 text-forest text-[11px] font-extrabold">${esc(v.tipo)}</span></span><span class="flex flex-col gap-1 p-3 sm:p-4"><span class="font-display font-bold text-forest text-[13px] sm:text-base leading-snug">${esc(v.titulo)}</span><span class="text-[11px] sm:text-xs text-slateEco font-semibold">${esc(v.nombre)}${v.centro ? " · " + esc(v.centro) : ""}</span></span></button></li>`;
async function cargarVideos() {
  const el = $("#vid-lista");
  if (!el) return;
  try {
    VID = await Nube.videos();
    el.innerHTML = VID.length
      ? VID.map(miniVideo).join("")
      : `<li class="col-span-full rounded-2xl bg-white border border-borderEco p-5 text-sm text-slateEco">Todavía no hay videos publicados. ¡Sé el primero en compartir el tuyo!</li>`;
  } catch (e) {
    el.innerHTML = `<li class="col-span-full rounded-2xl bg-white border border-borderEco p-5 text-sm text-slateEco">Los videos de los compañeros aparecerán aquí muy pronto.</li>`;
  }
}
function verVideo(i) {
  const v = VID[i];
  if (!v) return;
  abrirModal(
    modalTitulo(esc(v.titulo), `${esc(v.tipo)} · ${esc(v.nombre)}${v.centro ? " · " + esc(v.centro) : ""}`) +
      `<div id="yt-fachada" class="relative block w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 group"><img src="https://i.ytimg.com/vi/${esc(v.video_id)}/hqdefault.jpg" alt="" class="absolute inset-0 w-full h-full object-cover opacity-80"><button type="button" data-act="yt-play" data-id="${esc(v.video_id)}" data-t="${esc(v.titulo)}" aria-label="Reproducir el video: ${esc(v.titulo)}" class="absolute inset-0 flex items-center justify-center"><span class="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center shadow-soft group-hover:scale-110 transition-transform">${ico("play", "w-7 h-7")}</span></button></div>` +
      (v.descripcion ? `<p class="mt-4 text-sm text-ink leading-relaxed whitespace-pre-line">${esc(v.descripcion)}</p>` : "") +
      `<p class="mt-3 text-xs text-slateEco">Compartido por ${esc(v.nombre)} · ${fecha(v.creada)}. <a class="underline font-semibold text-forest" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.video_id)}" target="_blank" rel="noopener">Abrir en YouTube</a></p>`,
  );
}
function abrirSubirVideo() {
  if (!U()) return pedirIngreso("Para compartir tu video necesitas tu cuenta (solo usuario y contraseña). Así evitamos el spam.", abrirSubirVideo);
  abrirModal(
    modalTitulo("Comparte tu video", `Se publicará con tu nombre: ${esc(U().nombre)}`) +
      avisoDemo() +
      `<form id="fvideo" novalidate class="space-y-3">
<div><label for="vt" class="block text-sm font-bold text-forest mb-1">Título del video</label><input id="vt" maxlength="80" class="${campo}" placeholder="Ej.: Cómo hice una escoba con botellas"></div>
<div><label for="vd" class="block text-sm font-bold text-forest mb-1">Descripción: qué materiales usaste y qué se aprende</label><textarea id="vd" rows="3" maxlength="400" class="${campo} py-3" placeholder="Ej.: Con botellas plásticas y un palo de madera hice una escoba en 6 pasos."></textarea></div>
<div><label for="vl" class="block text-sm font-bold text-forest mb-1">Enlace de YouTube</label><input id="vl" type="url" inputmode="url" autocomplete="off" class="${campo}" placeholder="https://youtu.be/…"><p class="mt-1 text-xs text-slateEco">Sube tu video a YouTube como «No listado» o «Público» (si queda «Privado» no se puede ver) y pega aquí el enlace.</p></div>
<img id="vprev" alt="Vista previa del video" class="hidden w-full max-h-44 object-cover rounded-xl bg-slate-100">
<div class="grid gap-3 sm:grid-cols-2"><div><label for="vtipo" class="block text-sm font-bold text-forest mb-1">Tipo</label><select id="vtipo" class="${campo}">${TIPOS_VIDEO.map((t) => `<option>${t}</option>`).join("")}</select></div>
<div><label for="vc" class="block text-sm font-bold text-forest mb-1">Centro o zona (opcional)</label><input id="vc" maxlength="60" class="${campo}" placeholder="Ej.: CCAV Sahagún"></div></div>
<input id="vweb" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">
<label class="flex gap-3 items-start text-sm text-slateEco"><input type="checkbox" id="vok" class="mt-0.5 w-6 h-6 shrink-0 accent-emerald-700"><span>El video es mío o de mi grupo y autorizo que mi nombre y el video se muestren en esta página. No aparecen niños ni personas sin su permiso.</span></label>
<button id="vbtn" type="submit" class="w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">Enviar video</button><div id="vmsg" role="status"></div>
<p class="text-xs text-slateEco">El equipo revisa el video antes de publicarlo. Cuando lo apruebe, aparecerá en la sección «Proyectos».</p></form>`,
  );
  $("#vl").addEventListener("input", () => {
    const id = ytId($("#vl").value),
      im = $("#vprev");
    im.classList.toggle("hidden", !id);
    if (id) im.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
  });
  $("#fvideo").addEventListener("submit", enviarVideo);
}
async function enviarVideo(ev) {
  ev.preventDefault();
  const titulo = $("#vt").value.trim(),
    descripcion = $("#vd").value.trim(),
    id = ytId($("#vl").value);
  if (!U()) return msg("vmsg", "Entra con tu cuenta para compartir un video.", false);
  if (titulo.length < 3) return msg("vmsg", "Escribe un título corto para el video.", false);
  if (descripcion.length < 10) return msg("vmsg", "Cuenta en una o dos frases qué materiales usaste y qué se aprende.", false);
  if (!id) return msg("vmsg", "El enlace no parece de YouTube. Copia el enlace completo del video (youtube.com o youtu.be).", false);
  if (!$("#vok").checked) return msg("vmsg", "Marca la casilla de autorización para poder publicar.", false);
  const esp = frenado("eco_t_video", 30);
  if (esp) return msg("vmsg", `Espera ${esp} segundos antes de enviar otro video.`, false);
  if ($("#vweb").value) return msg("vmsg", "¡Gracias! Tu video será revisado antes de publicarse.", true);
  ocupado("vbtn", true, "Enviando…");
  try {
    await Nube.enviarVideo({ nombre: U().nombre, titulo, descripcion, tipo: $("#vtipo").value, centro: $("#vc").value.trim() || null, video_id: id });
    Nube.lsSet("eco_t_video", Date.now());
    $("#fvideo").innerHTML = `<div class="rounded-2xl bg-sage p-4 text-sm text-forest font-semibold" role="status">¡Gracias, ${esc(U().nombre)}! Tu video fue enviado y será revisado antes de publicarse.</div><button type="button" data-act="cerrar" class="mt-4 w-full min-h-[48px] rounded-xl bg-forest text-white font-bold">Cerrar</button>`;
    return;
  } catch (e) {
    msg("vmsg", e.message, false);
  }
  ocupado("vbtn", false, "Enviar video");
}

let RV = 0;
function abrirResena() {
  if (!U()) return pedirIngreso("Entra con tu cuenta para dejar una reseña (sin correo, solo usuario y contraseña).", abrirResena);
  RV = 0;
  abrirModal(
    modalTitulo("Deja tu reseña", `Se publicará con tu nombre: ${esc(U().nombre)}`) +
      avisoDemo() +
      `<form id="fres" novalidate class="space-y-3"><div><p id="lst" class="text-sm font-bold text-forest mb-1">¿Cuántas estrellas le das?</p><div class="flex gap-1" role="group" aria-labelledby="lst">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-act="estrella" data-n="${i}" aria-label="${i} estrella${i > 1 ? "s" : ""}" aria-pressed="false" class="est w-12 h-12 rounded-xl border-2 border-borderEco text-slate-300 hover:text-amberEco flex items-center justify-center"><svg class="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${ICO_D.star}</svg></button>`).join("")}</div></div>
<div><label for="rc" class="block text-sm font-bold text-forest mb-1">Tu comentario</label><textarea id="rc" rows="4" maxlength="500" class="${campo} py-3" placeholder="¿Qué aprendiste? ¿Qué te gustó? ¿Qué mejorarías?"></textarea></div>
<input id="rweb" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">
<label class="flex gap-3 items-start text-sm text-slateEco"><input type="checkbox" id="rok" class="mt-0.5 w-6 h-6 shrink-0 accent-emerald-700"><span>Autorizo que mi nombre y mi comentario se muestren en esta página.</span></label>
<button id="rbtn" type="submit" class="w-full min-h-[52px] rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold">Enviar reseña</button><div id="rmsg" role="status"></div><p class="text-xs text-slateEco">Las reseñas las revisa el equipo antes de publicarse.</p></form>`,
  );
  $("#fres").addEventListener("submit", enviarResena);
}
function setEstrellas(n) {
  RV = n;
  $$(".est").forEach((b) => {
    const on = +b.dataset.n <= n;
    b.classList.toggle("text-amberEco", on);
    b.classList.toggle("border-amberEco", on);
    b.classList.toggle("text-slate-300", !on);
    b.setAttribute("aria-pressed", +b.dataset.n == n);
  });
}
async function enviarResena(ev) {
  ev.preventDefault();
  const nombre = U() ? U().nombre : "",
    comentario = $("#rc").value.trim();
  if (!U()) return msg("rmsg", "Entra con tu cuenta para opinar.", false);
  if (!RV) return msg("rmsg", "Toca las estrellas para calificar.", false);
  if (comentario.length < 3) return msg("rmsg", "Escribe un comentario corto.", false);
  if (!$("#rok").checked) return msg("rmsg", "Marca la casilla de autorización para poder publicar.", false);
  const esp = frenado("eco_t_res", 30);
  if (esp) return msg("rmsg", `Espera ${esp} segundos antes de enviar otra reseña.`, false);
  if ($("#rweb").value) return msg("rmsg", "¡Gracias! Tu reseña será revisada antes de publicarse.", true);
  ocupado("rbtn", true, "Enviando…");
  try {
    await Nube.crearResena({ nombre, estrellas: RV, comentario });
    Nube.lsSet("eco_t_res", Date.now());
    $("#fres").innerHTML = `<div class="rounded-2xl bg-sage p-4 text-sm text-forest font-semibold" role="status">¡Gracias, ${esc(nombre)}! Tu reseña será revisada antes de publicarse.</div><button type="button" data-act="cerrar" class="mt-4 w-full min-h-[48px] rounded-xl bg-forest text-white font-bold">Cerrar</button>`;
  } catch (e) {
    msg("rmsg", e.message, false);
    ocupado("rbtn", false, "Enviar reseña");
  }
}
async function cargarResenas() {
  const el = $("#res-lista");
  try {
    const L = await Nube.resenas(),
      n = L.length,
      prom = n ? Math.round((L.reduce((s, r) => s + r.estrellas, 0) / n) * 10) / 10 : 0;
    $("#res-resumen").innerHTML = n ? `<span class="font-display font-extrabold text-xl text-forest">${String(prom).replace(".", ",")}</span> de 5 · ${n} reseña${n > 1 ? "s" : ""} publicada${n > 1 ? "s" : ""}` : "";
    el.innerHTML = n
      ? L.slice(0, 6).map((r) => `<article class="rounded-2xl bg-warmwhite border border-borderEco p-4">${estr(r.estrellas)}<p class="mt-2 text-sm text-ink leading-relaxed">${esc(r.comentario)}</p><p class="mt-2 text-xs text-slateEco"><b class="text-forest">${esc(r.nombre)}</b> · ${fecha(r.creada)}</p></article>`).join("")
      : `<p class="rounded-2xl bg-warmwhite border border-borderEco p-5 text-sm text-slateEco">Aún no hay reseñas publicadas. ¡Sé la primera persona en opinar!</p>`;
  } catch (e) {
    el.innerHTML = `<p class="text-sm text-slateEco">No pude cargar las reseñas ahora. ${esc(e.message)}</p>`;
  }
}

/* ---------- 7. IMPACTO Y RANKING ---------- */
const metaBar = (txt, v, m) =>
  `<div><div class="flex items-center justify-between text-sm"><span class="font-semibold text-forest">${txt}</span><span class="text-slateEco"><b class="text-forest">${v}</b> de ${m}</span></div><div class="mt-1.5 h-2.5 rounded-full bg-borderEco overflow-hidden" role="progressbar" aria-valuemin="0" aria-valuemax="${m}" aria-valuenow="${v}"><div class="h-full rounded-full bg-emeraldEco" style="width:${m ? Math.min(100, Math.round((v * 100) / m)) : 0}%"></div></div></div>`;
async function cargarImpacto() {
  try {
    const r = await Nube.resumen(),
      m = r.metas || {};
    $("#m-personas").textContent = r.personas ?? 0;
    $("#m-cuentas").textContent = r.cuentas ?? 0;
    $("#m-fotos").textContent = r.fotos ?? 0;
    $("#m-resenas").textContent = r.resenas ?? 0;
    $("#metas").innerHTML = `<h3 class="font-display font-extrabold text-forest mb-3">Metas del proyecto</h3><div class="grid gap-4 sm:grid-cols-2">${metaBar("Personas que ingresan", r.personas || 0, m.meta_personas || 0)}${metaBar("Ingresos", r.ingresos || 0, m.meta_ingresos || 0)}${metaBar("Reseñas", r.resenas || 0, m.meta_resenas || 0)}${metaBar("Fotos compartidas", r.fotos || 0, m.meta_fotos || 0)}</div><p class="mt-3 text-xs text-slateEco">Las metas son objetivos del proyecto, no resultados.</p>`;
  } catch (e) {
    $("#metas").innerHTML = `<p class="text-sm text-slateEco">No pude cargar los números de la comunidad ahora. ${esc(e.message)}</p>`;
  }
}
const saludDeNotas = (notas) => {
  let h = 50;
  Object.values(notas || {}).forEach((p) => {
    const ok = Math.round((p * 5) / 100);
    h += contribDe(ok, 5);
  });
  return clamp(Math.round(h));
};
async function cargarRanking() {
  const box = $("#ranking");
  if (!box) return;
  if (!U()) {
    box.innerHTML = `<div class="rounded-2xl bg-white border border-borderEco p-6 shadow-card flex flex-wrap items-center justify-between gap-4"><p class="text-sm text-ink font-semibold flex items-center gap-2">${ico("lock", "w-5 h-5 text-amberEco")}Entra o crea tu cuenta para ver el ranking y tu puesto.</p><span class="flex gap-2"><button type="button" data-act="entrar" class="min-h-[44px] px-4 rounded-xl bg-forest hover:bg-emeraldEco text-white text-sm font-bold">Ingresar</button><button type="button" data-act="crear" class="min-h-[44px] px-4 rounded-xl bg-white border border-borderEco text-forest text-sm font-bold hover:bg-sage">Crear cuenta</button></span></div>`;
    return;
  }
  try {
    const L = await Nube.cuenta.ranking(),
      yo = L.find((x) => x.es_yo);
    if (!L.length) {
      box.innerHTML = `<div class="rounded-2xl bg-white border border-borderEco p-6 text-sm text-slateEco">Todavía nadie ha hecho un micro-taller con cuenta. ${esDelEquipo() ? "Las cuentas del equipo no aparecen en el ranking." : "¡Haz el primero y aparece aquí!"}</div>`;
      return;
    }
    const med = ["bg-amber-100 text-amber-800 border-amber-300", "bg-slate-100 text-slate-700 border-slate-300", "bg-orange-100 text-orange-800 border-orange-300"];
    const podio = L.filter((x) => x.talleres > 0)
      .slice(0, 3)
      .map(
        (x, i) =>
          `<div class="rounded-2xl bg-white border-2 ${x.es_yo ? "border-amberEco" : "border-borderEco"} p-4 text-center shadow-card ${i == 0 ? "sm:order-2 sm:-mt-3" : i == 1 ? "sm:order-1" : "sm:order-3"}"><span class="mx-auto w-12 h-12 rounded-full border-2 flex items-center justify-center ${med[i]}">${ico("trophy", "w-6 h-6")}</span><p class="mt-2 text-xs font-extrabold text-slateEco">Puesto ${x.puesto}</p><p class="font-display font-extrabold text-forest truncate">${esc(x.nombre)}${x.es_yo ? " (tú)" : ""}</p><p class="text-xs font-semibold text-emeraldEco">${nivelDe(x.talleres)}</p><p class="mt-1 font-display font-extrabold text-2xl text-forest">${x.puntos}<span class="text-xs font-bold text-slateEco"> pts</span></p></div>`,
      )
      .join("");
    const filas = L.map(
      (x) =>
        `<tr class="border-t border-borderEco ${x.es_yo ? "bg-amber-50 font-bold" : ""}"><td class="py-3 pl-4 pr-2 font-display font-extrabold text-forest">${x.puesto}</td><td class="py-3 pr-3 max-w-[160px] truncate text-ink">${esc(x.nombre)}${x.es_yo ? ' <span class="ml-1 px-2 py-0.5 rounded-full bg-amberEco text-white text-[10px] font-extrabold">TÚ</span>' : ""}</td><td class="py-3 pr-3 text-xs text-emeraldEco font-bold whitespace-nowrap">${nivelDe(x.talleres)}</td><td class="py-3 pr-3 whitespace-nowrap">${x.talleres}/${TW.length}</td><td class="py-3 pr-3 whitespace-nowrap">${saludDeNotas(x.notas)}%</td><td class="py-3 pr-4 text-right font-bold text-forest whitespace-nowrap">${x.puntos}</td></tr>`,
    ).join("");
    box.innerHTML =
      (yo
        ? `<p class="mb-4 rounded-2xl bg-sage p-4 text-sm text-forest font-semibold">Vas en el puesto <b>${yo.puesto}</b> de ${L.length}, con <b>${yo.puntos}</b> puntos y ${yo.talleres} taller${yo.talleres == 1 ? "" : "es"} hecho${yo.talleres == 1 ? "" : "s"}.</p>`
        : esDelEquipo()
          ? `<p class="mb-4 text-xs text-slateEco">Las cuentas del equipo (administrador y máster) no aparecen en el ranking.</p>`
          : `<p class="mb-4 rounded-2xl bg-amber-50 border border-amberEco/30 p-4 text-sm text-ink font-semibold">Todavía no estás en el ranking. Haz tu primer micro-taller y aparecerás aquí.</p>`) +
      `${podio ? `<div class="grid gap-3 sm:grid-cols-3 mb-5 items-end">${podio}</div>` : ""}<div class="rounded-2xl bg-white border border-borderEco shadow-card overflow-x-auto"><table class="w-full min-w-[560px] text-sm"><thead><tr class="text-left text-xs font-extrabold uppercase tracking-wide text-slateEco bg-sage"><th class="py-3 pl-4 pr-2">Posición</th><th class="py-3 pr-3">Vecino</th><th class="py-3 pr-3">Nivel</th><th class="py-3 pr-3">Talleres</th><th class="py-3 pr-3">Planeta</th><th class="py-3 pr-4 text-right">Puntos</th></tr></thead><tbody>${filas}</tbody></table></div><p class="mt-3 text-xs text-slateEco">Puntos = suma de la mejor nota de cada taller. «Planeta» es el estado del medio ambiente de cada vecino según sus talleres.</p>`;
  } catch (e) {
    box.innerHTML = `<div class="rounded-2xl bg-white border border-borderEco p-5 text-sm text-slateEco">No pude cargar el ranking ahora. ${esc(e.message)}</div>`;
  }
}

/* ---------- 8. AVISOS DEL EQUIPO, SCROLL, TEXTO GRANDE Y ARRANQUE ---------- */
async function revisarPendientes(silencio) {
  if (!esDelEquipo()) return;
  try {
    const r = await Nube.resumen(),
      f = +r.pendientes_fotos || 0,
      rs = +r.pendientes_resenas || 0,
      vd = +r.pendientes_videos || 0,
      n = f + rs + vd;
    if (PEND >= 0 && n > PEND && !silencio) {
      const txt = "Nuevo por aprobar: " + [f ? f + " foto" + (f > 1 ? "s" : "") : "", rs ? rs + " reseña" + (rs > 1 ? "s" : "") : "", vd ? vd + " video" + (vd > 1 ? "s" : "") : ""].filter(Boolean).join(", ");
      toast(txt);
      try {
        if ("Notification" in window && Notification.permission == "granted") new Notification("ECOACCIÓN SAN ROQUE", { body: txt });
      } catch (e) {}
      if (esStaff() && !$("#vista-panel").classList.contains("hidden") && typeof admRender == "function") admRender();
    }
    PEND = n;
    pintarCabecera();
  } catch (e) {}
}
function iniciarAvisos() {
  clearInterval(avisoTimer);
  PEND = -1;
  if (esDelEquipo()) {
    revisarPendientes(true);
    avisoTimer = setInterval(() => !document.hidden && revisarPendientes(), 25000);
  }
  pintarCabecera();
}
function activarNotificaciones() {
  if (!("Notification" in window)) return toast("Este navegador no permite notificaciones.");
  Notification.requestPermission().then((r) => toast(r == "granted" ? "Avisos activados en este dispositivo (con la página abierta)." : "No se activaron los avisos."));
}

/* Texto grande */
function textoGrande(on, guardar) {
  document.documentElement.classList.toggle("large-text", on);
  const b = $("#btn-texto");
  b.setAttribute("aria-pressed", on);
  b.classList.toggle("bg-forest", on);
  b.classList.toggle("text-white", on);
  b.classList.toggle("bg-white", !on);
  b.classList.toggle("text-forest", !on);
  if (guardar) {
    try {
      localStorage.setItem("eco_texto", on ? "grande" : "normal");
    } catch (e) {}
  }
}

/* Cuál parte de la página se está viendo (para marcar el menú) */
const PARTES = ["inicio", "reciclar", "curiosidades", "talleres", "reutilizar", "aportes", "vecinos", "comunidad", "impacto", "planeta", "acerca"];
let SPY = 0,
  PLANETA_HOY = false;
function espiar() {
  SPY = 0;
  $("#subir").classList.toggle("opacity-0", scrollY < 700);
  $("#subir").classList.toggle("pointer-events-none", scrollY < 700);
  let cur = PARTES[0];
  PARTES.forEach((k) => {
    const e = document.getElementById(k);
    if (e && e.getBoundingClientRect().top <= 140) cur = k;
  });
  $$("[data-nav]").forEach((a) => {
    const on = a.dataset.nav == cur,
      mov = a.closest("#nav-inferior");
    if (mov) {
      a.classList.toggle("text-emeraldEco", on);
      a.classList.toggle("text-slateEco", !on);
    } else {
      a.classList.toggle("text-forest", on);
      a.classList.toggle("border-emeraldEco", on);
      a.classList.toggle("text-slateEco", !on);
      a.classList.toggle("border-transparent", !on);
    }
    on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  });
}
function cargarPlanetaHoy() {
  if (PLANETA_HOY) return;
  PLANETA_HOY = true;
  $("#planeta-hoy").innerHTML = plV()
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace('href="#galeria"', 'href="#comunidad"');
  planetaVivo();
}

/* Todos los botones de la página usan data-act (un solo oyente) */
const ACC = {
  texto: () => textoGrande(!document.documentElement.classList.contains("large-text"), true),
  entrar: () => abrirLogin("entrar"),
  crear: () => abrirLogin("crear"),
  "acceso-equipo": () => (U() && esDelEquipo() ? (Nube.ponerModo("admin"), aplicarVista(), scrollTo(0, 0)) : abrirLogin("entrar", null, true)),
  "tab-cuenta": (b) => abrirLogin(b.dataset.t, null, false),
  "generar-cuenta": generarCuenta,
  "ver-clave": (b) => {
    const i = $("#cp");
    i.type = i.type == "password" ? "text" : "password";
    b.textContent = i.type == "password" ? "Ver" : "Ocultar";
  },
  "mi-cuenta": abrirMiCuenta,
  salir,
  cerrar: cerrarModal,
  menu: () => {
    const m = $("#menu-movil"),
      o = m.classList.toggle("hidden");
    $("#btn-menu").setAttribute("aria-expanded", !o);
  },
  "cerrar-menu": () => {
    $("#menu-movil").classList.add("hidden");
    $("#btn-menu").setAttribute("aria-expanded", "false");
  },
  arriba: () => scrollTo({ top: 0, behavior: "smooth" }),
  "modo-equipo": () => {
    Nube.ponerModo(Nube.modoEquipo() ? "usuario" : "admin");
    aplicarVista();
    scrollTo(0, 0);
    if (Nube.modoEquipo()) toast("Volviste a tu panel.");
    else toast("Estás viendo el sitio como lo ve un vecino.");
  },
  residuo: (b) => {
    $("#residuo-q").value = b.dataset.v;
    buscarResiduo(b.dataset.v);
    $("#residuo-res").scrollIntoView({ block: "nearest", behavior: "smooth" });
  },
  "residuo-limpiar": () => {
    $("#residuo-q").value = "";
    buscarResiduo("");
    $("#residuo-q").focus();
  },
  "otro-dato": otroDato,
  taller: (b) => {
    cerrarModal();
    abrirTaller(+b.dataset.i);
  },
  "q-empezar": () => {
    Q.k = 0;
    pintarTaller();
  },
  "q-resp": (b) => responder(+b.dataset.n),
  "q-sig": () => {
    Q.k++;
    if (Q.k >= TW[Q.i][2].length) {
      Q.k = TW[Q.i][2].length;
      terminarTaller();
    } else pintarTaller();
  },
  "q-otro": (b) => abrirTaller(+b.dataset.i),
  "q-ranking": () => {
    cerrarModal();
    $("#impacto").scrollIntoView({ behavior: "smooth" });
  },
  "q-planeta": () => {
    cerrarModal();
    setTimeout(() => $("#panel-planeta").scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  },
  "filtro-tut": (b) => {
    FILTRO_TUT = b.dataset.k;
    filtrarTutoriales();
  },
  "tut-mas": () => {
    TUT_TODOS = true;
    filtrarTutoriales();
  },
  tutorial: (b) => abrirTutorial(b.dataset.k, +b.dataset.i),
  practicar: (b) => practicar(b.dataset.k, b.dataset.i),
  "yt-play": (b) => {
    $("#yt-fachada").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.id)}?autoplay=1&rel=0" title="${esc(b.dataset.t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" class="absolute inset-0 w-full h-full border-0"></iframe>`;
  },
  "filtro-gal": (b) => {
    $$(".filtro-gal").forEach((x) => {
      const on = x == b;
      x.setAttribute("aria-pressed", on);
      x.className = "filtro-gal min-h-[44px] px-4 rounded-xl border text-sm font-bold transition-colors " + (on ? "bg-forest text-white border-forest" : "bg-white text-forest border-borderEco hover:bg-sage");
    });
    $$("#gal-fija > li").forEach((li) => li.classList.toggle("hidden", li.dataset.cat == ALBUM_CAT || (b.dataset.c != "Todas" && li.dataset.cat != b.dataset.c)));
  },
  "foto-fija": (b) => {
    const idx = GAL.map((_, k) => k).filter((k) => !$("#gal-fija > li:nth-child(" + (k + 1) + ")").classList.contains("hidden"));
    lightbox(idx.map(fotoFija), Math.max(0, idx.indexOf(+b.dataset.i)));
  },
  "album-foto": (b) => {
    const idx = GAL.map((_, k) => k).filter((k) => GAL[k].cat == ALBUM_CAT);
    lightbox(idx.map(fotoFija), Math.max(0, idx.indexOf(+b.dataset.i)));
  },
  "album-ir": (b) => albumIr(+b.dataset.i),
  "album-mov": (b) => albumIr(albumActual() + +b.dataset.d),
  "foto-com": (b) => lightbox(COM.map(comoFotoCom), +b.dataset.i),
  lb: (b) => lightbox(LB.lista, (LB.i + +b.dataset.d + LB.lista.length) % LB.lista.length),
  apoyar: (b) => {
    const s = apoyos();
    s.has(b.dataset.id) ? s.delete(b.dataset.id) : s.add(b.dataset.id);
    Nube.lsSet("eco_apoyos", [...s]);
    lightbox(LB.lista, LB.i);
  },
  "subir-foto": abrirSubirFoto,
  "subir-video": abrirSubirVideo,
  "video-ver": (b) => verVideo(+b.dataset.i),
  "dejar-resena": abrirResena,
  estrella: (b) => setEstrellas(+b.dataset.n),
};
document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest("[data-act]");
  if (b && ACC[b.dataset.act]) {
    ev.preventDefault();
    ACC[b.dataset.act](b);
    return;
  }
  const a = ev.target.closest && ev.target.closest('a[href^="#"]');
  if (a && dlg.open) dlg.close();
});
$("#residuo-q").addEventListener("input", (e) => buscarResiduo(e.target.value));
$("#tut-q").addEventListener("input", filtrarTutoriales);
$("#tut-mat") && $("#tut-mat").addEventListener("change", (e) => {
  FILTRO_TUT = e.target.value;
  filtrarTutoriales();
});
addEventListener("scroll", () => !SPY && (SPY = requestAnimationFrame(espiar)), { passive: true });
window.addEventListener("ecosesion", () => sesionCambio());
document.addEventListener("visibilitychange", () => !document.hidden && esDelEquipo() && revisarPendientes());
document.addEventListener("keydown", (e) => e.key == "Escape" && $("#menu-movil") && ACC["cerrar-menu"]());

/* Aparición suave al bajar */
(function () {
  const els = $$(".reveal");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return els.forEach((e) => e.classList.add("vis"));
  const io = new IntersectionObserver((L) => L.forEach((x) => x.isIntersecting && (x.target.classList.add("vis"), io.unobserve(x.target))), { rootMargin: "0px 0px -6% 0px", threshold: 0.02 });
  els.forEach((e) => io.observe(e));
  setTimeout(() => els.forEach((e) => e.classList.add("vis")), 4000); // por si algo no se alcanza a ver
})();
// El planeta de «El planeta hoy» se pide a la red solo cuando la persona se acerca
(function () {
  const e = $("#planeta");
  if (!("IntersectionObserver" in window)) return cargarPlanetaHoy();
  new IntersectionObserver((L, io) => L.some((x) => x.isIntersecting) && (cargarPlanetaHoy(), io.disconnect()), { rootMargin: "400px" }).observe(e);
})();

/* ---------- Notas del día y documentos (manual) ---------- */
async function cargarAvisos() {
  let sec = document.getElementById("avisos");
  if (!sec) {
    // por si el index.html publicado es una versión anterior: se crea la franja aquí mismo
    const ini = document.getElementById("inicio");
    if (!ini) return;
    sec = document.createElement("section");
    sec.id = "avisos";
    sec.className = "hidden py-10 bg-sage/60 border-b border-borderEco scroll-mt-20";
    sec.innerHTML = '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div id="avisos-caja"></div></div>';
    ini.insertAdjacentElement("afterend", sec);
  }
  const box = document.getElementById("avisos-caja");
  if (!box) return;
  try {
    const [A, D] = await Promise.all([Nube.avisos().catch(() => []), Nube.documentos().catch(() => [])]);
    if (!A.length && !D.length) return void sec.classList.add("hidden");
    const notas = A.map(
      (a) =>
        `<article class="rounded-2xl bg-white border ${a.fijado ? "border-amberEco" : "border-borderEco"} p-5 shadow-card"><p class="flex flex-wrap items-center gap-2 text-xs font-bold text-slateEco">${a.fijado ? '<span class="px-2 py-0.5 rounded-full bg-amberEco text-white text-[10px] font-extrabold">FIJADA</span>' : ""}${esc(fecha(a.creada))}</p><h3 class="mt-1 font-display font-extrabold text-forest text-lg">${esc(a.titulo)}</h3><p class="mt-1 text-sm text-ink whitespace-pre-line">${esc(a.texto)}</p></article>`,
    ).join("");
    const docs = D.map(
      (d) =>
        `<a href="${esc(d.url)}" target="_blank" rel="noopener" class="flex items-center gap-3 rounded-2xl bg-white border border-borderEco p-4 shadow-card hover:border-emeraldEco min-h-[44px]"><span class="shrink-0 w-11 h-11 rounded-xl bg-sage text-forest flex items-center justify-center font-extrabold text-xs">PDF</span><span class="min-w-0"><span class="block font-display font-extrabold text-forest">${esc(d.titulo)}</span>${d.descripcion ? `<span class="block text-xs text-slateEco">${esc(d.descripcion)}</span>` : ""}<span class="block text-xs font-bold text-emeraldEco">Abrir o descargar</span></span></a>`,
    ).join("");
    box.innerHTML = `${A.length ? `<h2 class="font-display font-extrabold text-xl sm:text-2xl text-forest mb-3">Notas del día</h2><div class="grid gap-3 md:grid-cols-2">${notas}</div>` : ""}${D.length ? `<h2 class="font-display font-extrabold text-xl sm:text-2xl text-forest ${A.length ? "mt-8" : ""} mb-3">Manual y documentos</h2><div class="grid gap-3 md:grid-cols-2">${docs}</div>` : ""}`;
    sec.classList.remove("hidden");
  } catch (e) {
    sec.classList.add("hidden");
  }
}

/* Enlaces de la versión anterior (QR de los folletos, marcadores) → a su lugar nuevo */
const ALIAS = { videos: "aportes", proyectos: "aportes", red: "aportes", album: "vecinos", fotos: "vecinos", ranking: "impacto", galeria: "comunidad", resenas: "comunidad", casa: "reutilizar", tutorial: "reutilizar", reutiliza: "reutilizar", microtalleres: "talleres", inicio: "inicio" };
function irAlias() {
  const h = (location.hash || "").slice(1);
  if (ALIAS[h]) history.replaceState(null, "", "#" + ALIAS[h]), document.getElementById(ALIAS[h])?.scrollIntoView();
  else if (h == "cuenta") (history.replaceState(null, "", location.pathname), U() ? abrirMiCuenta() : abrirLogin("entrar"));
  else if (h == "admin" || h == "equipo") (history.replaceState(null, "", location.pathname), ACC["acceso-equipo"]());
}
addEventListener("hashchange", irAlias);

/* ---- Arranque ---- */
textoGrande(document.documentElement.classList.contains("large-text"), false);
Nube.contarVisita();
filtrarTutoriales();
pintarTalleres();
pintarPlaneta();
cargarFotosComunidad();
cargarVideos();
cargarAvisos();
cargarResenas();
cargarImpacto();
cargarRanking();
espiar();
(async function () {
  await Nube.cuenta.refrescar();
  await sesionCambio();
  irAlias();
})();
