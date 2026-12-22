/* Genera index.html con TODO el contenido fijo ya escrito (portada, bolsas, curiosidades, talleres, tutoriales, galería, acerca),
   para que se vea al instante, sin esperar al JavaScript, y para que los buscadores y WhatsApp lo lean.
   Uso:  node tools/build.js   (luego recompilar Tailwind) */
const fs = require("fs");
const src = ["reciclaje", "talleres", "talleres2", "casa", "galeria", "residuos"]
  .map((f) => fs.readFileSync(`js/datos/${f}.js`, "utf8").replace(/if \(typeof module[^\n]*\n?/g, ""))
  .join("\n")
  .replace(/\bconst (TW|MAT|CATS|CHK|GAL|GC|BINS|MAT_ORDEN|RES|RES_BOLSA|RES_CHIPS)\b/g, "var $1");
const ordSrc = fs.readFileSync("js/datos/casa.js", "utf8").match(/MAT_ORDEN\s*=\s*\[[^\]]*\]/);
const D = new Function(src + (ordSrc ? "" : ';var MAT_ORDEN=["plastico","carton","papel","vidrio","metal","textil","organicos"];') + ";return {TW,MAT,CATS,CHK,GAL,GC,BINS,RES,RES_BOLSA,RES_CHIPS,MAT_ORDEN}")();
const { TW, MAT, CATS, GAL, GC, RES_CHIPS } = D;
const MAT_ORDEN = D.MAT_ORDEN || Object.keys(MAT);
const { ICO_D } = require("../js/iconos.js");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const ico = (n, c = "w-5 h-5") => `<svg class="${c} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO_D[n] || ""}</svg>`;
const URL_SITIO = "https://juanvega22.github.io/ecoaccion-san-roque/";
const URL_CARTONET = "https://juanvega22.github.io/cartonet/";
const nTut = MAT_ORDEN.reduce((n, k) => n + MAT[k].tuts.length, 0);
const MICON = { plastico: "bottle", carton: "package", papel: "file", vidrio: "wine", metal: "can", textil: "shirt", organicos: "sprout" };
const DIFC = { Fácil: "bg-emerald-50 text-emerald-800 border-emerald-200", Medio: "bg-amber-50 text-amber-800 border-amber-200", Difícil: "bg-red-50 text-red-800 border-red-200" };

const sec = (id, cls, inner) => `<section id="${id}" class="${cls}"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">${inner}</div></section>`;
const encabezado = (kicker, titulo, texto) => `<div class="max-w-3xl mb-8 reveal"><p class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emeraldEco mb-2">${kicker}</p><h2 class="font-display font-extrabold text-2xl sm:text-3xl text-forest tracking-tight">${titulo}</h2>${texto ? `<p class="mt-3 text-base text-slateEco leading-relaxed">${texto}</p>` : ""}</div>`;

/* ---------- Portada ---------- */
const chips = RES_CHIPS.map((c) => `<button type="button" data-act="residuo" data-v="${esc(c)}" class="min-h-[44px] px-3.5 rounded-xl bg-warmwhite hover:bg-sage border border-borderEco text-sm font-semibold text-forest transition-colors">${esc(c)}</button>`).join("");
const hero = `<section id="inicio" class="pt-8 pb-12 sm:pt-12 sm:pb-16"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
<div class="lg:col-span-6 space-y-6">
<div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-borderEco shadow-card">${ico("pin", "w-4 h-4 text-emeraldEco")}<span class="text-xs sm:text-sm font-bold text-forest">Barrio San Roque · Sahagún, Córdoba</span></div>
<h1 class="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-[1.1] tracking-tight text-forest">Pequeñas acciones, <span class="text-emeraldEco">grandes cambios</span> en San Roque</h1>
<p class="text-base sm:text-lg text-slateEco leading-relaxed">El futuro de nuestro planeta también depende de las pequeñas decisiones que tomamos cada día. Aprende a separar tus residuos, descubre datos curiosos, supera los ${TW.length} micro-talleres y mira cómo cambia el estado de tu planeta.</p>
<div class="flex flex-col sm:flex-row gap-3 pt-1">
<a href="#talleres" class="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold text-sm sm:text-base transition-colors shadow-soft">Comenzar los micro-talleres ${ico("arrowr", "w-4 h-4")}</a>
<a href="#buscador-residuos" class="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-xl bg-white hover:bg-sage border border-borderEco text-forest font-bold text-sm sm:text-base transition-colors">Buscar un residuo</a></div>
<ul class="grid grid-cols-3 gap-3 pt-2 max-w-md">
<li class="rounded-2xl bg-white border border-borderEco p-3 shadow-card"><span class="block font-display font-extrabold text-2xl text-forest">${TW.length}</span><span class="text-xs text-slateEco">micro-talleres con evaluación</span></li>
<li class="rounded-2xl bg-white border border-borderEco p-3 shadow-card"><span class="block font-display font-extrabold text-2xl text-forest">${nTut}</span><span class="text-xs text-slateEco">ideas para reutilizar</span></li>
<li class="rounded-2xl bg-white border border-borderEco p-3 shadow-card"><span class="block font-display font-extrabold text-2xl text-forest">Gratis</span><span class="text-xs text-slateEco">sin correo ni costo</span></li></ul>
</div>
<div id="buscador-residuos" class="lg:col-span-6 scroll-mt-24"><div class="bg-white rounded-3xl border-2 border-emeraldEco/25 p-5 sm:p-6 shadow-soft">
<label for="residuo-q" class="flex items-center gap-2 font-display font-extrabold text-base sm:text-lg text-forest mb-3">${ico("search", "w-5 h-5 text-emeraldEco")}¿Esto se puede reciclar?</label>
<div class="relative"><input id="residuo-q" type="search" autocomplete="off" placeholder="Escribe un residuo: botella, pañal, pilas, aceite…" class="w-full min-h-[52px] pl-4 pr-12 rounded-xl bg-warmwhite border border-borderEco text-base text-ink placeholder:text-slate-400 focus:outline-none focus:border-emeraldEco focus:ring-2 focus:ring-emeraldEco/20">
<button id="residuo-x" type="button" data-act="residuo-limpiar" aria-label="Limpiar búsqueda" class="hidden absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg text-slateEco hover:text-forest hover:bg-borderEco/50 items-center justify-center">${ico("x")}</button></div>
<p class="mt-3 text-xs font-semibold text-slateEco">O toca uno de estos:</p>
<div class="mt-2 flex flex-wrap gap-2">${chips}</div>
<div id="residuo-res" class="mt-4" aria-live="polite"><p class="text-sm text-slateEco leading-relaxed">Escribe o toca un residuo y te digo <b>en qué bolsa va</b> y qué hacer con él.</p></div>
</div></div></div></div></section>`;

