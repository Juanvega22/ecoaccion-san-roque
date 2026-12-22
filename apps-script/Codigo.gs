/**
 * ECOACCIÓN SAN ROQUE · avisos e informes por correo (Google Apps Script)
 * Va dentro de la cuenta de Gmail de Cartonet. Pasos en GUIA-CORREO.md.
 *
 * Hace tres cosas:
 *  1) doPost: recibe de Supabase los avisos inmediatos (foto o reseña por aprobar, cambio de rol) y los manda por correo.
 *  2) resumenDiario: cada mañana manda un resumen corto (solo si hubo movimiento o hay algo pendiente).
 *  3) informeSemanal: cada lunes manda el informe con gráficas del impacto.
 *
 * Las claves NO van aquí: se guardan en Configuración del proyecto → Propiedades de la secuencia de comandos:
 *   TOKEN   la clave secreta que te mostró Supabase (clave_secreta)
 *   SB_URL  https://ltekxrphkgrriejixlwq.supabase.co
 *   SB_KEY  la clave pública (publishable) de Supabase
 *   DESTINO (opcional) correo que recibe todo. Si no la pones, usa cartonet195@gmail.com
 */
var ZONA = 'America/Bogota';
var VERDE = '#1E7A4C', AMBAR = '#D97706', OSCURO = '#14452F';

