/* ============================================================
PANEL DEL EQUIPO (#adm): moderación, calificaciones, usuarios, actividad, visitas y metas.
   Solo entra quien tenga rol administrador o máster (lo decide la base de datos, no esta pantalla).
   Duván (Administrador): aprueba fotos y reseñas, ve calificaciones y visitas.
   Jesús (máster): todo lo anterior + rechazar, borrar, roles, actividad, metas y limpieza.
   Usa los estilos del bloque .legacy (css/legacy.css), retocados con los colores nuevos.
   ============================================================ */
let ADM = { resenas: [], fotos: [] },
  ADM_TAB = "pend";
function admTab(t) {
  ADM_TAB = t;
  admRender();
}
function graficaDias(d) {
  const mx = Math.max(1, ...d.map((x) => +x.ingresos));
  return `<div class="chart" role="img" aria-label="Ingresos y personas por día, últimos ${d.length} días">${d
    .map(
      (x) =>
        `<div class="col"><span class="n">${x.ingresos}</span><div class="bars"><i class="b1" style="height:${(x.ingresos * 100) / mx}%"></i><i class="b2" style="height:${(x.personas * 100) / mx}%"></i></div><span class="d">${String(x.dia).slice(8, 10)}</span></div>`,
    )
    .join("")}</div><p class="note"><span class="lg b1"></span> Ingresos · <span class="lg b2"></span> Personas distintas</p>`;
}
const deQuien = (x) => (x.perfiles && x.perfiles.usuario ? ` (@${esc(x.perfiles.usuario)})` : "");
const itemRes = (r, pub) =>
  `<div class="card rv">${estr(r.estrellas)}<p>${esc(r.comentario)}</p><p class="note"><b>${esc(r.nombre)}</b>${deQuien(r)} · ${fecha(r.creada)}</p>${acciones("resenas", r.id, pub)}</div>`;
const itemFoto = (f, pub) =>
  `<div class="card rv"><img src="${esc(f.url)}" alt="${esc(f.titulo)}" style="width:100%;max-width:260px;border-radius:10px;display:block"><p><b>${esc(f.titulo)}</b>${f.descripcion ? "<br>" + esc(f.descripcion) : ""}</p><p class="note">${esc(f.categoria)} · <b>${esc(f.nombre)}</b>${deQuien(f)} · ${fecha(f.creada)}</p>${acciones("fotos", f.id, pub)}</div>`;
const acciones = (t, id, pub) =>
  esAdmin()
    ? `<div>${pub ? `<button class="btn o" onclick="admAcc('${t}','${id}','ocultar')">Ocultar</button>` : `<button class="btn" onclick="admAcc('${t}','${id}','publicar')">✔ Aprobar y publicar</button>`}<button class="btn o bad" onclick="admAcc('${t}','${id}','borrar',this)">${pub ? "Borrar" : "✖ Rechazar"}</button></div>`
    : pub
      ? `<p class="note">Publicada · ocultar o borrar lo hace el administrador máster.</p>`
      : `<div><button class="btn" onclick="admAcc('${t}','${id}','publicar')">✔ Aprobar y publicar</button></div><p class="note">Rechazar o borrar lo hace el administrador máster.</p>`;

async function admRender(nota) {
  const box = $("#adm");
  if (!box) return;
  const p = U();
  if (!p) {
    box.innerHTML = pedirCuenta("Entra con tu cuenta de administrador o subadministrador para ver el panel.");
    return;
  }
  if (!esStaff()) {
    box.innerHTML = `<div class="fb errm" role="alert">Tu cuenta (<b>${esc(p.usuario)}</b>) no tiene permiso para ver este panel.</div><p><a class="btn" href="#cuenta">Volver a mi cuenta</a></p>`;
    return;
  }
  const admin = esAdmin();
  box.innerHTML = "Cargando panel…";
  let barra = "";   // la barra de pestañas: si una pestaña falla, se sigue mostrando para poder volver a las demás
  try {
    const r = await Nube.resumen(),
      npend = (+r.pendientes_fotos || 0) + (+r.pendientes_resenas || 0);
    PEND = npend;
    pintarChip();
    const tabs = [["pend", `Pendientes${npend ? " (" + npend + ")" : ""}`], ["notas", "Progreso"], ["pub", "Publicaciones"], ["proy", "Proyectos de la Red"], ...(admin ? [["usuarios", "Usuarios"], ["act", "Actividad"]] : []), ["visitas", admin ? "Visitas y metas" : "Visitas"]];
    if (!tabs.some((t) => t[0] == ADM_TAB)) ADM_TAB = "pend";
    barra = `<p><span class="rol rol-${p.rol}">${ROLES[p.rol]}</span> <button class="btn o" onclick="admRender()">↻ Actualizar</button></p>
<div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${ADM_TAB == k}" class="${ADM_TAB == k ? "on" : ""}" onclick="admTab('${k}')">${t}</button>`).join("")}</div>`;
    let cuerpo = "";
    if (ADM_TAB == "pend") {
      const [rs, fs] = await Promise.all([Nube.admin.lista("resenas"), Nube.admin.lista("fotos")]);
      ADM = { resenas: rs, fotos: fs };
      const pr = rs.filter((x) => !x.aprobada),
        pf = fs.filter((x) => !x.aprobada);
      cuerpo = `<h2>Por aprobar (${pr.length + pf.length})</h2>