/* ---------- Bolsas ---------- */
const bolsa = (cls, nombre, sub, que, ej, extra) => `<article class="reveal rounded-3xl border border-borderEco bg-warmwhite p-6 shadow-card flex flex-col"><div class="flex items-center gap-3"><span class="w-14 h-14 rounded-2xl ${cls} flex items-center justify-center shadow-sm">${ico("trash", "w-7 h-7")}</span><div><h3 class="font-display font-extrabold text-lg text-forest leading-tight">${nombre}</h3><p class="text-sm font-semibold text-slateEco">${sub}</p></div></div><p class="mt-4 text-sm text-ink leading-relaxed">${que}</p><p class="mt-3 text-sm"><span class="font-bold text-forest">Ejemplos:</span> <span class="text-slateEco">${ej}</span></p>${extra ? `<p class="mt-3 text-xs text-slateEco leading-relaxed border-t border-borderEco pt-3">${extra}</p>` : ""}</article>`;
const avisos = `<section id="avisos" class="hidden py-10 bg-sage/60 border-b border-borderEco scroll-mt-20"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div id="avisos-caja"></div></div></section>`;
const reciclar = sec("reciclar", "py-12 sm:py-16 bg-white border-y border-borderEco scroll-mt-20",
  encabezado("Aprende a reciclar", "Tres bolsas, un hábito: el código de colores", "En Colombia los residuos se separan en la fuente con tres colores. Con esta guía sabes dónde va cada cosa y cómo prepararla paso a paso.") +
  `<div class="grid gap-5 md:grid-cols-3">` +
  bolsa("bg-white text-ink border-2 border-slate-300", "Bolsa blanca", "Residuos aprovechables", "Papel y cartón limpios y secos, plásticos, vidrio y metales, siempre vacíos y enjuagados.", "botella plástica, caja de cartón, frasco de vidrio, lata de aluminio.", "Que algo sea aprovechable depende de su estado y de si en tu zona hay recolección o gestores.") +
  bolsa("bg-emeraldEco text-white", "Bolsa verde", "Residuos orgánicos", "Restos de comida de origen vegetal y residuos del jardín. Se pueden convertir en compost.", "cáscaras de fruta, restos de verdura, cáscara de huevo, hojas.", "Si haces compost en casa, no le agregues carnes, grasas ni lácteos.") +
  bolsa("bg-slate-800 text-white", "Bolsa negra", "Residuos no aprovechables", "Lo que está sucio o no se puede reciclar ni compostar.", "pañales, servilletas con grasa, envolturas de papas, icopor, colillas.", "Cada cosa que desvíes de esta bolsa es un residuo menos en el relleno sanitario.") +
  `</div>
<div class="mt-5 rounded-3xl bg-amber-50 border border-amberEco/30 p-5 sm:p-6 flex gap-4 reveal"><span class="w-11 h-11 rounded-xl bg-amberEco text-white flex items-center justify-center shrink-0">${ico("alert", "w-6 h-6")}</span><div><h3 class="font-display font-extrabold text-forest">Residuos especiales: no van en ninguna de las tres bolsas</h3><p class="mt-1 text-sm text-ink leading-relaxed">Pilas, bombillos, aceite de cocina usado, medicamentos vencidos y aparatos electrónicos se entregan en puntos de recolección aparte. Guárdalos y pregunta a la empresa de aseo de tu municipio dónde los reciben.</p></div></div>
<h3 class="font-display font-extrabold text-xl text-forest mt-10 mb-4 reveal">Cómo preparar cada material</h3>
<div class="grid gap-3 md:grid-cols-2 items-start reveal">${CATS.map((c) => { const chip = { "Bolsa blanca": "bg-white text-ink border border-slate-300", "Bolsa verde": "bg-emeraldEco text-white", "Bolsa negra": "bg-slate-800 text-white" }[c[1]] || "bg-amber-100 text-amber-900 border border-amber-300"; return `<details class="group rounded-2xl border border-borderEco bg-warmwhite open:bg-white open:shadow-card"><summary class="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[64px] px-4 py-2 font-display font-bold text-forest"><span class="flex flex-col items-start gap-1"><span>${esc(c[0])}</span><span class="text-[11px] leading-none font-bold px-2 py-1 rounded-full ${chip}">${esc(c[1])}</span></span><span class="transition-transform group-open:rotate-180 text-emeraldEco shrink-0">${ico("down")}</span></summary><div class="px-4 pb-5 text-sm leading-relaxed"><p class="text-slateEco">${esc(c[2])}</p><p class="mt-3 font-bold text-forest">Paso a paso</p><ol class="mt-1 list-decimal pl-5 space-y-1 text-ink marker:font-bold marker:text-emeraldEco">${c[3].map((x) => `<li>${esc(x)}</li>`).join("")}</ol><p class="mt-3 rounded-xl bg-red-50 border border-red-100 px-3 py-2 text-ink"><b class="text-red-800">Evita:</b> ${esc(c[4])}</p><p class="mt-2 rounded-xl bg-sage px-3 py-2 text-ink"><b class="text-forest">Antes de desechar, reutiliza:</b> ${esc(c[5])}</p></div></details>`; }).join("")}</div>
<p class="mt-5 text-xs text-slateEco">Verifica siempre con la empresa de aseo local y con el Ministerio de Ambiente: las rutas de recolección cambian según el municipio.</p>`);

