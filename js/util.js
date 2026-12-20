/* ============================================================
UTIL: herramientas pequeñas que usan todos los archivos
   $ (buscar en la página), esc (texto seguro), fecha, estrellas, mensajes, ventana (modal) y avisos (toast).
   Las cuentas (U, esStaff…) y el planeta (SALUD) también se declaran aquí.
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  dlg = $("#dlg");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const sinTilde = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fecha = (iso) => {
  try {
    return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
  } catch (e) {
    return "";
  }
};
const estr = (n) =>
  `<span class="inline-flex text-amberEco" role="img" aria-label="${n} de 5 estrellas">${[1, 2, 3, 4, 5].map((i) => `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="${i <= n ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${ICO_D.star}</svg>`).join("")}</span>`;

/* ---- Cuentas ---- */
const U = () => Nube.cuenta.actual();
const esStaff = () => Nube.admin.activa(); // rol de equipo y modo «panel» activo
const esAdmin = () => !!U() && U().rol == "master_admin" && esStaff();
const esDelEquipo = () => !!U() && (U().rol == "master_admin" || U().rol == "sub_admin");
const ROLES = { vecino: "Vecino", sub_admin: "Administrador", master_admin: "Administrador máster" };
let SALUD = 50; // estado del planeta de la persona (lo calcula sitio.js)

/* ---- Avisos y mensajes ---- */
function toast(t) {
  const b = $("#toast");
  if (!b) return;
  b.textContent = t;
  b.classList.remove("opacity-0");
  b.classList.add("opacity-100");
  clearTimeout(b._t);
  b._t = setTimeout(() => {
    b.classList.remove("opacity-100");
    b.classList.add("opacity-0");
  }, 6000);
}
const avisoDemo = () =>
  Nube.modo == "demo"
    ? `<p class="rounded-xl border border-emeraldEco/40 bg-sage px-3 py-2 text-xs text-forest" style="margin:8px 0"><b>Modo demostración:</b> lo que escribas se guarda solo en este navegador, para probar. Al conectar Supabase (archivo js/config.js) se guardará para todos.</p>`
    : "";
const ocupado = (id, v, txt) => {
  const b = document.getElementById(id);
  if (!b) return;
  b.disabled = v;
  b.classList.toggle("opacity-60", v);
  if (txt) b.textContent = txt;
};
const msg = (id, t, ok) => {
  const m = document.getElementById(id);
  if (m) {
    m.className = "mt-3 rounded-xl px-3 py-2 text-sm font-semibold " + (ok ? "bg-sage text-forest" : "bg-red-50 text-red-800");
    m.textContent = t;
  }
};
/* Espera mínima entre envíos desde el mismo navegador (freno contra spam) */
const frenado = (k, seg) => {
  const t = Nube.lsGet(k, 0);
  return Date.now() - t < seg * 1000 ? Math.ceil((seg * 1000 - (Date.now() - t)) / 1000) : 0;
};

/* ---- Ventana (modal) ---- */
const DC_CLASE = "bg-white rounded-3xl shadow-soft mx-auto w-[calc(100vw-1.5rem)] max-w-lg max-h-[92dvh] overflow-y-auto p-5 sm:p-6";
function abrirModal(html, ancho) {
  const dc = $("#dc");
  dc.className = DC_CLASE + (ancho ? " !max-w-2xl" : "");
  dc.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dc.scrollTop = 0;
}
const cerrarModal = () => dlg.open && dlg.close();
const modalTitulo = (t, sub) =>
  `<div class="flex items-start justify-between gap-3 mb-4"><div><h2 class="font-display font-extrabold text-xl text-forest leading-tight" id="modal-t">${t}</h2>${sub ? `<p class="text-sm text-slateEco mt-1">${sub}</p>` : ""}</div><button type="button" data-act="cerrar" aria-label="Cerrar" class="shrink-0 w-11 h-11 -mt-1 -mr-2 rounded-xl text-slateEco hover:bg-sage hover:text-forest flex items-center justify-center">${ico("x", "w-6 h-6")}</button></div>`;
dlg.setAttribute("aria-labelledby", "modal-t");
dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
dlg.addEventListener("close", () => {
  $("#dc").innerHTML = "";
  $("#dc").className = DC_CLASE;
});
$("#dc").className = DC_CLASE;

/* Tarjeta «entra primero» que usa el panel del equipo */
const pedirCuenta = (txt) =>
  `<div class="card pedir" role="status"><p>${esc(txt)}</p><button class="btn" data-act="entrar">Entrar</button></div>`;
/* Las rutas viejas ya no existen: la parte del panel usa estos dos objetos vacíos por compatibilidad */
const R = {},
  RH = {};