<p><button class="btn o" onclick="activarNotificaciones()">Activar avisos en este dispositivo</button></p><p class="note">Con la página abierta se revisa cada 25 segundos y te sale un aviso cuando alguien sube algo. Para avisos aunque la página esté cerrada, usa el aviso por Telegram (ver guía).</p>
<h3>Fotos (${pf.length})</h3>${pf.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${pf.map((x) => itemFoto(x, false)).join("")}</div>` : `<p class="note">No hay fotos pendientes.</p>`}
<h3>Reseñas (${pr.length})</h3>${pr.length ? pr.map((x) => itemRes(x, false)).join("") : `<p class="note">No hay reseñas pendientes.</p>`}
<details class="card"><summary>Reseñas publicadas (${rs.length - pr.length})</summary>${rs.filter((x) => x.aprobada).map((x) => itemRes(x, true)).join("") || `<p class="note">Ninguna.</p>`}</details>
<details class="card"><summary>Fotos publicadas (${fs.length - pf.length})</summary><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${fs.filter((x) => x.aprobada).map((x) => itemFoto(x, true)).join("") || `<p class="note">Ninguna.</p>`}</div></details>`;
    } else if (ADM_TAB == "notas") {
      const [N, USR, FO, RS] = await Promise.all([Nube.admin.notasTodas(), Nube.admin.usuarios(), Nube.admin.lista("fotos"), Nube.admin.lista("resenas")]);
      const P = {};
      USR.filter((x) => x.rol == "vecino").forEach((x) => (P[x.usuario] = { u: x.usuario, nombre: x.nombre || "", cuenta: x.creada, t: {}, d: {}, att: 0, f: null, fotos: [], res: [] }));
      const de = (x) => (x.perfiles && x.perfiles.usuario) || "";
      N.forEach((n) => {
        const q = P[de(n)];
        if (!q) return;
        const total = +n.total || 5,
          ok = +n.correctas || 0,
          c = contribDe(ok, total),
          d = (q.d[n.taller] = q.d[n.taller] || { best: 0, att: 0, ok: 0, total, contrib: -99, f: n.creada });
        d.att++;
        d.best = Math.max(d.best, +n.puntaje || 0);
        if (c > d.contrib) { d.contrib = c; d.ok = ok; d.total = total; }
        if (n.creada > d.f) d.f = n.creada;
        q.t[n.taller] = d.best;
        q.att++;
        if (!q.f || n.creada > q.f) q.f = n.creada;
      });
      FO.forEach((x) => P[de(x)] && P[de(x)].fotos.push(x));
      RS.forEach((x) => P[de(x)] && P[de(x)].res.push(x));
      ADM_P = Object.values(P).map((q) => {
        const v = Object.values(q.t),
          suma = Object.values(q.d).reduce((a, d) => a + d.contrib, 0),
          fechas = [q.cuenta, q.f, ...q.fotos.map((x) => x.creada), ...q.res.map((x) => x.creada)].filter(Boolean).sort();
        return { ...q, hechos: v.length, prom: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null, plan: Math.max(0, Math.min(100, Math.round(50 + suma))), nivel: nivelDe(v.length), ult: fechas[fechas.length - 1] || "" };
      });
      ADM_PEND = { f: FO.filter((x) => !x.aprobada).length, r: RS.filter((x) => !x.aprobada).length };
      cuerpo = `<h2>Progreso de las personas</h2>
<div id="adm-resumen"></div>
<p class="note">Aquí ves a <b>todos los vecinos con cuenta</b>: qué talleres han hecho, qué notas sacaron, su planeta y si han subido fotos o reseñas. <b>Toca el usuario de una persona</b> para ver todo su perfil.</p>
<div class="card" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
<label style="flex:2;min-width:160px">Buscar<br><input id="af-q" type="search" placeholder="usuario o nombre" oninput="admFiltro()" style="width:100%;min-height:44px;border:1px solid #DCE5DF;border-radius:10px;padding:0 10px"></label>
<label style="flex:1;min-width:150px">Mostrar<br><select id="af-est" onchange="admFiltro()" style="width:100%;min-height:44px"><option value="todos">Todos</option><option value="conT">Con talleres hechos</option><option value="sinT">Sin talleres (solo crearon cuenta)</option><option value="comp">Terminaron los ${TW.length}</option><option value="conF">Subieron fotos</option><option value="conR">Dejaron reseña</option><option value="nada">Sin ninguna actividad</option></select></label>
<label style="flex:1;min-width:150px">Nivel<br><select id="af-niv" onchange="admFiltro()" style="width:100%;min-height:44px"><option value="">Todos</option>${NIVELES.map((n) => `<option>${esc(n[1])}</option>`).join("")}</select></label>
<label style="flex:1;min-width:150px">Ordenar por<br><select id="af-ord" onchange="admFiltro()" style="width:100%;min-height:44px"><option value="prom">Mejor promedio</option><option value="hechos">Más talleres</option><option value="plan">Mejor planeta</option><option value="rec">Actividad más reciente</option><option value="nom">Nombre</option></select></label>
</div>
<p><button class="btn" onclick="admDescargarNotas()">Descargar lo que se ve (Excel/CSV)</button></p>
<div id="adm-tabla"></div>`;
      setTimeout(admFiltro, 0);
    } else if (ADM_TAB == "pub") {
      const [AV, DC] = await Promise.all([Nube.admin.avisosTodos(), Nube.documentos()]);
      ADM_PUB = { av: AV, dc: DC };
      cuerpo = `<h2>Notas del día</h2>
<p class="note">Lo que publiques aquí aparece arriba en la página, para todos los vecinos. Úsalo para avisos: jornadas de limpieza, horarios de recolección, felicitaciones, recordatorios.</p>
<form class="card formc" onsubmit="admNotaNueva(event)">
<label>Título<br><input id="nt-titulo" maxlength="120" required placeholder="Ej.: Jornada de limpieza este sábado" style="width:100%;min-height:44px"></label>
<label>Mensaje<br><textarea id="nt-texto" maxlength="2000" rows="4" required placeholder="Escribe el aviso…" style="width:100%"></textarea></label>
<label><input type="checkbox" id="nt-fijo"> Fijar arriba (aparece primero)</label>
<p><button class="btn">Publicar nota</button></p></form>
${AV.length ? AV.map((a) => `<div class="card"><p><b>${esc(a.titulo)}</b> ${a.fijado ? '<span class="rol rol-vecino">Fijada</span>' : ""} ${a.publicada ? "" : '<span class="rol rol-sub_admin">Oculta</span>'}<br><span class="note">${fecha(a.creada)}</span></p><p style="white-space:pre-line">${esc(a.texto)}</p>
<button class="btn o" onclick="admNotaAcc('${a.id}','fijar',this)">${a.fijado ? "Quitar fijado" : "Fijar arriba"}</button> <button class="btn o" onclick="admNotaAcc('${a.id}','ocultar',this)">${a.publicada ? "Ocultar" : "Volver a mostrar"}</button> <button class="btn o" onclick="admNotaAcc('${a.id}','borrar',this)">Borrar</button></div>`).join("") : `<p class="note">Todavía no has publicado notas.</p>`}
<h2>Manual y documentos (PDF)</h2>
<p class="note">Sube aquí el manual de usuario u otros documentos. Los vecinos los abren desde la página, sin descargar nada aparte. Para cambiar el manual: sube el nuevo y borra el anterior.</p>
<form class="card formc" onsubmit="admDocNuevo(event)">
<label>Título<br><input id="dc-titulo" maxlength="120" required value="Manual de usuario" style="width:100%;min-height:44px"></label>
<label>Descripción corta (opcional)<br><input id="dc-desc" maxlength="300" placeholder="Ej.: Cómo usar ECOACCIÓN paso a paso" style="width:100%;min-height:44px"></label>
<label>Archivo PDF (máximo 10 MB)<br><input id="dc-file" type="file" accept="application/pdf,.pdf" required></label>
<p><button class="btn">Subir documento</button></p></form>
${DC.length ? DC.map((d) => `<div class="card"><p><b>${esc(d.titulo)}</b><br><span class="note">${esc(d.descripcion || "")} · ${fecha(d.creada)}${d.tamano ? " · " + Math.round(d.tamano / 1024) + " KB" : ""}</span></p><p><a class="btn o" href="${esc(d.url)}" target="_blank" rel="noopener">Abrir</a> <button class="btn o" onclick="admDocBorrar('${d.id}',this)">Borrar</button></p></div>`).join("") : `<p class="note">No hay documentos subidos.</p>`}`;
    } else if (ADM_TAB == "proy") {
      const PL = await Nube.admin.proyectosTodos().catch((e) => {
        throw new Error("Falta activar esta función en Supabase: ejecuta el archivo sql/proyectos-red.sql en el SQL Editor (ver la guía, sección 7b).");
      });
      ADM_PROY = PL;
      cuerpo = `<h2>Proyectos de la Red</h2>
<p class="note">Aquí publicas los <b>videos y las imágenes</b> de los proyectos de los compañeros del centro y de la zona (escobas, macetas, tutoriales…). Aparecen en la página en la sección <b>Proyectos</b>. Puedes poner solo el video de YouTube, solo una imagen, o las dos. <b>Los videos deben estar en YouTube como «No listado» o «Público»</b> (si están «Privado» no se pueden ver).</p>
<form class="card formc" onsubmit="admProyectoNuevo(event)">
<label>Tipo<br><select id="pr-tipo" style="width:100%;min-height:44px"><option>Tutorial</option><option>Experiencia</option><option>Testimonio</option></select></label>
<label>Título<br><input id="pr-titulo" maxlength="80" required placeholder="Ej.: Cómo hacer una escoba con botellas" style="width:100%;min-height:44px"></label>
<label>Descripción (qué materiales usó y qué se aprende)<br><textarea id="pr-desc" maxlength="600" rows="4" placeholder="Ej.: Con botellas plásticas y un palo de madera se hace una escoba en 6 pasos." style="width:100%"></textarea></label>
<label>Quién lo hizo (compañero o grupo)<br><input id="pr-autor" maxlength="60" placeholder="Ej.: Laura Gómez" style="width:100%;min-height:44px"></label>
<label>Centro o zona (opcional)<br><input id="pr-centro" maxlength="60" placeholder="Ej.: CCAV Sahagún" style="width:100%;min-height:44px"></label>
<label>Enlace del video de YouTube (opcional)<br><input id="pr-link" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" style="width:100%;min-height:44px"></label>
<label>Imagen (opcional, se reduce de tamaño sola)<br><input id="pr-img" type="file" accept="image/*"></label>
<p><button class="btn">Publicar proyecto</button></p></form>
${PL.length ? PL.map((p) => `<div class="card">${p.video_id || p.url ? `<img src="${esc(p.url || "https://i.ytimg.com/vi/" + p.video_id + "/hqdefault.jpg")}" alt="" style="width:100%;max-width:260px;border-radius:10px;display:block">` : ""}<p><b>${esc(p.titulo)}</b> ${p.publicada ? "" : '<span class="rol rol-sub_admin">Oculto</span>'}<br><span class="note">${esc(p.tipo)}${p.autor ? " · " + esc(p.autor) : ""}${p.centro ? " · " + esc(p.centro) : ""} · ${fecha(p.creada)}${p.video_id ? " · con video" : ""}${p.url ? " · con imagen" : ""}</span></p>${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ""}<p><button class="btn o" onclick="admProyectoAcc('${p.id}','ocultar',this)">${p.publicada ? "Ocultar" : "Volver a mostrar"}</button>${admin ? ` <button class="btn o bad" onclick="admProyectoAcc('${p.id}','borrar',this)">Borrar</button>` : ""}</p></div>`).join("") : `<p class="note">Todavía no has publicado proyectos.</p>`}`;
    } else if (ADM_TAB == "act") {
      const A = await Nube.admin.actividad();
      ACT = A;
      cuerpo = actividadVista();
    } else if (ADM_TAB == "usuarios") {
      const L = await Nube.admin.usuarios();
      cuerpo = `<h2>Usuarios (${L.length})</h2><p class="note">Aquí nombras a los administradores. <b>Administrador máster</b>: todos los permisos (eres tú). <b>Administrador</b> (Duván): aprueba fotos y reseñas y ve calificaciones y visitas; no rechaza, no borra, no cambia roles ni metas y no ve la actividad. Cuando cambies un rol, esa persona debe cerrar sesión y volver a entrar. Solo tú puedes eliminar cuentas.</p><div class="tablaw"><table class="tabla"><thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Creada</th><th>Acción</th></tr></thead><tbody>${L.map(
        (x) =>
          `<tr><td>@${esc(x.usuario)}</td><td>${esc(x.nombre)}</td><td>${
            x.id == p.id
              ? `<span class="rol rol-admin">Administrador máster (tú)</span>`
              : `<select onchange="admRol('${x.id}',this.value,this)" aria-label="Rol de ${esc(x.usuario)}">${["vecino", "sub_admin", "master_admin"].map((r) => `<option value="${r}"${x.rol == r ? " selected" : ""}>${ROLES[r]}</option>`).join("")}</select>`
          }</td><td>${fecha(x.creada)}</td><td>${x.id == p.id || x.rol == "master_admin" ? `<span class="note">—</span>` : `<button class="btn o chico" onclick="admClave('${x.id}','${esc(x.usuario)}')" aria-label="Restablecer la contraseña de ${esc(x.usuario)}">Restablecer clave</button> <button class="btn o chico peligro" onclick="admBorrarUsuario('${x.id}','${esc(x.usuario)}')" aria-label="Eliminar la cuenta de ${esc(x.usuario)}">Eliminar</button>`}</td></tr>`,
      ).join("")}</tbody></table></div>
<div class="card peligro-card"><h3 style="margin-top:0">Limpiar las cuentas de prueba</h3><p class="note">Elimina <b>todas las cuentas de vecinos</b> con sus calificaciones, reseñas y fotos. <b>Tu cuenta y las de administradores no se tocan.</b> Úsalo después de las pruebas para dejar la página limpia. No se puede deshacer.</p><button class="btn peligro-btn" onclick="admLimpiar()">Limpiar cuentas de vecinos…</button></div>`;
    } else {
      const dias = await Nube.admin.porDia(14),
        m = r.metas || {};
      cuerpo = `<h2>Visitas</h2><div class="grid"><div class="card"><div class="big">${r.personas}</div>Personas distintas</div><div class="card"><div class="big">${r.ingresos}</div>Ingresos totales</div><div class="card"><div class="big">${r.cuentas ?? "–"}</div>Cuentas creadas</div><div class="card"><div class="big">${r.resenas}</div>Reseñas publicadas${r.resenas ? ` · ${String(r.promedio).replace(".", ",")} ` : ""}</div><div class="card"><div class="big">${r.fotos}</div>Fotos publicadas</div></div>
<h3>Últimos 14 días <span class="note">(número = día del mes)</span></h3><div class="card">${graficaDias(dias)}<p class="note">«Personas distintas» cuenta cada navegador una vez; si alguien entra desde dos celulares, cuenta como dos.</p></div>
<h2>Metas</h2>${admin ? "" : `<p class="note">Solo el administrador máster puede cambiar las metas.</p>`}<form class="card formc" onsubmit="admMetas(event)"><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${[["meta_personas", "Personas"], ["meta_ingresos", "Ingresos"], ["meta_resenas", "Reseñas"], ["meta_fotos", "Fotos"]].map(([k, t]) => `<div><label for="${k}">${t}</label><input id="${k}" type="number" min="0" max="1000000" value="${m[k] ?? 0}" ${admin ? "" : "disabled"}></div>`).join("")}</div>${admin ? `<button class="btn" type="submit">Guardar metas</button>` : ""}</form>`;
    }
    box.innerHTML = `${avisoDemo()}${nota ? `<div class="fb okm" role="status">${esc(nota)}</div>` : ""}${barra}${cuerpo}`;
  } catch (e) {
    if (e.sesion) box.innerHTML = pedirCuenta(e.message);
    else box.innerHTML = `${barra}<div class="fb errm" role="alert">${esc(e.message)}</div><button class="btn" onclick="admRender()">Reintentar</button>`;
  }
}
const admError = (m) => {
  const b = $("#adm");
  if (b) b.insertAdjacentHTML("afterbegin", `<div class="fb errm" role="alert">${esc(m)}</div>`);
};
let admTimer;
/* ---- Actividad: todo lo que hacen las personas (solo administrador máster) ---- */
let ACT = [],
  ACT_F = "todo";