/* ---------- Curiosidades ---------- */
const todosDatos = MAT_ORDEN.flatMap((k) => MAT[k].datos.map((d) => [k, d]));
const seis = MAT_ORDEN.slice(0, 6).map((k) => [k, MAT[k].datos[1] || MAT[k].datos[0]]);
const curiosidades = sec("curiosidades", "py-12 sm:py-16 scroll-mt-20",
  encabezado("Datos curiosos", "¿Sabías qué?", "Pequeños datos que cambian la forma de mirar lo que botamos.") +
  `<div class="grid gap-5 lg:grid-cols-12">
<div class="lg:col-span-5 reveal rounded-3xl bg-forest text-white p-6 sm:p-8 shadow-soft flex flex-col"><span class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">${ico("bulb", "w-5 h-5")}¿Sabías qué?</span>
<p id="dato-texto" class="mt-4 font-display font-bold text-xl sm:text-2xl leading-snug" aria-live="polite">${esc(todosDatos[0][1])}</p><p id="dato-mat" class="mt-3 text-sm text-emerald-200">Sobre: ${esc(MAT[todosDatos[0][0]].n)}</p>
<button type="button" data-act="otro-dato" class="mt-6 self-start inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-white text-forest hover:bg-sage font-bold text-sm transition-colors">${ico("refresh", "w-4 h-4")}Siguiente dato curioso</button></div>
<div class="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4">${seis.map(([k, d]) => `<article class="reveal rounded-2xl bg-white border border-borderEco p-3 sm:p-5 shadow-card"><div class="flex items-center gap-2 sm:block"><span class="w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-sage text-emeraldEco flex items-center justify-center">${ico(MICON[k] || "leaf")}</span><p class="min-w-0 truncate text-[10px] sm:text-xs sm:mt-3 font-extrabold uppercase tracking-wide text-emeraldEco">${esc(MAT[k].n)}</p></div><p class="mt-2 sm:mt-1 text-[13px] sm:text-sm text-ink leading-snug sm:leading-relaxed">${esc(d)}</p></article>`).join("")}</div></div>`);

/* ---------- Talleres ---------- */
const tcard = (t, i) => `<li><button type="button" data-act="taller" data-i="${i}" id="tc-${i}" class="taller-card w-full text-left rounded-2xl border border-borderEco bg-warmwhite p-4 min-h-[88px] flex gap-3 items-start transition-colors hover:border-emeraldEco/60">
<span class="tc-num w-10 h-10 rounded-xl bg-sage text-forest font-display font-extrabold flex items-center justify-center shrink-0">${i + 1}</span>
<span class="min-w-0 flex-1"><span class="block font-display font-bold text-forest leading-snug">${esc(t[0])}</span><span class="tc-est block mt-1 text-xs font-semibold text-slateEco">5 preguntas · con retroalimentación</span><span class="tc-barra hidden mt-2 h-1.5 rounded-full bg-borderEco overflow-hidden"><span class="block h-full bg-emeraldEco" style="width:0"></span></span></span><span class="tc-ico text-slateEco mt-1">${ico("lock", "w-5 h-5")}</span></button></li>`;
const GRUPO_T = 5; // los micro-talleres se agrupan de 5 en 5 en listas desplegables
const tcards = Array.from({ length: Math.ceil(TW.length / GRUPO_T) }, (_, g) => {
  const a = g * GRUPO_T, b = Math.min(TW.length, a + GRUPO_T);
  return `<details class="tgrupo group rounded-2xl border border-borderEco bg-warmwhite open:bg-white open:shadow-card" data-g="${g}"${g == 0 ? " open" : ""}><summary class="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[64px] px-4 py-2"><span class="flex flex-col items-start gap-0.5"><span class="font-display font-bold text-forest">Micro-talleres ${a + 1} al ${b}</span><span class="tg-est text-xs font-semibold text-slateEco">0 de ${b - a} completados</span></span><span class="transition-transform group-open:rotate-180 text-emeraldEco shrink-0">${ico("down")}</span></summary><ol class="grid gap-3 sm:grid-cols-2 px-3 pb-3">${TW.slice(a, b).map((t, k) => tcard(t, a + k)).join("")}</ol></details>`;
}).join("");
const talleres = sec("talleres", "py-12 sm:py-16 bg-white border-y border-borderEco scroll-mt-20",
  encabezado("Micro-talleres", `${TW.length} micro-talleres para cuidar el planeta`, "Cada taller tiene 5 preguntas con retroalimentación inmediata. Tus respuestas cambian el estado de tu planeta: acierta y sana, falla y aprende. Los talleres se desbloquean uno a uno.") +
  `<div class="grid gap-6 lg:grid-cols-12 items-start">
<aside id="panel-planeta" class="lg:col-span-5 lg:sticky lg:top-24 reveal rounded-3xl border-2 border-emeraldEco/25 bg-warmwhite p-5 sm:p-6 shadow-soft" aria-label="Estado del medio ambiente">
<div class="flex items-center justify-between gap-3 mb-4"><h3 class="font-display font-extrabold text-lg text-forest">Estado del medio ambiente</h3><span id="pl-nivel" class="hidden px-2.5 py-1 rounded-full bg-sage text-forest text-xs font-extrabold"></span></div>
<div id="pl-caja" class="mb-4"><div class="rounded-3xl bg-sage aspect-[13/12] max-w-[320px] mx-auto flex items-center justify-center text-slateEco text-sm">Cargando indicador…</div></div>
<div class="flex items-end justify-between gap-3"><div><p id="pl-estado" class="font-display font-extrabold text-xl text-forest">En Recuperación</p><p id="pl-msg" class="text-sm text-slateEco mt-0.5">Haz tu primer micro-taller para empezar a cambiar tu planeta.</p></div><div class="text-right"><p id="pl-pct" class="font-display font-extrabold text-3xl text-forest leading-none">50%</p><p id="pl-flecha" class="text-xs font-bold text-slateEco mt-1">&nbsp;</p></div></div>
<div class="mt-3 h-3 rounded-full bg-borderEco overflow-hidden" role="progressbar" aria-label="Estado del planeta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><div id="pl-barra" class="h-full rounded-full bg-amberEco transition-all duration-700" style="width:50%"></div></div>
<ul class="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-semibold text-slateEco"><li><span class="inline-block w-2 h-2 rounded-full bg-red-500 mr-1.5"></span>0–29 Crítico</li><li><span class="inline-block w-2 h-2 rounded-full bg-amberEco mr-1.5"></span>30–59 En Recuperación</li><li><span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5"></span>60–84 Saludable</li><li><span class="inline-block w-2 h-2 rounded-full bg-sky-500 mr-1.5"></span>85–100 Equilibrado</li></ul>
<div id="pl-aviso" class="mt-4"></div></aside>
<div class="lg:col-span-7"><div id="talleres-aviso" class="mb-4"></div><div id="talleres-lista" class="space-y-3 reveal">${tcards}</div></div></div>`);