function prop_(k, def) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  return v ? String(v).trim() : def;
}
function destino_() { return prop_('DESTINO', 'cartonet195@gmail.com'); }
function esc_(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- 1) AVISO INMEDIATO (lo llama Supabase) ---------- */
function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!d.token || d.token !== prop_('TOKEN', '')) return json_({ ok: false, error: 'token' });
    // Para no llenar el correo: máximo 12 avisos por hora. Lo demás sale en el resumen diario.
    var cache = CacheService.getScriptCache(), n = Number(cache.get('avisos') || 0);
    if (n >= 12) return json_({ ok: true, omitido: true });
    cache.put('avisos', String(n + 1), 3600);
    var iconos = { foto: '📷', resena: '⭐', rol: '🔑', prueba: '✅' };
    var cuerpo =
      '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#112119">' +
      '<div style="background:' + OSCURO + ';color:#fff;padding:14px 18px;border-radius:12px 12px 0 0;font-weight:bold">ECOACCIÓN SAN ROQUE</div>' +
      '<div style="border:1px solid #DCE5DF;border-top:0;padding:18px;border-radius:0 0 12px 12px">' +
      '<h2 style="margin:0 0 8px;color:' + OSCURO + '">' + (iconos[d.tipo] || '🔔') + ' ' + esc_(d.titulo) + '</h2>' +
      '<p style="margin:0 0 14px;font-size:15px">' + esc_(d.detalle) + '</p>' +
      (d.tipo === 'foto' || d.tipo === 'resena'
        ? '<p style="margin:0;font-size:14px">Entra a la página → <b>Panel → Pendientes</b> para aprobarla o rechazarla.</p>' : '') +
      '</div></div>';
    MailApp.sendEmail({ to: destino_(), subject: (iconos[d.tipo] || '🔔') + ' ' + d.titulo + ' · ECOACCIÓN', htmlBody: cuerpo, name: 'ECOACCIÓN SAN ROQUE' });
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
function doGet() { return json_({ ok: true, mensaje: 'Servicio de avisos de ECOACCIÓN SAN ROQUE activo' }); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- Datos desde Supabase ---------- */
function reporte_(dias) {
  var r = UrlFetchApp.fetch(prop_('SB_URL', '') + '/rest/v1/rpc/reporte_correo', {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: prop_('SB_KEY', ''), Authorization: 'Bearer ' + prop_('SB_KEY', '') },
    payload: JSON.stringify({ p_token: prop_('TOKEN', ''), p_dias: dias }),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() != 200) throw new Error('Supabase respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}

/* ---------- Pequeñas ayudas de formato ---------- */
function dif_(ahora, antes) {
  if (!antes) return ahora ? '<span style="color:' + VERDE + '">▲ nuevo</span>' : '<span style="color:#64748b">= igual</span>';
  var p = Math.round((ahora - antes) * 100 / antes);
  if (p > 0) return '<span style="color:' + VERDE + '">▲ ' + p + '%</span>';
  if (p < 0) return '<span style="color:#b91c1c">▼ ' + Math.abs(p) + '%</span>';
  return '<span style="color:#64748b">= igual</span>';
}
function tarjeta_(titulo, valor, extra) {
  return '<td style="width:33%;padding:6px;vertical-align:top"><div style="border:1px solid #DCE5DF;border-radius:12px;padding:12px;text-align:center">' +
    '<div style="font-size:12px;color:#475569">' + titulo + '</div>' +
    '<div style="font-size:26px;font-weight:bold;color:' + OSCURO + '">' + valor + '</div>' +
    '<div style="font-size:12px">' + (extra || '&nbsp;') + '</div></div></td>';
}
function barra_(titulo, actual, meta) {
  if (!meta) return '';
  var p = Math.min(100, Math.round(actual * 100 / meta));
  return '<div style="margin:8px 0"><div style="font-size:13px">' + titulo + ': <b>' + actual + '</b> de ' + meta + ' (' + p + '%)</div>' +
    '<div style="background:#EAF4EE;border-radius:8px;height:10px"><div style="background:' + VERDE + ';width:' + p + '%;height:10px;border-radius:8px"></div></div></div>';
}
function etiquetaDia_(iso) {
  var p = String(iso).split('-');
  return p[2] + '/' + p[1];
}
function grafica_(titulo, dias, series, colores, nombre) {
  var t = Charts.newDataTable().addColumn(Charts.ColumnType.STRING, 'Día');
  series.forEach(function (s) { t.addColumn(Charts.ColumnType.NUMBER, s.nombre); });
  dias.forEach(function (d, i) {
    var fila = [etiquetaDia_(d.dia)];
    series.forEach(function (s) { fila.push(Number(d[s.campo]) || 0); });
    t.addRow(fila);
  });
  return Charts.newColumnChart().setDataTable(t.build()).setTitle(titulo).setDimensions(640, 300)
    .setColors(colores).setLegendPosition(Charts.Position.BOTTOM).build().getBlob().setName(nombre + '.png');
}
function marco_(titulo, sub, cuerpo) {
  return '<div style="font-family:Arial,sans-serif;max-width:660px;margin:auto;color:#112119">' +
    '<div style="background:' + OSCURO + ';color:#fff;padding:18px 20px;border-radius:14px 14px 0 0"><div style="font-size:12px;letter-spacing:1px">ECOACCIÓN SAN ROQUE · UN PROYECTO DE CARTONET</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:4px">' + titulo + '</div><div style="font-size:13px;opacity:.85">' + sub + '</div></div>' +
    '<div style="border:1px solid #DCE5DF;border-top:0;padding:16px;border-radius:0 0 14px 14px">' + cuerpo + '</div>' +
    '<p style="font-size:11px;color:#64748b;text-align:center">Correo automático. Para dejar de recibirlo, borra el activador en Google Apps Script.</p></div>';
}
function fechaCorta_(iso) {
  var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], p = String(iso).split('-');
  return Number(p[2]) + ' ' + m[Number(p[1]) - 1];
}

/* ---------- 2) RESUMEN DIARIO ---------- */
function resumenDiario() {
  var r = reporte_(1), v = r.visitas, c = r.cuentas, t = r.talleres, rs = r.resenas, f = r.fotos;
  var hubo = v.ingresos || c.nuevas || t.hechos || rs.nuevas || f.nuevas || rs.pendientes || f.pendientes;
  if (!hubo) return;   // no molesta si no pasó nada
  var cuerpo =
    '<table style="width:100%;border-collapse:collapse"><tr>' +
    tarjeta_('Ingresos hoy', v.ingresos, v.personas + ' personas') +
    tarjeta_('Cuentas nuevas', c.nuevas, 'Total: ' + c.total) +
    tarjeta_('Talleres hechos', t.hechos, t.personas + ' personas') + '</tr></table>' +
    '<p style="font-size:14px">⭐ Reseñas nuevas: <b>' + rs.nuevas + '</b> &nbsp;·&nbsp; 📷 Fotos nuevas: <b>' + f.nuevas + '</b></p>' +
    ((rs.pendientes || f.pendientes)
      ? '<div style="background:#FEF3C7;border-radius:10px;padding:10px 14px;font-size:14px"><b>Por aprobar:</b> ' + rs.pendientes + ' reseñas y ' + f.pendientes + ' fotos. Entra a <b>Panel → Pendientes</b>.</div>' : '');
  MailApp.sendEmail({
    to: destino_(), name: 'ECOACCIÓN SAN ROQUE',
    subject: '📊 Resumen de hoy · ' + v.ingresos + ' ingresos, ' + c.nuevas + ' cuentas nuevas',
    htmlBody: marco_('Resumen del día', fechaCorta_(r.hasta), cuerpo)
  });
}

/* ---------- 3) INFORME SEMANAL con gráficas ---------- */
function informeSemanal() {
  var r = reporte_(7), v = r.visitas, c = r.cuentas, t = r.talleres, rs = r.resenas, f = r.fotos, m = r.metas || {}, tot = r.totales;
  var g1 = grafica_('Ingresos y personas por día', r.por_dia, [{ nombre: 'Ingresos', campo: 'ingresos' }, { nombre: 'Personas', campo: 'personas' }], [VERDE, AMBAR], 'visitas');
  var g2 = grafica_('Cuentas nuevas por día', r.por_dia, [{ nombre: 'Cuentas nuevas', campo: 'cuentas' }], [OSCURO], 'cuentas');
  var rank = (r.ranking || []).map(function (x, i) {
    return '<tr><td style="padding:4px 8px">' + (i + 1) + '.</td><td style="padding:4px 8px">' + esc_(x.nombre) + '</td><td style="padding:4px 8px;text-align:right"><b>' + x.puntos + '</b> pts</td></tr>';
  }).join('');
  var cuerpo =
    '<table style="width:100%;border-collapse:collapse"><tr>' +
    tarjeta_('Ingresos', v.ingresos, dif_(v.ingresos, v.ingresos_ant) + ' vs semana anterior') +
    tarjeta_('Personas distintas', v.personas, dif_(v.personas, v.personas_ant)) +
    tarjeta_('Cuentas nuevas', c.nuevas, dif_(c.nuevas, c.nuevas_ant)) + '</tr><tr>' +
    tarjeta_('Talleres hechos', t.hechos, dif_(t.hechos, t.hechos_ant)) +
    tarjeta_('Nota media talleres', t.promedio + '/100', t.personas + ' personas') +
    tarjeta_('Reseñas · Fotos nuevas', rs.nuevas + ' · ' + f.nuevas, 'Estrellas: ' + rs.promedio) + '</tr></table>' +
    '<h3 style="color:' + OSCURO + ';margin:18px 0 4px">Cómo se movió la semana</h3>' +
    '<img src="cid:visitas" style="width:100%;border-radius:10px" alt="Ingresos y personas por día">' +
    '<img src="cid:cuentas" style="width:100%;border-radius:10px;margin-top:8px" alt="Cuentas nuevas por día">' +
    '<h3 style="color:' + OSCURO + ';margin:18px 0 4px">Avance hacia las metas</h3>' +
    barra_('Ingresos', tot.ingresos, m.meta_ingresos) + barra_('Personas', tot.personas, m.meta_personas) +
    barra_('Reseñas aprobadas', rs.aprobadas, m.meta_resenas) + barra_('Fotos aprobadas', f.aprobadas, m.meta_fotos) +
    (rank ? '<h3 style="color:' + OSCURO + ';margin:18px 0 4px">Los 5 primeros del ranking</h3><table style="border-collapse:collapse;font-size:14px">' + rank + '</table>' : '') +
    '<p style="font-size:13px;color:#475569;margin-top:16px">Acumulado desde el inicio: <b>' + tot.ingresos + '</b> ingresos, <b>' + c.total + '</b> cuentas, <b>' + t.total + '</b> talleres resueltos.' +
    ((rs.pendientes || f.pendientes) ? ' Por aprobar: ' + rs.pendientes + ' reseñas y ' + f.pendientes + ' fotos.' : '') + '</p>';
  MailApp.sendEmail({
    to: destino_(), name: 'ECOACCIÓN SAN ROQUE',
    subject: '📈 Informe semanal · ' + fechaCorta_(r.desde) + ' al ' + fechaCorta_(r.hasta) + ' · ECOACCIÓN',
    htmlBody: marco_('Informe semanal de impacto', fechaCorta_(r.desde) + ' al ' + fechaCorta_(r.hasta), cuerpo),
    inlineImages: { visitas: g1, cuentas: g2 }
  });
}

/* ---------- Instalación y pruebas (se ejecutan a mano, una vez) ---------- */
function activar() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f == 'resumenDiario' || f == 'informeSemanal') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('resumenDiario').timeBased().everyDays(1).atHour(7).inTimezone(ZONA).create();
  ScriptApp.newTrigger('informeSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone(ZONA).create();
  Logger.log('Listo: resumen diario ~7 a. m. e informe semanal los lunes ~7 a. m. (hora de Colombia).');
}
function probarAviso() {
  MailApp.sendEmail({ to: destino_(), subject: '✅ Prueba de avisos · ECOACCIÓN', htmlBody: '<p>Si lees esto, Google ya puede escribir a ' + esc_(destino_()) + '.</p>', name: 'ECOACCIÓN SAN ROQUE' });
}
function probarInforme() { informeSemanal(); }
function probarResumen() { resumenDiario(); }