const ACT_TIPOS = { entrada: ["", "Entradas"], registro: ["", "Cuentas nuevas"], taller: ["", "Talleres"], foto: ["", "Fotos"], resena: ["", "Reseñas"], moderacion: ["", "Moderación"], rol: ["", "Cambios de rol"], solicitud: ["", "Solicitudes"] };
function actividadVista() {
  const hoy = new Date().toDateString(),
    h = ACT.filter((a) => new Date(a.creada).toDateString() == hoy),
    pers = new Set(h.map((a) => a.usuario_id).filter(Boolean)).size;
  const L = ACT.filter((a) => ACT_F == "todo" || a.tipo == ACT_F);
  const cnt = (k) => ACT.filter((a) => a.tipo == k).length;
  return `<h2>Actividad de las personas</h2><p class="note">Lo más reciente primero (máximo 400 movimientos). Solo lo ves tú como administrador máster.</p>
<div class="grid"><div class="card"><div class="big">${h.length}</div>Movimientos hoy</div><div class="card"><div class="big">${pers}</div>Personas activas hoy</div><div class="card"><div class="big">${h.filter((a) => a.tipo == "taller").length}</div>Talleres hechos hoy</div></div>
<div class="chips"><button type="button" class="chip ${ACT_F == "todo" ? "on" : ""}" onclick="actFiltro('todo')">Todo <b>${ACT.length}</b></button>${Object.entries(ACT_TIPOS).map(([k, v]) => `<button type="button" class="chip ${ACT_F == k ? "on" : ""}" onclick="actFiltro('${k}')">${v[0]} ${v[1]} <b>${cnt(k)}</b></button>`).join("")}</div>
${L.length ? `<div class="tablaw"><table class="tabla"><thead><tr><th>Cuándo</th><th>Quién</th><th>Qué hizo</th></tr></thead><tbody>${L.map((a) => `<tr><td>${fecha(a.creada)} <span class="note">${new Date(a.creada).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</span></td><td>${a.perfiles ? `<b>@${esc(a.perfiles.usuario)}</b><br><span class="note">${esc(a.perfiles.nombre)}</span>` : "<span class='note'>(cuenta borrada)</span>"}</td><td>${(ACT_TIPOS[a.tipo] || ["•"])[0]} ${esc(a.detalle)}</td></tr>`).join("")}</tbody></table></div>` : `<p>Todavía no hay movimientos de este tipo.</p>`}`;
}
function actFiltro(k) {
  ACT_F = k;
  admRender();
}
async function admAcc(tabla, id, acc, btn) {
  const item = ADM[tabla].find((x) => x.id == id);
  if (!item) return;
  if (acc == "borrar" && btn && !btn.dataset.seguro) {
    btn.dataset.seguro = 1;
    const ant = btn.textContent;
    btn.textContent = "Toca otra vez para confirmar";
    clearTimeout(admTimer);
    admTimer = setTimeout(() => {
      btn.textContent = ant;
      delete btn.dataset.seguro;
    }, 4000);
    return;
  }
  try {
    if (acc == "borrar") await Nube.admin.borrar(tabla, item);
    else await Nube.admin.aprobar(tabla, id, acc == "publicar");
    admRender(acc == "publicar" ? "Publicado." : acc == "ocultar" ? "Ocultado (ya no se ve en el sitio)." : "Eliminado.");
  } catch (e) {
    if (e.sesion) $("#adm").innerHTML = pedirCuenta(e.message);
    else admError(e.message);
  }
}
function admClave(id, usuario) {
  const A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 10; i++) c += A[Math.floor(Math.random() * A.length)];
  abrirModal(`<div class="legacy"><h3 style="margin-top:0">Restablecer la contraseña de @${esc(usuario)}</h3><p>Escribe una contraseña nueva (mínimo 8 caracteres) o usa la sugerida. Luego entrégasela a la persona y pídele que la cambie al entrar, en el botón con su nombre → «Cambiar mi contraseña».</p><p><label for="rc" style="font-weight:700">Contraseña nueva</label><br><input id="rc" type="text" value="${c}" autocomplete="off" style="width:100%;padding:10px;font-size:16px"></p><p><button class="btn" id="rci" onclick="admClaveOk('${id}')">Guardar contraseña</button> <button class="btn o" onclick="dlg.close()">Cancelar</button></p><div id="rmsg" role="status"></div></div>`);
}
async function admClaveOk(id) {
  const b = $("#rci"),
    c = $("#rc").value.trim();
  if (c.length < 8) return ($("#rmsg").innerHTML = `<p class="fb errm" role="alert">Mínimo 8 caracteres.</p>`);
  b.disabled = true;
  try {
    const u = await Nube.admin.restablecerClave(id, c);
    $("#rmsg").innerHTML = `<p class="fb okm" role="status">Listo. La contraseña de @${esc(typeof u == "string" ? u : "la cuenta")} ahora es: <b>${esc(c)}</b>. Anótala y entrégasela a la persona.</p>`;
    b.style.display = "none";
  } catch (e) {
    b.disabled = false;
    $("#rmsg").innerHTML = `<p class="fb errm" role="alert">${esc(e.message)}</p>`;
  }
}
function admBorrarUsuario(id, usuario) {
  abrirModal(`<div class="legacy"><h3 style="margin-top:0">¿Eliminar la cuenta de @${esc(usuario)}?</h3><p>Se borran su contraseña, su perfil, sus calificaciones, reseñas y fotos. <b>No se puede deshacer.</b></p><p><button class="btn peligro-btn" id="bsi" onclick="admBorrarUsuarioOk('${id}')">Sí, eliminar</button> <button class="btn o" onclick="dlg.close()">Cancelar</button></p><div id="bmsg" role="status"></div></div>`);
}
async function admBorrarUsuarioOk(id) {
  const b = $("#bsi");
  b.disabled = true;
  try {
    const u = await Nube.admin.borrarUsuario(id);
    dlg.close();
    admRender("Cuenta eliminada" + (typeof u == "string" ? ": @" + u : "") + ".");
  } catch (e) {
    b.disabled = false;
    $("#bmsg").innerHTML = `<p class="fb errm" role="alert">${esc(e.message)}</p>`;
  }
}
function admLimpiar() {
  abrirModal(`<div class="legacy"><h3 style="margin-top:0">Limpiar cuentas de prueba</h3><p>Se eliminarán <b>todas las cuentas de vecinos</b> y lo que subieron (calificaciones, reseñas y fotos). Tu cuenta y las de administradores se conservan. <b>No se puede deshacer.</b></p>
<label class="chk"><input type="checkbox" id="lvis"> También reiniciar el conteo de visitas</label>
<label class="chk"><input type="checkbox" id="lact"> También borrar el historial de actividad</label>
<label for="lpal">Para confirmar, escribe <b>BORRAR</b>:</label><input id="lpal" autocomplete="off" placeholder="BORRAR">
<p><button class="btn peligro-btn" id="lsi" onclick="admLimpiarOk()">Eliminar cuentas de vecinos</button> <button class="btn o" onclick="dlg.close()">Cancelar</button></p><div id="lmsg" role="status"></div></div>`);
}
async function admLimpiarOk() {
  if ($("#lpal").value.trim().toUpperCase() != "BORRAR") {
    $("#lmsg").innerHTML = `<p class="fb errm" role="alert">Escribe la palabra BORRAR para confirmar.</p>`;
    return;
  }
  const b = $("#lsi");
  b.disabled = true;
  try {
    const n = await Nube.admin.limpiarVecinos($("#lvis").checked, $("#lact").checked);
    dlg.close();
    admRender(`Listo: se eliminaron ${n} cuentas de vecinos y lo que subieron.`);
  } catch (e) {
    b.disabled = false;
    $("#lmsg").innerHTML = `<p class="fb errm" role="alert">${esc(e.message)}</p>`;
  }
}
async function admRol(id, rol, sel) {
  try {
    await Nube.admin.cambiarRol(id, rol);
    admRender("Rol actualizado: " + ROLES[rol] + ".");
  } catch (e) {
    admError(e.message);
    admRender();
  }
}
async function admMetas(ev) {
  ev.preventDefault();
  const m = {};
  ["meta_personas", "meta_ingresos", "meta_resenas", "meta_fotos"].forEach((k) => (m[k] = Math.max(0, parseInt($("#" + k).value, 10) || 0)));
  try {
    await Nube.admin.guardarMetas(m);
    admRender("Metas guardadas.");
  } catch (e) {
    if (e.sesion) $("#adm").innerHTML = pedirCuenta(e.message);
    else admError(e.message);
  }
}