/* ---------- Reutilizar ---------- */
const filtros = [["todos", "Todos", "recycle"], ...MAT_ORDEN.map((k) => [k, MAT[k].n, MICON[k]])].map(([k, n, ic]) => `<button type="button" data-act="filtro-tut" data-k="${k}" aria-pressed="${k == "todos"}" class="filtro-tut inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border text-sm font-bold transition-colors ${k == "todos" ? "bg-forest text-white border-forest" : "bg-white text-forest border-borderEco hover:bg-sage"}">${ico(ic, "w-4 h-4")}${esc(n)}</button>`).join("");
const tutCards = MAT_ORDEN.flatMap((k) => MAT[k].tuts.map((t, i) => `<li data-mat="${k}" data-tid="${k}:${i}" data-q="${esc((t[0] + " " + t[3] + " " + MAT[k].n).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())}"><button type="button" data-act="tutorial" data-k="${k}" data-i="${i}" class="tut-card relative w-full h-full text-left rounded-2xl border border-borderEco bg-white p-3 sm:p-4 shadow-card hover:shadow-soft hover:border-emeraldEco/50 transition flex flex-col gap-1.5 sm:gap-2">
<span class="flex items-center justify-between gap-1"><span class="inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-emeraldEco min-w-0">${ico(MICON[k], "w-4 h-4 shrink-0")}<span class="truncate">${esc(MAT[k].n)}</span></span><span class="tut-ok hidden items-center gap-1 text-[11px] font-extrabold text-emeraldEco bg-sage rounded-full px-1.5 sm:px-2 py-0.5 shrink-0" title="Practicado">${ico("check", "w-3 h-3")}<span class="hidden sm:inline">Practicado</span></span></span>
<span class="font-display font-bold text-forest text-[13px] sm:text-base leading-tight sm:leading-snug">${esc(t[0])}</span>
<span class="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[11px] sm:text-xs"><span class="px-2 py-0.5 rounded-full border font-bold ${DIFC[t[1]] || DIFC["Fácil"]}">${esc(t[1])}</span><span class="inline-flex items-center gap-1 text-slateEco font-semibold">${ico("clock", "w-3.5 h-3.5")}${esc(t[2])}</span></span></button></li>`)).join("");
const reutilizar = sec("reutilizar", "py-12 sm:py-16 scroll-mt-20",
  encabezado("Reutiliza", "Qué hacer con lo que tienes en casa", `${nTut} ideas con paso a paso para darle una segunda vida a botellas, cajas, frascos, latas, ropa y más. Marca los que practiques: cada uno suma 15 puntos y ayuda a tu planeta.`) +
  `<div class="relative max-w-md mb-4 reveal"><label for="tut-q" class="sr-only">Buscar un tutorial</label><span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slateEco">${ico("search", "w-5 h-5")}</span><input id="tut-q" type="search" autocomplete="off" placeholder="Busca: botella, caja, frasco, lata, camiseta…" class="w-full min-h-[52px] pl-11 pr-4 rounded-xl bg-white border border-borderEco text-base focus:outline-none focus:border-emeraldEco focus:ring-2 focus:ring-emeraldEco/20"></div>
<div class="relative max-w-md mb-4 sm:hidden reveal"><label for="tut-mat" class="block text-xs font-extrabold uppercase tracking-wide text-slateEco mb-1.5">Material</label><span class="pointer-events-none absolute left-3.5 bottom-[15px] text-emeraldEco" aria-hidden="true">${ico("recycle", "w-5 h-5")}</span><select id="tut-mat" class="w-full min-h-[52px] pl-11 pr-11 rounded-xl bg-white border border-borderEco text-base font-bold text-forest appearance-none focus:outline-none focus:border-emeraldEco focus:ring-2 focus:ring-emeraldEco/20"><option value="todos">Todos los materiales (${nTut})</option>${MAT_ORDEN.map((k) => `<option value="${k}">${esc(MAT[k].n)} (${MAT[k].tuts.length})</option>`).join("")}</select><span class="pointer-events-none absolute right-3.5 bottom-[15px] text-forest" aria-hidden="true">${ico("down", "w-5 h-5")}</span></div>
<div class="hidden sm:flex sm:flex-wrap gap-2 mb-6 reveal" role="group" aria-label="Filtrar por material">${filtros}</div>
<p id="tut-cuenta" class="text-sm font-semibold text-slateEco mb-3" aria-live="polite">Mostrando ${nTut} tutoriales</p>
<ul id="tut-lista" class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">${tutCards}</ul>
<div id="tut-mas-caja" class="mt-6 text-center"><button type="button" id="tut-mas" data-act="tut-mas" class="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-xl bg-white hover:bg-sage border border-borderEco text-forest font-bold transition-colors">Ver los ${nTut} tutoriales ${ico("down", "w-5 h-5")}</button></div>
<p id="tut-vacio" class="hidden mt-4 rounded-2xl bg-white border border-borderEco p-5 text-sm text-slateEco">No encontré tutoriales con esa palabra. Prueba con otra: botella, caja, frasco, lata, hoja, tela…</p>`);

