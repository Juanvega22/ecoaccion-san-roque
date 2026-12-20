# ECOACCIÓN SAN ROQUE · versión 8 (19 dic 2026)

Sitio web estático (HTML + CSS + JavaScript), sin servidor propio. El diseño y la estructura son los del prototipo de Gemini, **conectados a las cuentas, calificaciones, fotos, reseñas, ranking y paneles reales** (Supabase, ver `GUIA-SUPABASE.md`). Sin la nube conectada funciona en **modo demostración** (cuentas `jesus` y `duvan`, contraseña `demo`; los datos se guardan solo en el navegador).

## Publicar en GitHub Pages
1. En GitHub, renombra el repositorio a **`ecoaccion-san-roque`** (Settings → General → Repository name). La dirección queda limpia: `https://juanvega22.github.io/ecoaccion-san-roque/`.
2. Sube **el contenido** de esta carpeta (no la carpeta): `index.html`, `css/`, `js/`, `img/`, `fonts/`, `favicon.svg`, `sql/`, `GUIA-SUPABASE.md`, `LEEME.md`.
3. Settings → Pages → Branch `main`, carpeta `/ (root)`.
4. **Nunca** subas `supabase-setup2.txt` (tiene las claves del equipo) ni la clave `service_role`.
5. Para que la nube funcione: sigue `GUIA-SUPABASE.md` y pega la URL y la clave **pública** en `js/config.js`.
6. El botón **← Volver a Cartonet** (barra de arriba) apunta a `https://juanvega22.github.io/cartonet/`.

## Qué hay en la página (en este orden)
| Sección | Qué hace |
|---|---|
| Inicio | Presentación y buscador «¿Esto se puede reciclar?» con 9 botones rápidos (`js/datos/residuos.js`, 25 residuos). |
| Reciclar | Las 3 bolsas de Colombia, residuos especiales y guía paso a paso para preparar 9 materiales (papel, plásticos, vidrio, metales, compost, ropa, cajas de leche, aceite usado, pilas y medicamentos). |
| Datos curiosos | «¿Sabías qué?» con botón *Siguiente dato curioso* + 6 datos. |
| Micro-talleres | 20 talleres de 5 preguntas, **se desbloquean uno a uno**. Panel *Estado del medio ambiente*: medidor circular que cambia con cada respuesta. |
| Reutiliza | 59 tutoriales con filtros y buscador; *marcar como practicado* (+15 puntos). |
| Comunidad | 9 fotos reales de San Roque, fotos de vecinos (suben con cuenta y las aprueba el equipo) y reseñas. |
| Impacto y ranking | 4 métricas reales, metas, podio Top 3 y tabla completa (nivel Semilla → Brote Verde → Guardián de San Roque → Guardián Máster). |
| El planeta hoy | Datos en vivo de Sahagún (Open-Meteo: temperatura, humedad, UV, viento y calidad del aire) y dos indicadores globales con fuente (CO₂ y pérdida de bosques). |

## Cuentas y paneles
- **Vecino:** abre cuenta con usuario y contraseña (sin correo). Sin cuenta puede leer todo; con cuenta hace talleres, guarda su progreso, sube fotos, reseña y sale en el ranking. Hay varias personas por dispositivo: **Cerrar sesión** está siempre arriba.
- **Duván (`sub_admin`):** entra directo a su panel: aprueba fotos y reseñas, ve calificaciones y visitas.
- **Jesús (`master_admin`):** todo lo anterior + rechazar, borrar, roles, actividad, metas y limpiar cuentas de prueba.
- Barra verde del equipo: **Ver sitio como vecino** / **Volver a Mi Panel**. Los permisos reales los pone la base de datos (RLS), no la pantalla.

### Cómo entrar como administrador (Jesús y Duván)
No existe una página aparte ni se «crea» un administrador desde la web: **un administrador es una cuenta normal a la que se le asigna un rol**. Una sola vez:
1. Cada uno crea su cuenta en la página: **Ingresar → Crear cuenta** (por ejemplo `jesus` y `duvan`).
2. En Supabase → SQL Editor ejecuta `sql/crear-administradores.txt` (pone `jesus` = `master_admin` y `duvan` = `sub_admin`).
3. Cierra sesión y vuelve a entrar. **Desde ese momento el mismo botón «Ingresar» te lleva directo a tu panel.**

Para llegar al panel **no hay ningún botón especial a la vista** (los vecinos no ven nada de administración): entras con el mismo botón **Ingresar** de todos, con tu usuario y contraseña de equipo, y la página te lleva directo a tu panel. Como atajo, también sirve abrir la dirección de la página terminada en `#equipo`.

En el panel, **Ver sitio como vecino** te deja revisar la página como la ve cualquiera y **Volver a Mi Panel** te regresa. En modo demostración (sin Supabase) ya existen `jesus` y `duvan` con contraseña `demo`.

### Contraseña olvidada
No hay recuperación por correo. La persona avisa al equipo y Jesús entra a **Panel → Usuarios → Restablecer clave**, le asigna una nueva y se la entrega. Pasos completos en `GUIA-SUPABASE.md`.

## Cómo se calcula el planeta
`estado = 50 + suma, por cada taller, de su MEJOR intento (cada acierto +1,2 y cada error −0,8)` y `+3 por cada tutorial practicado (máximo +15)`, entre 0 y 100.
- 0–29 Crítico / Descuidado · 30–59 En Recuperación · 60–84 Ambiente Saludable · 85–100 Planeta Equilibrado.
- Un taller perfecto suma +6; todo mal resta −4. Repetir un taller no empeora el planeta: cuenta el mejor intento.
- Los tutoriales practicados se guardan **en el dispositivo** (no en la nube): cuentan para el planeta y los puntos personales, pero no para el ranking compartido.

## Archivos
- `index.html` — se genera con `node tools/build.js` (contenido fijo ya escrito, para que cargue rápido y lo lean WhatsApp y los buscadores).
- `js/sitio.js` — la parte interactiva (talleres, planeta, cuentas, galería, ranking). `js/util.js` — herramientas. `js/admin.js` — panel del equipo. `js/nube.js` — todo lo que habla con Supabase. `js/iconos.js` — íconos SVG.
- `js/datos/` — contenido: talleres, tutoriales (`casa.js`), residuos, galería.
- `css/app.css` — Tailwind ya compilado (no hace falta instalar nada para publicar). `css/legacy.css` — estilos del panel del equipo.
- `fonts/` — Plus Jakarta Sans e Inter (sin internet externo).

## Si cambias contenido (opcional, solo para quien programa)
```
npm install tailwindcss@3 postcss          # una vez
node tools/build.js                         # regenera index.html
npx tailwindcss -i input.css -o css/app.css --minify
node tools/legacy.js                        # solo si cambias tools/css-v7/
```
Para cambiar textos de talleres, tutoriales o fotos edita los archivos de `js/datos/` y vuelve a ejecutar `node tools/build.js`.