/* ---- Progreso: filtros, perfil por persona y descarga ---- */
let ADM_P = [],
  ADM_VISTA = [],
  ADM_PEND = { f: 0, r: 0 };
function admFiltro() {
  const g = (id) => (document.getElementById(id) || {}).value || "",
    q = g("af-q").toLowerCase().trim(),
    est = g("af-est") || "todos",
    niv = g("af-niv"),
    ord = g("af-ord") || "prom";
  let L = ADM_P.filter((p) => {
    if (q && !(p.u.toLowerCase().includes(q) || p.nombre.toLowerCase().includes(q))) return false;
    if (niv && p.nivel != niv) return false;
    if (est == "conT") return p.hechos > 0;
    if (est == "sinT") return p.hechos == 0;
    if (est == "comp") return p.hechos == TW.length;
    if (est == "conF") return p.fotos.length > 0;
    if (est == "conR") return p.res.length > 0;
    if (est == "nada") return p.hechos == 0 && !p.fotos.length && !p.res.length;
    return true;
  });
  const cmp = {
    prom: (a, b) => (b.prom ?? -1) - (a.prom ?? -1) || b.hechos - a.hechos,
    hechos: (a, b) => b.hechos - a.hechos || (b.prom ?? -1) - (a.prom ?? -1),
    plan: (a, b) => b.plan - a.plan,
    rec: (a, b) => (b.ult || "").localeCompare(a.ult || ""),
    nom: (a, b) => (a.nombre || a.u).localeCompare(b.nombre || b.u),
  }[ord];
  L.sort(cmp);
  ADM_VISTA = L;
  const todos = ADM_P,
    conT = todos.filter((p) => p.hechos > 0),
    nf = todos.reduce((a, p) => a + p.fotos.length, 0),
    nr = todos.reduce((a, p) => a + p.res.length, 0),
    prom = conT.length ? Math.round(conT.reduce((a, p) => a + p.prom, 0) / conT.length) : 0,
    plan = conT.length ? Math.round(conT.reduce((a, p) => a + p.plan, 0) / conT.length) : 0;
  const tarj = (v, l) => `<div class="card" style="flex:1;min-width:120px;text-align:center;margin:0"><div style="font-size:1.5rem;font-weight:800;color:#14452F">${v}</div><div class="note" style="margin:0">${l}</div></div>`;
  const R = document.getElementById("adm-resumen");
  if (R)
    R.innerHTML = `<div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">${tarj(todos.length, "vecinos con cuenta")}${tarj(conT.length, "han hecho talleres")}${tarj(todos.length - conT.length, "sin talleres aún")}${tarj(prom + "%", "promedio de notas")}${tarj(plan + "%", "planeta promedio")}${tarj(nf, "fotos subidas" + (ADM_PEND.f ? " (" + ADM_PEND.f + " por aprobar)" : ""))}${tarj(nr, "reseñas" + (ADM_PEND.r ? " (" + ADM_PEND.r + " por aprobar)" : ""))}</div>`;
  const T = document.getElementById("adm-tabla");
  if (!T) return;
  T.innerHTML = L.length
    ? `<p class="note">Mostrando <b>${L.length}</b> de ${todos.length} personas.</p><div class="tablaw"><table class="tabla"><thead><tr><th>Usuario</th><th>Nombre</th><th>Nivel</th><th>Talleres</th><th>Promedio</th><th>Planeta</th><th>Fotos</th><th>Reseñas</th><th>Cuenta creada</th><th>Última actividad</th>${TW.map((_, i) => `<th>T${i + 1}</th>`).join("")}</tr></thead><tbody>${L.map(
        (p) =>
          `<tr><td><button type="button" onclick="admVerPerfil(${ADM_P.indexOf(p)})" style="background:none;border:0;padding:6px 0;color:#14452F;text-decoration:underline;cursor:pointer;font:inherit;font-weight:700">@${esc(p.u)}</button></td><td>${esc(p.nombre)}</td><td>${esc(p.nivel)}</td><td>${p.hechos}/${TW.length}</td><td><b>${p.prom == null ? "–" : p.prom + "%"}</b></td><td>${p.plan}%</td><td>${p.fotos.length}</td><td>${p.res.length}</td><td>${p.cuenta ? fecha(p.cuenta) : "–"}</td><td>${p.ult ? fecha(p.ult) : "–"}</td>${TW.map((_, i) => `<td>${p.t[i] != null ? p.t[i] + "%" : "–"}</td>`).join("")}</tr>`,
      ).join("")}</tbody></table></div><p class="note">T1…T${TW.length}: ${TW.map((t, i) => `T${i + 1} = ${esc(t[0])}`).join(" · ")}</p>`
    : `<p>Ninguna persona coincide con ese filtro.</p>`;
}
function admVerPerfil(k) {
  const f = ADM_P[k];
  if (!f) return;
  const est = estadoDe(f.plan);
  const filas = TW.map((t, i) => {
    const d = f.d[i];
    return `<tr><td>${i + 1}. ${esc(t[0])}</td>${d ? `<td><b>${d.best}%</b></td><td>${d.ok}/${d.total}</td><td>${d.att}</td><td>${fecha(d.f)}</td>` : `<td colspan="4" style="color:#94a3b8">Sin hacer</td>`}</tr>`;
  }).join("");
  const fotos = f.fotos.length ? `<ul>${f.fotos.map((x) => `<li>${esc(x.titulo || "(sin título)")} · ${x.aprobada ? "publicada" : "<b>pendiente</b>"} · ${fecha(x.creada)}</li>`).join("")}</ul>` : `<p class="note">No ha subido fotos.</p>`;
  const res = f.res.length ? `<ul>${f.res.map((x) => `<li>${"★".repeat(+x.estrellas || 0)} ${esc(String(x.comentario || "").slice(0, 120))} · ${x.aprobada ? "publicada" : "<b>pendiente</b>"}</li>`).join("")}</ul>` : `<p class="note">No ha dejado reseñas.</p>`;
  abrirModal(`<div class="legacy"><h3 style="margin-top:0">@${esc(f.u)}${f.nombre ? " · " + esc(f.nombre) : ""}</h3>
<p><b>Nivel:</b> ${esc(f.nivel)} · <b>Talleres:</b> ${f.hechos}/${TW.length} · <b>Promedio:</b> ${f.prom == null ? "–" : f.prom + "%"} · <b>Intentos:</b> ${f.att}</p>
<p><b>Planeta:</b> ${f.plan}% (${esc(est.nombre)}) · <b>Cuenta creada:</b> ${f.cuenta ? fecha(f.cuenta) : "–"} · <b>Última actividad:</b> ${f.ult ? fecha(f.ult) : "–"}</p>
<div class="tablaw"><table class="tabla"><thead><tr><th>Taller</th><th>Mejor nota</th><th>Aciertos</th><th>Intentos</th><th>Último</th></tr></thead><tbody>${filas}</tbody></table></div>
<h4>Fotos (${f.fotos.length})</h4>${fotos}<h4>Reseñas (${f.res.length})</h4>${res}
<p class="note">«Aciertos» es del mejor intento. El planeta aquí incluye solo los talleres; los tutoriales practicados se guardan en el dispositivo de cada persona y no los ve el panel.</p>
<p><button class="btn o" onclick="cerrarModal()">Cerrar</button></p></div>`);
}
function admDescargarNotas() {
  const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const cab = ["Usuario", "Nombre", "Nivel", "Talleres hechos", "Promedio %", "Planeta %", "Fotos", "Reseñas", "Cuenta creada", "Última actividad", ...TW.map((t, i) => "T" + (i + 1) + " " + t[0])];
  const rows = ADM_VISTA.map((p) => [p.u, p.nombre, p.nivel, p.hechos, p.prom == null ? "" : p.prom, p.plan, p.fotos.length, p.res.length, p.cuenta || "", p.ult || "", ...TW.map((_, i) => (p.t[i] != null ? p.t[i] : ""))]);
  const csv = "\ufeff" + [cab, ...rows].map((r) => r.map(q).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = "progreso-ecoaccion.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
}


/* ---- Publicaciones: notas del día y documentos ---- */
let ADM_PUB = { av: [], dc: [] };
async function admNotaNueva(ev) {
  ev.preventDefault();
  const b = ev.target.querySelector("button");
  b.disabled = true;
  try {
    await Nube.admin.crearAviso({ titulo: $("#nt-titulo").value.trim(), texto: $("#nt-texto").value.trim(), fijado: $("#nt-fijo").checked });
    admRender("Nota publicada. Ya la ven los vecinos arriba en la página.");
  } catch (e) {
    b.disabled = false;
    admError(e.message);
  }
}
async function admNotaAcc(id, acc, btn) {
  const a = ADM_PUB.av.find((x) => x.id == id);
  if (!a) return;
  if (acc == "borrar" && !btn.dataset.seguro) {
    btn.dataset.seguro = 1;
    const ant = btn.textContent;
    btn.textContent = "Toca otra vez para confirmar";
    clearTimeout(admTimer);
    admTimer = setTimeout(() => ((btn.textContent = ant), delete btn.dataset.seguro), 4000);
    return;
  }
  btn.disabled = true;
  try {
    if (acc == "borrar") await Nube.admin.borrarAviso(id);
    else if (acc == "fijar") await Nube.admin.cambiarAviso(id, { fijado: !a.fijado });
    else await Nube.admin.cambiarAviso(id, { publicada: !a.publicada });
    admRender("Listo.");
  } catch (e) {
    btn.disabled = false;
    admError(e.message);
  }
}
let ADM_PROY = [];
async function admProyectoNuevo(ev) {
  ev.preventDefault();
  const b = ev.target.querySelector("button"),
    link = $("#pr-link").value.trim(),
    f = $("#pr-img").files[0],
    vid = link ? ytId(link) : "";
  if (link && !vid) return admError("El enlace no parece de YouTube. Copia el enlace completo del video (youtube.com o youtu.be).");
  if (!vid && !f) return admError("Pon el enlace de un video de YouTube, una imagen, o las dos.");
  b.disabled = true;
  b.textContent = "Publicando…";
  try {
    const blob = f ? await Nube.comprimir(f, Nube.modo == "demo" ? 800 : 1280, Nube.modo == "demo" ? 0.7 : 0.82) : null;
    await Nube.admin.crearProyecto(
      { titulo: $("#pr-titulo").value.trim(), descripcion: $("#pr-desc").value.trim() || null, tipo: $("#pr-tipo").value, autor: $("#pr-autor").value.trim() || null, centro: $("#pr-centro").value.trim() || null, video_id: vid || null },
      blob,
    );
    admRender("Proyecto publicado. Ya aparece en la sección «Proyectos» de la página.");
  } catch (e) {
    b.disabled = false;
    b.textContent = "Publicar proyecto";
    admError(e.message);
  }
}
async function admProyectoAcc(id, acc, btn) {
  const p = ADM_PROY.find((x) => x.id == id);
  if (!p) return;
  if (acc == "borrar" && !btn.dataset.seguro) {
    btn.dataset.seguro = 1;
    const ant = btn.textContent;
    btn.textContent = "Toca otra vez para confirmar";
    clearTimeout(admTimer);
    admTimer = setTimeout(() => ((btn.textContent = ant), delete btn.dataset.seguro), 4000);
    return;
  }
  btn.disabled = true;
  try {
    if (acc == "borrar") await Nube.admin.borrarProyecto(p);
    else await Nube.admin.cambiarProyecto(id, { publicada: !p.publicada });
    admRender(acc == "borrar" ? "Proyecto borrado." : "Listo.");
  } catch (e) {
    btn.disabled = false;
    admError(e.message);
  }
}
async function admDocNuevo(ev) {
  ev.preventDefault();
  const f = $("#dc-file").files[0],
    b = ev.target.querySelector("button");
  if (!f) return;
  if (f.type != "application/pdf" && !/\.pdf$/i.test(f.name)) return admError("El archivo debe ser un PDF.");
  if (f.size > 10 * 1024 * 1024) return admError("El PDF pesa más de 10 MB. Comprímelo e inténtalo otra vez.");
  b.disabled = true;
  b.textContent = "Subiendo…";
  try {
    await Nube.admin.subirDocumento(f, { titulo: $("#dc-titulo").value.trim(), descripcion: $("#dc-desc").value.trim() });
    admRender("Documento subido. Ya aparece en la página para los vecinos.");
  } catch (e) {
    b.disabled = false;
    b.textContent = "Subir documento";
    admError(e.message);
  }
}
async function admDocBorrar(id, btn) {
  const d = ADM_PUB.dc.find((x) => x.id == id);
  if (!d) return;
  if (!btn.dataset.seguro) {
    btn.dataset.seguro = 1;
    const ant = btn.textContent;
    btn.textContent = "Toca otra vez para confirmar";
    clearTimeout(admTimer);
    admTimer = setTimeout(() => ((btn.textContent = ant), delete btn.dataset.seguro), 4000);
    return;
  }
  btn.disabled = true;
  try {
    await Nube.admin.borrarDocumento(d);
    admRender("Documento borrado.");
  } catch (e) {
    btn.disabled = false;
    admError(e.message);
  }
}