/* ---------- Proyectos de la Red (videos de los compañeros) ---------- */
const paso = (n, t) => `<li class="flex items-start gap-3"><span class="w-8 h-8 shrink-0 rounded-full bg-forest text-white text-sm font-extrabold flex items-center justify-center">${n}</span><span class="pt-1 text-sm text-ink leading-snug">${t}</span></li>`;
const aportes = sec("aportes", "py-12 sm:py-16 scroll-mt-20",
  encabezado("Proyectos de la Red", "Aprendemos juntos, paso a paso", "Videos de compañeros del centro y de toda la zona que muestran cómo hicieron escobas, macetas y otros objetos con materiales reciclados. Cada video se publica cuando el equipo lo revisa.") +
  `<div class="rounded-2xl bg-sage border border-borderEco p-5 sm:p-6 mb-6 grid gap-5 lg:grid-cols-12 lg:items-center reveal"><div class="lg:col-span-8"><h3 class="font-display font-extrabold text-lg text-forest mb-3">¿Hiciste un proyecto con materiales reciclados?</h3><ol class="grid gap-3 sm:grid-cols-3">${paso(1, "Grábalo paso a paso, con los materiales y lo que se aprende.")}${paso(2, "Súbelo a YouTube como «No listado» o «Público».")}${paso(3, "Pega aquí el enlace con un título y una descripción.")}</ol></div><div class="lg:col-span-4 lg:text-right"><button type="button" data-act="subir-video" class="inline-flex items-center justify-center gap-2 w-full lg:w-auto min-h-[52px] px-6 rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold transition-colors">${ico("video", "w-5 h-5")}Compartir mi video</button></div></div>
<ul id="vid-lista" class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-live="polite"><li class="col-span-full text-sm text-slateEco">Cargando…</li></ul>`);

/* ---------- Comunidad ---------- */
const ALBUM_CAT = "Álbum"; // las fotos de GAL con esta categoría salen en el carrusel «Vecinos usando ECOACCIÓN»
const albumFotos = GAL.map((p, i) => [p, i]).filter(([p]) => p.cat == ALBUM_CAT);
const albumCuerpo = albumFotos.length ? `<div id="album" class="reveal"><div class="hidden sm:flex justify-end gap-2 mb-3"><button type="button" data-act="album-mov" data-d="-1" aria-label="Foto anterior" class="w-11 h-11 rounded-xl bg-white border border-borderEco text-forest hover:bg-sage flex items-center justify-center">${ico("arrowr", "w-5 h-5").replace("<svg", "<svg style=\"transform:rotate(180deg)\"")}</button><button type="button" data-act="album-mov" data-d="1" aria-label="Foto siguiente" class="w-11 h-11 rounded-xl bg-white border border-borderEco text-forest hover:bg-sage flex items-center justify-center">${ico("arrowr", "w-5 h-5")}</button></div>
<ul id="album-pista" class="relative flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0" style="scrollbar-width:none;scroll-padding:0 1rem">${albumFotos.map(([p, i]) => `<li class="snap-center shrink-0 w-[78%] sm:w-[46%] lg:w-[31%]"><button type="button" data-act="album-foto" data-i="${i}" class="group relative block w-full aspect-[4/3] rounded-2xl overflow-hidden border border-borderEco bg-borderEco/40 focus:outline-none"><img src="${esc(p.url)}" alt="${esc(p.t)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover object-top"><span class="absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/75 to-transparent text-left"><span class="block text-sm font-bold text-white leading-snug">${esc(p.t)}</span></span></button></li>`).join("")}</ul>
<div id="album-puntos" class="flex justify-center gap-1.5 mt-3" aria-hidden="true"></div></div>` : "";
const vecinos = albumFotos.length ? sec("vecinos", "py-12 sm:py-16 bg-sage/60 border-y border-borderEco scroll-mt-20", encabezado("Vecinos usando ECOACCIÓN", "Así lo usan en el barrio", "Fotos de vecinos de San Roque usando la plataforma. Desliza para verlas todas y toca una para verla grande.") + albumCuerpo) : "";
const gcats = ["Todas", ...GC.filter((c) => GAL.some((p) => p.cat == c))];
const galFotos = GAL.map((p, i) => `<li data-cat="${esc(p.cat)}"${p.cat == ALBUM_CAT ? ' class="hidden"' : ""}><button type="button" data-act="foto-fija" data-i="${i}" class="group relative block w-full aspect-[4/3] rounded-2xl overflow-hidden border border-borderEco bg-borderEco/40 focus:outline-none"><img src="${esc(p.url)}" alt="${esc(p.t)}" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"><span class="absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/75 to-transparent text-left"><span class="block text-[11px] font-extrabold uppercase tracking-wide text-emerald-200">${esc(p.cat)}</span><span class="block text-sm font-bold text-white leading-snug">${esc(p.t)}</span></span></button></li>`).join("");
const comunidad = sec("comunidad", "py-12 sm:py-16 bg-white border-y border-borderEco scroll-mt-20",
  encabezado("Comunidad", "San Roque: nuestro barrio en acción", "El planeta es nuestra casa, y nuestro barrio es el lugar donde podemos comenzar a transformarlo. Mira lo que hemos visto y hecho, y comparte lo tuyo.") +
  `<div class="flex flex-wrap gap-2 mb-5 reveal" role="group" aria-label="Filtrar fotos por categoría">${gcats.map((c, k) => `<button type="button" data-act="filtro-gal" data-c="${esc(c)}" aria-pressed="${k == 0}" class="filtro-gal min-h-[44px] px-4 rounded-xl border text-sm font-bold transition-colors ${k == 0 ? "bg-forest text-white border-forest" : "bg-white text-forest border-borderEco hover:bg-sage"}">${esc(c)}</button>`).join("")}</div>
<ul id="gal-fija" class="grid gap-3 grid-cols-2 lg:grid-cols-3">${galFotos}</ul>
<div class="mt-12 grid gap-8 lg:grid-cols-12">
<div class="lg:col-span-7"><div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h3 class="font-display font-extrabold text-xl text-forest">Fotos de la comunidad</h3><button type="button" data-act="subir-foto" class="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-forest hover:bg-emeraldEco text-white font-bold text-sm transition-colors">${ico("camera", "w-5 h-5")}Subir una foto</button></div>
<p class="text-sm text-slateEco mb-4">Aquí aparecen las fotos que comparten los vecinos. El equipo las revisa antes de publicarlas.</p><div id="gal-com" class="grid gap-3 grid-cols-2 sm:grid-cols-3" aria-live="polite"><p class="col-span-full text-sm text-slateEco">Cargando…</p></div></div>
<div class="lg:col-span-5"><div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h3 class="font-display font-extrabold text-xl text-forest">Lo que dicen los vecinos</h3><button type="button" data-act="dejar-resena" class="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-white hover:bg-sage border border-borderEco text-forest font-bold text-sm transition-colors">${ico("star", "w-5 h-5 text-amberEco")}Dejar reseña</button></div><div id="res-resumen" class="mb-3 text-sm font-semibold text-slateEco" aria-live="polite"></div><div id="res-lista" class="space-y-3"><p class="text-sm text-slateEco">Cargando…</p></div></div></div>`);

