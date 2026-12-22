# Avisos e informes al correo de Cartonet

**Esto es opcional y no se activa solo.** Hazlo con calma, después de la presentación. Tarda unos 15 minutos.
La página sigue funcionando igual si no lo haces.

## Qué te va a llegar al correo de Cartonet
| Correo | Cuándo | Qué trae |
|---|---|---|
| 📷 / ⭐ **Aviso inmediato** | Cuando alguien sube una foto o una reseña por aprobar | Quién la subió y de qué trata. También avisa si cambia el rol de una cuenta del equipo |
| 📊 **Resumen diario** | Todos los días ~7 a. m. | Ingresos, cuentas nuevas, talleres hechos y lo que está por aprobar. **No llega si no pasó nada** |
| 📈 **Informe semanal** | Los lunes ~7 a. m. | Tarjetas con la comparación contra la semana anterior, **2 gráficas** (ingresos/personas y cuentas nuevas por día), avance hacia las metas y los 5 primeros del ranking |

Los registros de cuentas **no mandan un correo cada uno**: entran en el resumen diario y en el informe semanal.
Así, si se registran 80 personas en una tarde, no se llena el correo ni se bloquea el envío (Gmail gratis deja enviar unos 100 correos al día).
Para no saturar, los avisos inmediatos se limitan a 12 por hora; lo demás aparece en el resumen del día.

> ⚠️ Antes de pegar código en Supabase o en Google, **apaga la traducción automática de Chrome** (daña el código).

---
## Paso 1 · Supabase: crear la clave y preparar la base
1. Entra a Supabase → tu proyecto → **SQL Editor → New query**.
2. Abre `sql/avisos-correo.txt` de este repositorio, copia **todo** y pégalo. Pulsa **Run**.
3. Abajo aparece una tabla con una columna **clave_secreta** (una cadena larga de letras y números). **Cópiala** y guárdala un momento en un bloc de notas. La necesitas en el paso 2.
   - No la pegues en la página, en GitHub ni en WhatsApp.

## Paso 2 · Google: pegar el script (con la cuenta de Cartonet)
1. Entra a **https://script.google.com** con el Gmail de Cartonet → **Nuevo proyecto**. Ponle de nombre `Avisos ECOACCIÓN`.
2. Borra el código de ejemplo y pega todo el contenido de `apps-script/Codigo.gs`. Pulsa el disquete **Guardar**.
3. A la izquierda, abre el engranaje **Configuración del proyecto**. Baja a **Propiedades de la secuencia de comandos → Agregar propiedad**. Crea estas tres (nombre → valor):
   - `TOKEN` → la `clave_secreta` del paso 1
   - `SB_URL` → `https://ltekxrphkgrriejixlwq.supabase.co`
   - `SB_KEY` → la clave pública de Supabase (la que empieza con `sb_publishable_`, la misma que usa la página en `js/config.js`)
   - Opcional: `DESTINO` → otro correo, si quieres que llegue a otro. Si no la pones, llega a `cartonet195@gmail.com`.
   Pulsa **Guardar propiedades de la secuencia de comandos**.
4. Vuelve al editor. En el menú de funciones (arriba) elige **`activar`** y pulsa **Ejecutar**.
   - Google pedirá permiso. Pulsa **Revisar permisos** → tu cuenta → **Configuración avanzada** → **Ir a Avisos ECOACCIÓN (no seguro)** → **Permitir**. Es normal: el script es tuyo y solo envía correos y consulta Supabase.
   - Esto programa el resumen diario y el informe de los lunes.
5. Elige **`probarAviso`** → **Ejecutar**. Debe llegar un correo «✅ Prueba de avisos».
6. Elige **`probarInforme`** → **Ejecutar**. Debe llegar el informe semanal con sus gráficas (con pocos datos saldrá casi vacío, es normal).
   - Si sale el error «Supabase respondió …», revisa que `TOKEN`, `SB_URL` y `SB_KEY` estén bien copiados y que hiciste el paso 1.

## Paso 3 · Google: publicar el «receptor» de los avisos inmediatos
1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. En el engranaje junto a «Seleccionar tipo» elige **Aplicación web**.
3. **Ejecutar como:** *Yo*. **Quién tiene acceso:** *Cualquier persona*.
   - Debe ser «Cualquier persona» porque Supabase no tiene cuenta de Google. Queda protegido por la clave secreta (`TOKEN`): sin ella, nadie puede mandar correos.
4. Pulsa **Implementar** (y acepta los permisos si los pide). **Copia la «URL de la aplicación web»** (termina en `/exec`).

## Paso 4 · Supabase: guardar esa dirección
En **SQL Editor → New query**, pega esto cambiando `PEGA_AQUI_LA_URL`, y pulsa **Run**:
```sql
insert into public.secretos (clave, valor) values
  ('correo_url', 'PEGA_AQUI_LA_URL')
on conflict (clave) do update set valor = excluded.valor;
```
Para probarlo, ejecuta en otra consulta: `select public.probar_correo();`. En 1 o 2 minutos llega «Prueba de ECOACCIÓN SAN ROQUE» (revisa también el spam la primera vez).

## Paso 5 · Prueba real (opcional)
Sube una reseña con una cuenta de prueba. Debe llegar «⭐ Nueva reseña por aprobar». Luego bórrala desde el panel.

---
## Cosas que debes saber
- **Si algo falla, la página no se afecta.** Si Google no responde, la foto o reseña igual se guarda; solo no llega el correo.
- **Para apagar un aviso:** en Supabase ejecuta `delete from public.secretos where clave = 'correo_url';` y dejan de salir los avisos inmediatos. Para parar los informes, en Google Apps Script abre el reloj **Activadores** y borra los dos.
- **Cambiar la hora o el día del informe:** en Google Apps Script abre **Activadores** (el reloj de la izquierda), borra el de `informeSemanal` y créalo otra vez con el día y la hora que quieras.
- **Privacidad:** los correos incluyen nombres o apodos que la gente ya muestra en la página, y el texto corto de la reseña. Nunca incluyen usuarios de entrada, contraseñas ni teléfonos.
- **Límite de Google:** unos 100 correos al día en una cuenta gratis. Con un resumen diario, un informe semanal y hasta 12 avisos por hora de máximo, no se llega.
- **La clave secreta** (`TOKEN`) vive solo en Supabase (tabla `secretos`, que la página no puede leer) y en las propiedades privadas del script de Google. Si crees que alguien la vio, ejecuta en Supabase `delete from public.secretos where clave = 'correo_token';`, vuelve a correr `sql/avisos-correo.txt` para crear otra, y cámbiala en `TOKEN` de Google.
