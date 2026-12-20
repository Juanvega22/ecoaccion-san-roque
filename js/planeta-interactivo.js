/* ============================================================
INDICADOR DEL ESTADO DEL MEDIO AMBIENTE
   Medidor circular en SVG (sin canvas ni librerías). La salud (0-100)
   la calcula js/sitio.js a partir de las calificaciones (variable SALUD).
   ============================================================ */
const health = () => Math.max(0, Math.min(100, Math.round(typeof SALUD === "number" ? SALUD : 50)));

function planet() {
  const h = health();
  const CX = 130, CY = 128, R = 98, A0 = 135, SW = 270; // arco de 270°, abierto abajo
  const pt = (deg, r = R) => [CX + r * Math.cos((deg * Math.PI) / 180), CY + r * Math.sin((deg * Math.PI) / 180)];
  const arco = (v0, v1, r = R) => {
    const a = A0 + (SW * v0) / 100, b = A0 + (SW * v1) / 100, p = pt(a, r), q = pt(b, r);
    return `M${p[0].toFixed(2)} ${p[1].toFixed(2)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  };
  const tramos = [[0, 30, "#ef4444"], [30, 60, "#d97706"], [60, 85, "#10b981"], [85, 100, "#0ea5e9"]];
  const col = (tramos.find((t) => h < t[1]) || tramos[3])[2];
  const g = 1.2; // separación entre tramos (en puntos de salud)
  const fondo = tramos.map((t) => `<path d="${arco(t[0] + (t[0] ? g : 0), t[1] - (t[1] < 100 ? g : 0))}" stroke="${t[2]}" stroke-opacity=".22" stroke-width="16" stroke-linecap="butt" fill="none"/>`).join("");
  const prog = h > 0 ? `<path class="pl-arco" pathLength="100" d="${arco(0, h)}" stroke="${col}" stroke-width="16" stroke-linecap="round" fill="none"/>` : "";
  const m = pt(A0 + (SW * h) / 100);
  const marca = `<circle cx="${m[0].toFixed(2)}" cy="${m[1].toFixed(2)}" r="11" fill="#fff" stroke="${col}" stroke-width="5"/>`;
  const t0 = pt(A0, R + 0), t1 = pt(A0 + SW, R + 0);
  const lab = (p, txt, dx) => `<text x="${(p[0] + dx).toFixed(1)}" y="${(p[1] + 30).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#64748b">${txt}</text>`;
  const globo = `<g transform="translate(${CX - 17} ${CY - 62}) scale(1.42)" fill="none" stroke="#14452F" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></g>`;
  return `<div class="pl-medidor" role="img" aria-label="Salud ambiental de tu planeta: ${h} de 100"><svg viewBox="0 0 260 240" class="w-full max-w-[320px] mx-auto block" aria-hidden="true"><circle cx="${CX}" cy="${CY}" r="76" fill="#EAF4EE"/>${fondo}${prog}${marca}${globo}<text x="${CX}" y="${CY + 22}" text-anchor="middle" font-size="40" font-weight="800" fill="#14452F" style="font-family:'Plus Jakarta Sans',sans-serif">${h}</text><text x="${CX}" y="${CY + 42}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569" letter-spacing=".08em">SALUD AMBIENTAL</text>${lab(t0, "0", 4)}${lab(t1, "100", -2)}</svg></div>`;
}