/* ---------- Impacto ---------- */
const metrica = (id, ic, t) => `<div class="rounded-2xl bg-white border border-borderEco p-4 sm:p-5 shadow-card reveal"><span class="w-10 h-10 rounded-xl bg-sage text-emeraldEco flex items-center justify-center">${ico(ic)}</span><p id="${id}" class="mt-3 font-display font-extrabold text-3xl text-forest leading-none">–</p><p class="mt-1 text-xs sm:text-sm font-semibold text-slateEco">${t}</p></div>`;
const impacto = sec("impacto", "py-12 sm:py-16 scroll-mt-20",
  encabezado("Impacto y ranking", "Lo que estamos logrando juntos", "Números reales de la comunidad que usa la plataforma y la tabla de quienes más cuidan el planeta. Las metas son objetivos, no resultados.") +
  `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${metrica("m-personas", "users", "personas han ingresado")}${metrica("m-cuentas", "user", "cuentas creadas")}${metrica("m-fotos", "camera", "fotos compartidas")}${metrica("m-resenas", "star", "reseñas publicadas")}</div>
<div id="metas" class="mt-4 rounded-2xl bg-white border border-borderEco p-5 shadow-card reveal"><p class="text-sm text-slateEco">Cargando metas…</p></div>
<div class="mt-10 reveal"><h3 class="font-display font-extrabold text-xl text-forest mb-1">Ranking de vecinos</h3><p class="text-sm text-slateEco mb-5">Los puntos son la suma de tu mejor nota en cada micro-taller. Mientras más talleres hagas y mejor te vaya, más subes.</p></div>
<div id="ranking" aria-live="polite"><div class="rounded-2xl bg-white border border-borderEco p-5 text-sm text-slateEco">Cargando…</div></div>`);

/* ---------- Planeta hoy y Acerca ---------- */
const planetaHoy = sec("planeta", "py-12 sm:py-16 bg-white border-y border-borderEco scroll-mt-20", `<div class="legacy" id="planeta-hoy"><p class="text-sm text-slateEco">Cargando datos de Sahagún…</p></div>`);
const acerca = sec("acerca", "py-12 sm:py-16 scroll-mt-20",
  encabezado("Sobre el proyecto", "ECOACCIÓN SAN ROQUE", "Pequeñas acciones, grandes cambios. San Roque, Sahagún, Córdoba, Colombia.") +
  `<div class="grid gap-4 md:grid-cols-2">${[
    ["Problemática", "Manejo inadecuado de residuos sólidos y poca información práctica para separarlos."],
    ["Objetivo general", "Promover la educación ambiental comunitaria mediante microtalleres digitales."],
    ["Objetivos específicos", "Enseñar a separar, reutilizar y transformar residuos; evaluar el aprendizaje; motivar acciones en el barrio."],
    ["Solución", "Folletos de material reutilizado con código QR que llevan a esta plataforma."],
    ["Impacto esperado", "Hábitos ambientales y participación comunitaria."],
    ["Diseñada y elaborada por", `<a class="inline-flex items-center min-h-[44px] font-bold text-emeraldEco underline underline-offset-2" href="${URL_CARTONET}" target="_blank" rel="noopener">Cartonet</a>, emprendimiento de soluciones tecnológicas ambientales.`],
  ].map(([t, x]) => `<article class="reveal rounded-2xl bg-white border border-borderEco p-5 shadow-card"><h3 class="font-display font-extrabold text-forest">${t}</h3><p class="mt-1 text-sm text-slateEco leading-relaxed">${x}</p></article>`).join("")}</div>`);

