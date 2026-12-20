// Toma tools/css-v7/styles.css + tools/css-v7/eco7.css (v7.6), los encierra bajo ".legacy" (para que no choquen con el diseño nuevo)
// y los pinta con la paleta nueva. Se usa solo para el panel del equipo (#admin), «Mi cuenta» y «El planeta hoy».
const fs = require("fs"), postcss = require("postcss");
let css = fs.readFileSync("tools/css-v7/styles.css", "utf8") + "\n" + fs.readFileSync("tools/css-v7/eco7.css", "utf8");
// quita el bloque del planeta (va en el CSS principal) y el modo oscuro del sistema
css = css.replace(/\/\* ===== Planeta 3D ===== \*\/[\s\S]*?(?=\.tnav\{)/, "");
const root = postcss.parse(css);
root.walkAtRules("media", (r) => { if (/prefers-color-scheme/.test(r.params)) r.remove(); });
root.walkRules((r) => {
  // las reglas de :root, html y body pasan a ser la raíz .legacy: sin fondo, márgenes ni relleno (los pone Tailwind)
  if (r.selectors.every((x) => /^(:root|html|body)(:not\(.*\))?$/.test(x.trim()))) r.walkDecls((d) => /^(background|margin|padding|padding-top|padding-bottom|position|inset|top|height|z-index)/.test(d.prop) && d.remove());
  if (r.parent && r.parent.type === "atrule" && /keyframes/.test(r.parent.name)) return;
  r.selectors = r.selectors.map((s) => {
    s = s.trim();
    if (/^(:root|html|body)(:not\(.*\))?$/.test(s)) return ".legacy";
    if (/^(header|nav|footer|main|section)\b/.test(s) && !/\.rec/.test(s)) return ".legacy .legacy-off " + s;
    return ".legacy " + s;
  });
});
const extra = `
.legacy{--g1:#14452F;--g2:#1E7A4C;--bg:#FAFBF7;--card:#fff;--tx:#112119;--mu:#475569;--y:#D97706;--b:#1E7A4C;--bd:#DCE5DF;--hd:#EAF4EE;--hdtx:#14452F;--hdln:#DCE5DF;--suave:#1E7A4C;font:16px/1.55 Inter,system-ui,sans-serif;color:var(--tx);box-sizing:border-box}
.legacy *{box-sizing:border-box}
#planeta-hoy h1{font-size:clamp(24px,3.4vw,32px);margin:0 0 .3em}
#planeta-hoy.legacy a.btn{text-decoration:none}
.legacy a.btn{color:#fff}.legacy a.btn.o{color:#14452F}
.legacy h1,.legacy h2,.legacy h3{font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#14452F;font-weight:800;letter-spacing:-.01em}
.legacy h1{font-size:clamp(26px,5vw,36px);margin:.2em 0 .4em}.legacy h2{font-size:22px}.legacy h3{font-size:18px}
.legacy .card{border-radius:16px;border-color:#DCE5DF;box-shadow:0 2px 10px -3px rgba(17,33,25,.06)}
.legacy .btn{background:#14452F;color:#fff;border-radius:12px;min-height:44px;padding:10px 18px;font-weight:700;margin:4px 6px 4px 0}
.legacy .btn:hover{background:#1E7A4C;transform:none;box-shadow:none}
.legacy .btn.y{background:#D97706;color:#fff}.legacy .btn.o{background:#fff;color:#14452F;border:1px solid #DCE5DF}
.legacy .btn.o:hover{background:#EAF4EE}.legacy .btn.o.bad{color:#b42318;border-color:#f0c3bd}.legacy .btn.chico{min-height:36px;padding:4px 10px}
.legacy .btn.peligro-btn{background:#b42318;color:#fff}
.legacy .tabs button{border:1px solid #DCE5DF;border-radius:12px;min-height:44px}.legacy .tabs button.on{background:#14452F;color:#fff;border-color:#14452F}
.legacy .tabla th{background:#EAF4EE;color:#14452F}.legacy .tabla.rk tr.yo td{background:#fff3c4}
.legacy .big{color:#14452F;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
.legacy .bar i{background:linear-gradient(90deg,#1E7A4C,#16A34A)}
.legacy .formc input:not([type=checkbox]),.legacy .formc textarea,.legacy .formc select,.legacy .buscador{border-radius:12px;border:1px solid #DCE5DF;background:#fff;min-height:48px}
.legacy .cta-band{background:linear-gradient(135deg,#14452F,#1E7A4C)}
.legacy .dato,.legacy .dato-mini{background:#FFF7E6}
.legacy .fb{background:#EAF4EE;border-radius:12px}
.legacy .demo{background:#EAF4EE;border-color:#1E7A4C}
.legacy a:not([class]){color:#1E7A4C}
.legacy .live{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
`;
fs.writeFileSync("css/legacy.css", root.toString() + extra);
console.log("legacy.css", fs.statSync("css/legacy.css").size);
