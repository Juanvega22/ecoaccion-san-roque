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
  try {
    const r = await Nube.resumen(),
      npend = (+r.pendientes_fotos || 0) + (+r.pendientes_resenas || 0);
    PEND = npend;
    pintarChip();
    const tabs = [["pend", `Pendientes${npend ? " (" + npend + ")" : ""}`], ["notas", "Calificaciones"], ...(admin ? [["usuarios", "Usuarios"], ["act", "Actividad"]] : []), ["visitas", admin ? "Visitas y metas" : "Visitas"]];
    if (!tabs.some((t) => t[0] == ADM_TAB)) ADM_TAB = "pend";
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
      const N = await Nube.admin.notasTodas(),
        por = {};
      N.forEach((n) => {
        const u = (n.perfiles && n.perfiles.usuario) || "(borrado)",
          q = (por[u] = por[u] || { nombre: (n.perfiles && n.perfiles.nombre) || "", t: {}, att: 0, f: n.creada });
        q.t[n.taller] = Math.max(q.t[n.taller] || 0, n.puntaje);
        q.att++;
        if (n.creada > q.f) q.f = n.creada;
      });
      const filas = Object.entries(por)
        .map(([u, q]) => {
          const v = Object.values(q.t);
          return { u, nombre: q.nombre, hechos: v.length, prom: Math.round(v.reduce((a, b) => a + b, 0) / v.length), att: q.att, f: q.f, t: q.t };
        })
        .sort((a, b) => b.prom - a.prom || b.hechos - a.hechos);
      cuerpo = `<h2>Calificaciones de las cuentas</h2><p class="note">${filas.length} cuenta${filas.length == 1 ? "" : "s"} con talleres hechos · ${N.length} evaluación${N.length == 1 ? "" : "es"}. Se usa la mejor nota de cada taller.</p>${
        filas.length
          ? `<div class="tablaw"><table class="tabla"><thead><tr><th>Usuario</th><th>Nombre</th><th>Talleres</th><th>Promedio</th>${TW.map((_, i) => `<th>T${i + 1}</th>`).join("")}<th>Intentos</th><th>Último</th></tr></thead><tbody>${filas
              .map((f) => `<tr><td>@${esc(f.u)}</td><td>${esc(f.nombre)}</td><td>${f.hechos}/${TW.length}</td><td><b>${f.prom}%</b></td>${TW.map((_, i) => `<td>${f.t[i] != null ? f.t[i] + "%" : "–"}</td>`).join("")}<td>${f.att}</td><td>${fecha(f.f)}</td></tr>`)
              .join("")}</tbody></table></div><p class="note">T1…T${TW.length}: ${TW.map((t, i) => `T${i + 1} = ${esc(t[0])}`).join(" · ")}</p>`
          : `<p>Todavía nadie ha hecho un microtaller con cuenta.</p>`
      }`;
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
    box.innerHTML = `${avisoDemo()}${nota ? `<div class="fb okm" role="status">${esc(nota)}</div>` : ""}<p><span class="rol rol-${p.rol}">${ROLES[p.rol]}</span> <button class="btn o" onclick="admRender()">↻ Actualizar</button></p>
<div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${ADM_TAB == k}" class="${ADM_TAB == k ? "on" : ""}" onclick="admTab('${k}')">${t}</button>`).join("")}</div>${cuerpo}`;
  } catch (e) {
    if (e.sesion) box.innerHTML = pedirCuenta(e.message);
    else box.innerHTML = `<div class="fb errm" role="alert">${esc(e.message)}</div><button class="btn" onclick="admRender()">Reintentar</button>`;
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