/* ---------- Estructura general ---------- */
const NAV = [["reciclar", "Reciclar"], ["curiosidades", "Datos curiosos"], ["talleres", "Micro-talleres"], ["reutilizar", "Reutiliza"], ["aportes", "Proyectos"], ...(albumFotos.length ? [["vecinos", "Vecinos"]] : []), ["comunidad", "Comunidad"], ["impacto", "Ranking"]];
const MENU_MOVIL = [["inicio", "Inicio", "home"], ["reciclar", "Reciclar", "recycle"], ["curiosidades", "Datos curiosos", "bulb"], ["talleres", "Micro-talleres", "book"], ["reutilizar", "Reutiliza", "wrench"], ["aportes", "Proyectos de la Red", "video"], ...(albumFotos.length ? [["vecinos", "Vecinos usando ECOACCIÓN", "camera"]] : []), ["comunidad", "Comunidad", "users"], ["impacto", "Impacto y ranking", "trophy"], ["planeta", "El planeta hoy", "globe"], ["acerca", "Sobre el proyecto", "info"]];
const BOTTOM = [["inicio", "Inicio", "home"], ["reciclar", "Reciclar", "recycle"], ["talleres", "Talleres", "book"], ["reutilizar", "Reutiliza", "wrench"], ["comunidad", "Comunidad", "users"]];
const desc = "ECOACCIÓN SAN ROQUE: plataforma comunitaria de educación ambiental del barrio San Roque (Sahagún, Córdoba). Aprende a reciclar, reutiliza lo que tienes en casa y supera micro-talleres.";
const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ECOACCIÓN SAN ROQUE – Pequeñas acciones, grandes cambios</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#14452F">
<link rel="canonical" href="${URL_SITIO}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:locale" content="es_CO"><meta property="og:site_name" content="ECOACCIÓN SAN ROQUE">
<meta property="og:title" content="ECOACCIÓN SAN ROQUE – Pequeñas acciones, grandes cambios">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${URL_SITIO}img/og-ecoaccion.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ECOACCIÓN SAN ROQUE: educación ambiental en el barrio San Roque, Sahagún"><meta property="og:url" content="${URL_SITIO}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="fonts/plus-jakarta-sans-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/app.css">
<link rel="stylesheet" href="css/legacy.css">
<script>document.documentElement.classList.add("js");try{if(localStorage.getItem("eco_texto")==="grande")document.documentElement.classList.add("large-text")}catch(e){}</script>
</head>
<body class="bg-warmwhite text-ink pb-nav lg:pb-0 selection:bg-emeraldEco/15 selection:text-forest overflow-x-hidden">
<a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:text-forest focus:px-4 focus:py-3 focus:rounded-xl focus:shadow-soft">Saltar al contenido</a>
<div class="bg-forest-deep text-white text-xs"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between min-h-[44px] gap-3"><a id="volverC" href="${URL_CARTONET}" class="inline-flex items-center gap-1.5 min-h-[44px] font-semibold text-emerald-200 hover:text-white transition-colors">${ico("arrowl", "w-4 h-4")}Volver a Cartonet</a><span class="hidden sm:inline text-white/60">Una iniciativa de educación ambiental para el barrio San Roque</span></div></div>
<div id="team-bar" class="hidden bg-forest text-white border-b border-white/15"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2"><p class="text-xs sm:text-sm flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>Sesión de equipo: <strong id="team-label" class="text-emerald-300"></strong></p><button id="team-toggle" type="button" data-act="modo-equipo" class="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-emeraldEco hover:bg-emerald-600 text-white font-semibold text-xs sm:text-sm transition-colors"><span id="team-toggle-t">Ver sitio como vecino</span></button></div></div>
<header class="sticky top-0 z-40 w-full bg-warmwhite/95 backdrop-blur-md border-b border-borderEco"><div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8"><div class="flex items-center justify-between min-h-[4.25rem] py-2 gap-2 sm:gap-3">
<a href="#inicio" class="flex items-center gap-2.5 group rounded-xl py-1 shrink-0"><span class="w-10 h-10 rounded-xl bg-forest text-emerald-300 flex items-center justify-center shadow-sm group-hover:bg-emeraldEco group-hover:text-white transition-colors">${ico("leaf")}</span><span class="leading-tight w-[86px] sm:w-auto"><span class="block font-display font-extrabold text-[13px] sm:text-base tracking-tight text-forest">ECOACCIÓN SAN ROQUE</span><span class="hidden sm:block text-[11px] font-medium text-slateEco">Sahagún, Córdoba</span></span></a>
<nav id="nav-principal" class="hidden xl:flex items-center gap-5 whitespace-nowrap" aria-label="Navegación principal">${NAV.map(([k, n]) => `<a href="#${k}" data-nav="${k}" class="text-sm font-semibold text-slateEco hover:text-forest transition-colors py-2 border-b-2 border-transparent">${n}</a>`).join("")}</nav>
<div class="flex items-center gap-1.5 sm:gap-2">
<button id="btn-texto" type="button" data-act="texto" aria-pressed="false" title="Aumentar o restablecer el tamaño del texto" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white border border-borderEco text-forest text-sm font-extrabold hover:bg-sage transition-colors"><span>A+</span><span class="hidden sm:inline font-semibold whitespace-nowrap">Texto grande</span></button>
<button id="btn-entrar" type="button" data-act="entrar" aria-label="Ingresar o crear cuenta" class="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl bg-forest hover:bg-emeraldEco text-white text-sm font-semibold transition-colors shadow-sm">${ico("user", "w-5 h-5 sm:w-4 sm:h-4")}<span class="max-[440px]:hidden">Ingresar</span></button>
<div id="barra-usuario" class="hidden items-center gap-1.5 sm:gap-2"><button id="chip-usuario" type="button" data-act="mi-cuenta" class="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl bg-white border border-borderEco shadow-card hover:bg-sage transition-colors">${ico("user", "w-5 h-5 text-forest")}<span id="chip-nombre" class="hidden sm:inline text-sm font-bold text-forest max-w-[130px] truncate">Usuario</span><span id="chip-pct" class="px-2 py-0.5 rounded-full bg-sage text-forest text-xs font-extrabold">50%</span><span id="chip-camp" class="hidden relative">${ico("bell", "w-4 h-4 text-amberEco")}<i id="chip-n" class="absolute -top-2 -right-2 not-italic bg-red-600 text-white rounded-full text-[10px] font-bold leading-none px-1 py-0.5"></i></span></button>
<button id="btn-salir" type="button" data-act="salir" title="Cerrar sesión para cambiar de persona" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-sm font-semibold transition-colors">${ico("logout", "w-4 h-4")}<span class="hidden md:inline">Cerrar sesión</span></button></div>
<button id="btn-menu" type="button" data-act="menu" aria-expanded="false" aria-controls="menu-movil" aria-label="Abrir menú" class="xl:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl bg-white border border-borderEco text-forest hover:bg-sage">${ico("menu", "w-6 h-6")}</button>
</div></div>
<div id="menu-movil" class="hidden xl:hidden border-t border-borderEco pb-3"><ul class="grid sm:grid-cols-2 gap-1 pt-2">${MENU_MOVIL.map(([k, n, ic]) => `<li><a href="#${k}" data-act="cerrar-menu" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-forest font-semibold hover:bg-sage">${ico(ic, "w-5 h-5 text-emeraldEco")}${n}</a></li>`).join("")}</ul></div></div></header>
<main id="contenido">
<div id="vista-sitio">
${hero}
${avisos}
${reciclar}
${curiosidades}
${talleres}
${reutilizar}
${aportes}
${vecinos}
${comunidad}
${impacto}
${planetaHoy}
${acerca}
</div>
<section id="vista-panel" class="hidden py-8 sm:py-12 min-h-[70vh]"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><div class="legacy"><h1 id="panel-titulo">Mi panel</h1><div id="adm">Cargando…</div></div></div></section>
</main>
<footer class="bg-forest text-white"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid gap-8 md:grid-cols-3">
<div><p class="font-display font-extrabold text-lg">ECOACCIÓN SAN ROQUE</p><p class="mt-2 text-sm text-emerald-100/80 leading-relaxed">San Roque, Sahagún, Córdoba, Colombia.<br>Pequeñas acciones, grandes cambios.</p></div>
<nav aria-label="Pie de página"><p class="font-display font-bold mb-2">Explora</p><ul class="grid grid-cols-2 gap-x-4 text-sm text-emerald-100/80">${MENU_MOVIL.map(([k, n]) => `<li><a class="inline-flex items-center min-h-[44px] hover:text-white" href="#${k}">${n}</a></li>`).join("")}</ul></nav>
<div><p class="font-display font-bold mb-2">Diseñada y elaborada por</p><a href="${URL_CARTONET}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 min-h-[44px] text-sm font-bold text-emerald-300 hover:text-white">Cartonet ${ico("ext", "w-4 h-4")}</a><p class="mt-1 text-sm text-emerald-100/80">Emprendimiento de soluciones tecnológicas ambientales.</p></div></div>
<div class="border-t border-white/10"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100/70"><span>© 2026 ECOACCIÓN SAN ROQUE · Cartonet</span></div></div></footer>
<nav id="nav-inferior" class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-borderEco shadow-lg" aria-label="Navegación móvil"><ul class="grid grid-cols-5 h-16 pb-[env(safe-area-inset-bottom,0px)]">${BOTTOM.map(([k, n, ic]) => `<li><a href="#${k}" data-nav="${k}" class="h-16 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-slateEco min-w-[44px]">${ico(ic, "w-6 h-6")}${n}</a></li>`).join("")}</ul></nav>
<button id="subir" type="button" data-act="arriba" aria-label="Volver arriba" class="fixed right-4 bottom-24 lg:bottom-6 z-30 w-12 h-12 rounded-full bg-white border border-borderEco shadow-soft text-forest flex items-center justify-center opacity-0 pointer-events-none transition-opacity">${ico("arrowu", "w-5 h-5")}</button>
<dialog id="dlg" class="m-auto w-full"><div id="dc" class="legacy"></div></dialog>
<div id="toast" role="status" aria-live="polite" class="fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-8 z-[90] max-w-[92vw] bg-forest text-white font-semibold text-sm rounded-2xl px-5 py-3 shadow-soft opacity-0 pointer-events-none transition-opacity text-center"></div>
<noscript><p style="padding:16px;text-align:center;background:#fff3c4">Para hacer los micro-talleres, crear tu cuenta y subir fotos necesitas activar JavaScript. Todo el contenido de arriba se puede leer sin él.</p></noscript>
<script src="js/config.js"></script>
<script src="js/iconos.js"></script>
<script src="js/nube.js"></script>
<script src="js/datos/reciclaje.js"></script>
<script src="js/datos/talleres.js"></script>
<script src="js/datos/talleres2.js"></script>
<script src="js/datos/galeria.js"></script>
<script src="js/datos/casa.js"></script>
<script src="js/datos/residuos.js"></script>
<script src="js/util.js"></script>
<script src="js/planeta-interactivo.js"></script>
<script src="js/planeta-hoy.js"></script>
<script src="js/admin.js"></script>
<script src="js/sitio.js"></script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
console.log("index.html", html.length, "bytes");
