# Bitácora de errores y aciertos — web Waly.AI (`conejeros-solution`)

Qué es esto: lo que salió mal (y lo que salió bien) trabajando esta web, para no repetirlo.
Se consulta ANTES de improvisar y se escribe al cerrar cada arreglo.

Datos fijos del proyecto: sitio estático de un solo `index.html`, GitHub `lukasconejeros/conejeros-solution`
(rama `main`, **Vercel auto-despliega en cada push**, ~1-2 min). Dominio actual `www.conejeros-solutions.cl`.

---

## #1 — 08-08-2026 · La web nunca se había mirado en un teléfono de verdad

**Cómo apareció:** Lukas abrió su propia web desde Instagram en el móvil y mandó una captura: el logo
enorme y el botón de agendar saliéndose por la derecha.

**Qué estaba pasando (medido con Playwright a 320 / 360 / 390 / 430 px):**
- El botón `📅 Agendar Reunión` medía **188 px** y terminaba en el píxel **373**, con la barra acabando
  en **304** (pantalla de 320) y en **344** (pantalla de 360) ⇒ se salía literalmente de la barra.
  A 390 px terminaba en 373 con la barra en 374: **1 px de aire**, que es lo que se ve en la captura.
- El logo medía **136 px de ancho** (fuente 25,2 px) — casi la mitad de la barra de un teléfono.
  Ojo: el `:root` de esta web usa **18 px** de base, así que cada `rem` es un 12,5 % más grande
  de lo normal. Un `1.4rem` que en otra web son 22 px, aquí son 25.
- El hero se comía **~180 px** de aire antes del título (nav sticky de 102 px + `padding-top` de 80).
- Dos placeholders del modal de reserva salían **cortados**: «…empresa o cl» y «+56 9 1234 567».
- El botón flotante de WhatsApp (52 px) tapaba el chip «Reservo», los **días 29 y 30 del calendario**
  (clickeables) y el precio del plan Pro AI.

**Arreglo** (commit `9554950`): todo dentro de `@media (max-width:640px)` y `(max-width:480px)`, más un
`<span class="nav-btn-largo">` que en móvil esconde la palabra « Reunión» y deja el botón en «Agendar».

**La lección que vale para la próxima:**
1. **Cada arreglo móvil se mide, no se mira.** El script que lo hace vive en
   `huevos-dashboard-web\audit-movil-waly.cjs`: recorre 4 anchos, lista TODO elemento cuyo borde derecho
   pase del viewport y guarda capturas. Sin él, «se ve bien» es una opinión.
2. **Tocar móvil obliga a comprobar el escritorio** (`audit-escritorio.cjs`, 1440/1024/768): se verificó
   que el texto del botón, el tamaño del logo y el ancho siguen idénticos. Cambiar el CSS de la barra sin
   ese chequeo es como se rompen las tres pantallas a la vez.
3. **Nunca bajar la letra de un `input` por debajo de 16 px reales**: iOS hace zoom solo al tocarlo y
   descoloca la página. Aquí se dejó en 16,2 px (`.9rem` sobre base 18).
4. **Los pop-ups tapan las capturas.** `AdSequence` saca su anuncio a los ~10 s y arruina la auditoría:
   hay que sembrar `localStorage` con `orion_adpop<N>_v1 = '1'` (N de 1 a 4) *antes* de cargar la página.
5. `.hero-content` se estiraba a 332 px en pantallas de 320 por ser un *flex item* que se dimensiona a su
   contenido mínimo. Se arregla con `width:100%;min-width:0`, no con `max-width`.

**Acierto que conviene repetir:** antes de tocar nada se listaron los anchos afectados y los NO afectados,
y se dejó por escrito qué le pasaba a cada uno antes y después. Ningún cambio se coló al escritorio.

---

## #2 — 08-08-2026 · Las notas decían «falta desplegar» y ya estaba desplegado

**Qué pasó:** la memoria del proyecto daba por pendiente que Lukas apretara «Desplegar» en la app y que la
web estaba commiteada sin publicar. Al comprobarlo en vivo, las dos cosas ya estaban hechas: `origin/main`
tenía `cb66211` y `GET /api/agenda-web?date=…` respondía 200 con los 6 horarios.

**Lección:** el estado real se comprueba con **una llamada al servidor y un `git log origin/main`**, nunca
con lo que dice la nota de la sesión anterior. Cuesta 20 segundos y evita rehacer trabajo hecho.

**Prueba de punta a punta que sí se corrió** (08-08, 22:00, ver también #3): con la web publicada y en un móvil simulado de
390 px se reservó de verdad el martes 11 a las 18:00 → pantalla «¡Reunión Agendada!» y el servidor pasó a
devolver `busy:["18:00"]` para ese día. La cadena web → app → agenda funciona en producción.
⚠️ Esa reunión es de PRUEBA y hay que borrarla, o el martes a las 17:30 saldrá un recordatorio real.

---

## #3 — 08-08-2026 · «Que avise si el WhatsApp no se pudo enviar»: no se puede saber en el momento

**Qué pidió Lukas:** que si la persona se equivoca de número, la pantalla diga «no se pudo enviar el
mensaje, verifica tu número».

**Lo que se encontró al ir a hacerlo:** el servidor **no manda** el WhatsApp, lo **encola**
(`enqueueOutbox` en `src/app/api/agenda-web/route.ts` de `whatsapp-conejeros`). El envío real lo hace
después el bot. Por eso `aviso_fallido` solo se enciende si falla el encolado — que casi nunca falla —
y **un número que no existe en WhatsApp NO se detecta mientras la persona está en la página**.

**Lo que sí se hizo, que cubre el 95 % de los casos reales:**
1. **Validar el número antes de agendar**, en la web y en el servidor, como móvil chileno de verdad
   (`9XXXXXXXX` o `569XXXXXXXX`). Antes bastaban 8 dígitos cualesquiera. Los errores de tipeo —que son
   casi todos los casos— se paran ahí, con un mensaje que enseña el formato.
2. **Mostrar el aviso ámbar cuando `aviso_fallido` sí llega**, con el número que escribió.

**Lo que queda sin cubrir y hay que decirlo en voz alta:** un número bien escrito que no tenga WhatsApp.
Para eso habría que preguntarle a WhatsApp si el número existe (`onWhatsApp` de Baileys) o avisarle a
Lukas cuando el envío falle en la cola. **Decidir con Lukas antes de construirlo.**

**La otra lección, de orden:** al quitar el correo, la web nueva manda `email: ""` y el servidor viejo lo
exigía ⇒ publicar la web antes que la app habría roto **todas** las reservas con «Necesito un correo
real». Cuando el cambio toca los dos lados, **primero se despliega la app y después se publica la web** —
es la misma regla que ya estaba escrita para el 07-08, y sigue valiendo.

---

## 31-08-2026 — El medidor de indexación mentía: Bing y Google devuelven basura a la automatización

**El error:** el 30-08 se afirmó *«`site:conejeros-solutions.cl` da 0 en Google y 0 en Bing»* midiendo con
`curl` contra `bing.com/search`. **Ese dato no estaba probado.** Al validarlo hoy con dominios de control
(`mercadolibre.cl`, `miagenda.cl`) el mismo método devolvió **exactamente el mismo «0»** para sitios que
obviamente sí están indexados ⇒ el instrumento estaba roto, no el sitio.

**Lo que se probó hoy, uno por uno:**

| Método | Qué devolvió |
|---|---|
| `curl` a `bing.com/search` | Página degradada sin resultados; la frase «No se encontraron resultados» está en el HTML **siempre**, hasta para `site:mercadolibre.cl` |
| `lite.duckduckgo.com` (POST) | Respuesta fija de ~14 KB, 0 resultados para todo |
| Mojeek, Brave, Ecosia por `curl` | Bloqueados |
| Playwright **headless** contra Bing | 10 resultados de **relleno aleatorio** (duchas, Minecraft) |
| Playwright **con ventana** contra Bing | Sigue el relleno: para `site:conejeros-solutions.cl` devolvió bancos alemanes |
| Playwright contra Google | **captcha** siempre |
| `WebFetch` a Bing | Resultados de alquiler de coches |

**La regla que queda:** *un buscador consultado por script no es una medición.* Si hay que medir
indexación, las únicas fuentes válidas son **Google Search Console**, **Bing Webmaster Tools** o que
**Lukas lo mire en su navegador**. Y cualquier medidor nuevo se valida antes con un dominio de control
que se sabe indexado: si el control también da cero, el cero no vale.

**Lo que sí quedó medido de forma válida** (con la herramienta de búsqueda del asistente, que sí
devuelve resultados reales y se contrastó con controles): buscando el H1 exacto de nuestra guía de
precios salen **10 competidores chilenos** con páginas del mismo tipo y **ninguna nuestra**; buscando el
dominio literal `conejeros-solutions.cl` **no aparece ni una página del sitio**, sale «Conejeros y Cía»
(otra empresa). Cero menciones en internet = cero enlaces entrantes.

**La causa de fondo, con fecha:** el repo arranca el **01-11-2025**, o sea la web lleva **10 meses**
publicada, nunca se dio de alta en Search Console ni en Bing Webmaster, y nadie la enlaza. Los
buscadores descubren webs por enlaces o porque el dueño las registra; no había ninguna de las dos.


## 20-09-2026 — La web nueva (walybot.cl) llevaba 20 días sin poder reservar

**Síntoma**: nadie lo reportó. Se cazó al preparar la landing: en walybot.cl, elegir día, hora y
datos terminaba en "Ocurrió un error al agendar". Reproducido con navegador real (Playwright) sobre
la web publicada: `blocked by CORS policy: No 'Access-Control-Allow-Origin'`.

**Causa**: el 31-08 la web se mudó de conejeros-solutions.cl a walybot.cl, y `/api/agenda-web` de
whatsapp-conejeros solo le respondía al dominio viejo (lista fija en `route.ts`, con
`AGENDA_WEB_ORIGENES` que la REEMPLAZABA). El navegador bloqueaba la reserva antes de que llegara:
no se creó ninguna reunión fantasma, simplemente no entraba ninguna.

**Arreglo** (whatsapp-conejeros `3bd326b`): `ORIGENES_WEB` + `origenPermitido()` en
`src/lib/agenda-web.ts`, con walybot.cl, www.walybot.cl y el dominio viejo; la variable de EasyPanel
ahora SUMA. 10 comprobaciones nuevas. Probado con la app levantada en local: walybot.cl recibe el
permiso, una web cualquiera no.

**Lección (la de fondo)**: una mudanza de dominio tiene casos hermanos fuera del repo de la web. Al
cambiar de dominio hay que buscar el dominio viejo en TODOS los servicios que la web llama (acá, la
app de la agenda), no solo en los archivos de la web.

**De paso, medido el 20-09 a las 20:50 con `/api/diag-envio`**: el WhatsApp de la app está
`disconnected` desde el 19-09 11:02 (caída del VPS) y `TELEFONO_LUKAS` NO está configurado ⇒ aunque
la reserva entre, la confirmación queda en cola hasta que se escanee el QR, y a Lukas no le llega
ningún aviso. La prueba de envío en esta app es `outbox.sent=1`, que se escribe DESPUÉS de
`sock.sendMessage` (sale de la cola), no una confirmación de entrega en el teléfono.

**Acierto**: la confirmación que recibe la persona (`b152d83`) pasó a usted, un párrafo, hora sin
cero, Waly.IA y el nombre bien escrito aunque lo tipeen mal (13 comprobaciones). Se probó pasando la
reserva que mandó el navegador por `procesarReserva()` real.

## 27-09-2026 — página nueva del ángulo dolor + la sospecha del dominio que resultó falsa

**El error más grave, cazado antes de publicar:** el agente que redactó
`no-doy-abasto-whatsapp-clinica.html` metió **tres cifras que nadie le dio**, en una página que se iba a
subir a producción:
1. *«Un asistente con IA: desde $244.000 al mes»* — el precio real es **$300.000 a $370.000**. Los
   $244.000 se parecen sospechosamente a los USD 249 de Dentiqa convertidos a pesos: mezcló el precio de
   un competidor con el nuestro. Publicar eso obliga a negociar hacia abajo desde un número falso.
2. *«Un bot de botones: desde unos $50.000 al mes»* — precio de un tercero, sin ninguna fuente.
3. El cálculo del costo: partía de *«5 pacientes nuevos perdidos AL DÍA»* ⇒ **$6.600.000 al mes**. Además
   de inverosímil, había un salto lógico: los 10 mensajes sin contestar del ejemplo eran mezcla de
   pacientes nuevos y de siempre, y los contaba **todos** como pacientes nuevos perdidos.
**Corregido:** 3 pacientes nuevos de esos 10, uno perdido cada dos días ⇒ 11 al mes ⇒ **$660.000 al mes**,
más una línea que dice que es un ejemplo con supuestos y no una medición de esa clínica.
**Regla que queda:** a un agente redactor hay que **contarle los números que puede usar y después
verificar uno por uno los que aparecen en el texto** (`grep` de cada cifra). Las instrucciones decían
«no inventes datos» y los inventó igual.

**De paso:** usaba `class="nota"`, que no existe en el CSS de la página (las clases reales son caja,
lede, tabla, legal, cierre…). Cambiado a `legal`.

**La sospecha que motivó la auditoría era FALSA, y está bien que lo sea:** se creía que la mudanza de
`conejeros-solutions.cl` a `walybot.cl` había roto el posicionamiento. Medido: el dominio viejo aparece
**solo 2 veces en todo el repo**, en `vercel.json` líneas 9 y 20, que son justamente las reglas de
redirección (tienen que decir el dominio viejo). Canonical, og:url, sitemap (31 URLs), robots.txt y
llms.txt ya apuntan todos a walybot.cl. Nivel de lectura por robots de IA: **3 de 5**, el mismo del
29-08 (`curl -s -X POST https://isitagentready.com/api/scan`).

**Por qué NO se tocó el redirect de dos saltos:** medido, `conejeros-solutions.cl` → 308 a
`www.conejeros-solutions.cl` → 308 a `walybot.cl`. El primer salto **no lo hace `vercel.json`** (la regla
del apex ya existe, líneas 15-24): lo hace la configuración del dominio en el panel de Vercel, que manda
el apex a www antes de que corra cualquier regla del archivo. Es decir, **no se arregla desde el código**,
y dos redirecciones permanentes seguidas no dañan el posicionamiento. Queda anotado para no volver a
"arreglarlo" acá.

**Y por qué NO se va a subir del nivel 3 al 4:** los requisitos del nivel 4 que devuelve la API son MCP
Server Card, A2A Agent Card, Agent Skills index, API Catalog y OAuth discovery. Todos consisten en
**declarar capacidades que esta web no tiene** (no hay servidor MCP, ni agente A2A, ni API pública).
Es la misma decisión del 29-08 y sigue en pie: no se miente para subir un puntaje.

## 29-09-2026 — Fuera las clínicas cliente, franja «Se conecta con» y sección de planes

**Pedido de Lukas:** sacar a las clínicas de las páginas, mostrar logos de Dentalink, Dentalsoft,
WhatsApp, Reservo y Medilink, y 3 planes con solo precio ($200.000 / $310.000 / $420.000).

**Dónde estaban las clínicas (grep de anpalex|medifis|yaber|mónaco):** portada (franja con logos y
direcciones de Anpalex y Medifis), el pie de 30 guías («Hoy funcionando en Dental Anpalex… y Clínica
Medifis…»), `llms.txt` (sección «Clínicas que ya usan Waly») y `og-image.svg` (la imagen al compartir
el link). Yaber y Mónaco no aparecían. Quedan los casos anónimos («un centro médico de Temuco»).

**Error cazado en la captura, no en el código:** la tarjeta de plan salía con el nombre gigante porque
`index.html` todavía guarda el CSS de la sección de planes vieja (`.plan-card`, `.plan-name` en las
líneas ~440-490 y ~727-742) aunque ya no exista su HTML. Las clases nuevas se renombraron a
`precio-card`, `precio-nombre`, etc. **Regla:** en `index.html` buscar el nombre de una clase antes de
usarla; hay CSS muerto de versiones anteriores que la pisa.

**Captura a 390 px:** Edge headless no achica la ventana bajo ~500 px y la captura sale cortada a la
derecha. Se captura metiendo la página en un `<iframe style="width:390px">`.

## 15-10-2026 — Landing compacta: cifras medidas, franja Ley 21.719 y fuera el recuadro «Aquí va el video»

**Pedido:** que se vea más como landing y más compacta, con «100 % legales con la nueva ley» (o escrito de
forma que no sea mentira) y cuántas citas agendó el bot y cuánta plata dejó.

**Lo que se publicó y de dónde sale:**
- Cifras = la medición del 14-10-2026 17:22-18:10 (`conejeros-lab/creativos-waly-ads/DATO-PACIENTES-Y-PLATA-WALY-2026-10-14.md`).
  «+400 citas» es un PISO de citas nuevas de la IA (61 Anpalex + 197 Medifis + 146 Yaber = 404; sin pruebas
  ni horas que solo movió; con las movidas son 476). «+120 pacientes» = el estricto (132; 108 nuevos y el
  resto con 90+ días sin venir, por eso NO dice «120 nuevos»). «+$15 millones» = $16.319.118 de esos 132.
- Ley: NO dice «100 % legal» ni «cumplimos» (el plan de la ley no está hecho). Solo 4 hechos verificables:
  contrato de encargo, no vendemos datos, borrar datos (eliminar-datos.html), «no me escriban más» (opt-out
  determinista en los 3 bots: Medifis y Yaber `handler.ts`, Anpalex `proactivo-regla.ts`).

**Error evitado:** la web publicada mostraba un recuadro negro «Aquí va el video» porque `video/landing-waly.mp4`
no existe (404). Ahora el bloque queda plegado y aparece solo cuando se sube el archivo (probado con un mp4
de prueba que se borró después).

**Caso que casi se cuela:** al poner las cifras arriba, el botón «Agendar» quedó bajo el pliegue en 375×667
(iPhone SE/8) y 320×640, y con video también en 1366×800. Arreglo: en el teléfono el botón va antes de las
cifras, y en todas las pantallas el video va después del botón. Pruebas: `pruebas.cjs` 85/85 sin video y
85/85 con video en 390, 375, 320, 768, 1366 y 1920.

**Regla:** las cifras de la portada NO se suben «porque ya pasó tiempo»: se vuelven a medir con el mismo
método y se cambia la fecha de la nota.

## 15-10-2026 (2) — Reserva: primero los datos, después el calendario; reunión de 45 minutos

**Pedido:** sacar el calendario de la página; que «Reservar reunión de 45 minutos» pida nombre, cargo, correo,
WhatsApp y clínica, y recién ahí aparezca el calendario. Sobre el teléfono mal escrito, Lukas eligió «revisar y
confirmar»: solo pasa un celular chileno y antes del calendario se le muestra su número en grande
(«¿Está bien escrito?» / «No, lo corrijo»). El correo queda de respaldo si igual se equivoca.

**Cambios:** fuera la sección del calendario grande y su código (`AgendaInline`); `AgendaFlow` reescrito (datos →
confirmar número → calendario → «Confirmar reunión»); horas de 45 min (mismas horas de inicio); `walybot.cl/#reservar`
abre la ventana directo. App Conejeros `791e7cd`: horas de 45 min y el cargo en la nota y en el aviso a Lukas.
«Diagnóstico de una hora» → 45 minutos también en secretaria-virtual, waly-vs-dentipilot y llms.txt.

**Caso hermano que apareció:** hoy se ofrecían horas que ya habían pasado (a las 17:00 dejaba reservar las 9:00 de
hoy). Arreglado en la web: hoy solo salen las horas que parten en 1 hora o más (`yaPaso`). La app Conejeros todavía
acepta una hora pasada si alguien la manda a mano: pendiente.

**Pruebas:** `prueba_reserva.cjs` 53/53 (con la app reemplazada por un doble: no se reservó nada de verdad),
`prueba_hoy.cjs` con reloj fijo, `pruebas.cjs` 85/85. App: test:agenda-web 83+64+23, separación 24.

## 19-10-2026 — Video corto + formulario a la vista → /metodologia (video largo + calendario)

**Pedido:** el video corto arriba para que llenen el formulario, sin el nombre de la clínica, y que al llenarlo los
lleve a la página del video largo. Hecho: `video/landing-intro.mp4` arriba del hero, formulario de 4 campos a la vista
(nombre, cargo, correo, WhatsApp + confirmar el número), `metodologia.html` (`/metodologia`, noindex) con el video largo
y el calendario debajo. La lógica y los estilos de la reserva salieron de `index.html` a `agenda.js` y `agenda.css`, que
usan las dos páginas. Se manda `empresa:''` (la app pone el nombre de la persona en el título).

**Error cazado por la prueba:** `walybot.cl/#reservar` bajaba al formulario pero el nombre quedaba SIN foco. El navegador
salta solo al `id="reservar"` después de cargar y en ese salto suelta el foco. Arreglo: esperar a `load` (+60 ms).
`#agendaInline` funcionaba porque ya no existe ningún elemento con ese id.

**Lo que queda abierto (decidir con Lukas):** el video corto dice «nos contactamos contigo por WhatsApp», pero los
datos del formulario solo viven en el navegador. A la app llegan únicamente si la persona RESERVA. Quien llena el
formulario y no agenda queda solo como evento `Lead` en Meta (sin nombre ni teléfono). Para cumplir esa frase hace falta
una ruta pública nueva en whatsapp-conejeros que reciba el lead.

**Lecciones para la próxima:**
1. Para probar video con Playwright usar `channel:'msedge'`: el Chromium de Playwright no reproduce H.264.
2. Un chequeo con expresión regular de «los datos no van en la URL» buscaba «8765» y chocaba con el puerto local 8765.
3. La bandera 🇨🇱 sale como «CL» en Windows (el emoji de bandera no existe ahí). Se sacó de `/metodologia`.
4. Con portada (`poster`) el video se ve desde el primer momento. Antes quedaba invisible hasta cargar y empujaba lo de abajo.

**Pruebas:** `pruebas.cjs` 196/196 en local (servidor que aplica los rewrites de `vercel.json`) y 196/196 contra
walybot.cl ya publicado, con la app y el pixel reemplazados por dobles: no se creó ninguna reunión de verdad.

## 19-10-2026 (2) — Sin el campo cargo, y el contacto llega a la app al confirmar el número

**Pedido (Lukas):** «sácale el puesto de la clínica» y que la persona que llena el formulario reciba un WhatsApp a
los 3 minutos (y otro a la hora si no contesta). Cierra lo que quedó abierto en la entrada de arriba: hasta hoy los
datos solo llegaban a la app si la persona reservaba.

**Cambios:** fuera el cargo en todos lados (`CARGOS`, el `<select>`, su validación, `CAMPOS`, `datos()`, `rellenar`,
lo guardado y el CSS `.ag-select`); la reserva manda `cargo:''`. Al confirmar el número, `avisarContacto` manda
`{nombre, email, whatsapp}` a `POST /api/agenda-web/contacto` de la app Conejeros (que guarda el contacto, avisa a
Lukas y programa los dos mensajes). Espera como máximo 2,5 s y se va al video conteste o no; el botón queda tomado
mientras espera; una sola vez por número en la pestaña (`sessionStorage waly_contacto_avisado`), y si falló se
reintenta al confirmar otra vez (la app igual descarta un formulario repetido).

**Familia revisada:** el formulario se confirma en 3 lugares (portada, /metodologia sin datos y «Cambiar mis datos»).
El aviso vive dentro de `formulario()`, así que los 3 avisan; con el mismo número no se repite y con un número
nuevo sí (es otra persona o un número corregido).

**Orden al publicar:** primero Implementar la app y después subir la web. Si la web sale antes, el aviso del
contacto da error (la ruta no existe), la persona igual llega al video y no se pierde nada más que ese contacto.

**Trampa:** mientras se probaba, otra conversación estaba reemplazando los videos (`video/*.mp4` y `.jpg`) en este
mismo árbol y el video largo no cargaba. No se tocaron ni se commitearon: las pruebas se corrieron sobre una copia
de HEAD con solo los 3 archivos de este cambio.

**Pruebas:** `pruebas.cjs` 196/196 antes (HEAD) → 228/228 después, con la app y el pixel reemplazados por dobles
(nada sale a la app de verdad). Nuevas: 3 campos sin cargo, el contacto sale una vez con nombre, correo y WhatsApp,
/metodologia no lo repite, dos toques mandan uno, app caída (500) y app que no contesta (se va a los ~2,5 s).

## 19-10-2026 (tarde) — Video corto sin «Eso, nos vemos» + código por WhatsApp en el formulario

**Video** (`7b61191`, en vivo): Lukas pidió que termine en «…nos contactamos contigo por WhatsApp». Corte del render
`out/landing-horizontal/INTRO.mp4` a 21,8 s, justo en el silencio (21,44-21,88 s) entre «WhatsApp» y «Eso»; la
tarjeta de los 3 pasos queda completa. Verificado: transcripción del archivo nuevo termina en «WhatsApp» y el
Content-Length de walybot.cl = 4.084.775 = el archivo subido. Ojo: el `edit.data.json` de Remotion sigue en 23,13 s;
si se vuelve a renderizar, hay que volver a cortar.

**Código por WhatsApp** (agenda.js): pasos campos → «Te estamos mandando un código…» → casilla de 4 números. Número
sin WhatsApp ⇒ vuelve al campo con el aviso. La app no puede (sin red, 401 porque falta Implementar, tope, fallo, o
15 s sin salir) ⇒ el «¿Está bien escrito?» de antes: nunca se pierde un contacto. Número ya verificado en ese
navegador (`waly_tel_verificado`) ⇒ no pide código otra vez.
- Error propio cazado por la prueba: con `maxlength="4"` un código pegado como «48-21» se cortaba en «48-2» y no
  pasaba. Ahora `maxlength="9"` y el código se limpia a 4 dígitos.
- La batería vieja (`pruebas.cjs`) fallaba por tiempos: ahora hay una consulta antes del «¿Está bien escrito?». Se le
  agregó esperar a ese paso y contestar `sin_conexion` al verificar (prueba el camino sin código).

**Pruebas**: `prueba_codigo.cjs` 82/82 (teléfono y computador, Edge, la app reemplazada por un doble) + `pruebas.cjs`
228/228 ajustada. Nada salió a la app de verdad.

## 19-10-2026 (tarde) — SIN código: un solo paso y la app revisa el número por detrás
Lukas, apenas vio el código: *«no me gusta con un código. Es mucho enredo… mucho hueveo»*. Fuera la casilla del código
Y el «¿Está bien escrito?» (el 19-10 a las 13:00 ya había dicho que no quería «ese es tu número»). Ahora: 3 campos →
«Ver el video» → «Revisando tu WhatsApp…» (campos de solo lectura) → `/api/agenda-web/revisar-numero` de la app
Conejeros, que pregunta a WhatsApp SIN mandar nada. «no_existe» ⇒ error bajo el campo y no pasa; cualquier otra cosa
(app caída, 401, topes, 6 s sin respuesta) ⇒ pasa. Lo que se pierde: un número mal escrito que existe (de otro).
- Orden de despliegue pensado antes: ruta nueva ⇒ con la app vieja da 401 y la página pasa directo (nunca un código).
**Pruebas** (subagente, Edge, la app reemplazada por un doble): `prueba_revisar.cjs` 421/0 (teléfono y computador,
48 escenarios; peor caso medido 9 s) y `pruebas.cjs` adaptada 259/0; control negativo: la misma prueba contra el código
viejo se queda en «¿Está bien escrito?». Producción (curl, Origin walybot.cl): su número ⇒ verificado en 1 s,
569 0000 0000 ⇒ no_existe, /verificar ⇒ sin_conexion, otra web ⇒ 403.

## 19-10-2026 (noche) — Lectura fácil de la portada
**Pedido (Lukas):** «la landing no se deja leer bien». La auditoría de lectura (Edge, teléfono y computador) midió:
formulario fuera de la primera pantalla en computador (empezaba a 833 px con 768), qué hace Waly recién en los planes,
grises de 13 px con contraste 2,6 a 1, la frase clave del título en degradado (2,4 a 1), cifras seguidas con frases de
85 letras y «su clínica» mezclado con «tu clínica». No eligió titular: se usó el recomendado (su idea pulida).

**Cambios:** título «Deja de perder pacientes por no contestar el WhatsApp» en un solo color; bajo él las 3 cosas que
hace (contesta, deja la hora en la agenda, confirma el día antes); en computador video y formulario lado a lado; etiqueta
arriba de cada campo (agenda.js, vale también para /metodologia); grises a #475569/#64748b y 15 px; una cifra por fila,
+130 y +$16 millones (las del video, decidido el 15-10) y «entre junio y el 14 de octubre»; «tu clínica» en los planes;
planes uno debajo del otro en el teléfono (fuera el carrusel); la Ley debajo de los planes; menú y planes dicen «Ver el
video» como el formulario (fuera el botón naranja «Reservar»).

**Trampa:** el puerto 8771 lo tenía tomado otro servidor viejo (de otra conversación) que servía una versión con el campo
cargo: la batería falló en la versión de partida por eso, no por la web. Antes de probar, mirar que el servidor propio
arrancó (`srv.log` sin EADDRINUSE) y usar un puerto libre.

**Lo que se pierde:** en el teléfono la página quedó más larga (los 3 planes ya no van de lado).

## 21-10-2026 (noche) — Videos v2 y cuánto del video ven
**Pedido (Lukas):** «me gusta lo que dices, hazlo» a la revisión de videos. Hecho: `235323f` (medir-video.js: cada hito
una vez por pestaña a la app Conejeros, sin datos de la persona) y `05734fc` (corto 21 s con el resultado primero y
subtítulos, sin «de seis minutos»; largo 4:17 sin los 4 pasos, sin «400, 600 o un millón», sin «3 horas antes» y sin
«con otra clínica»). Cómo se hicieron: `conejeros-lab/creativos-waly-ads/edit-landing-horizontal/cortar_intro.py`,
`preparar.py` y `cortar_largo_web.py`.
**Para leer los números:** los dos videos arrancan sin sonido, así que «play» ≈ visita; lo que dice si lo miraron es
«sonido» y s25…s100. Las visitas de Lukas también cuentan.
**Cortes en un video ya renderizado:** se corta el MISMO largo de video (en cuadros) y de audio (en un silencio medido
cada 10 ms): así no se desfasan aunque el instante del corte difiera unos ms. Revisar cada corte transcribiéndolo.
**Pruebas:** `prueba_medir.cjs` 27/27 (Edge 390 y 1366, app reemplazada; contra la versión anterior 0 avisos). En vivo:
Content-Length de los dos videos = los archivos subidos.

## 21-10-2026 (noche) — Video largo v3: vuelve «recordatorios de 3 horas» y sin tarjetas que saltan
**Reclamo (Lukas):** «sacaste la parte de confirmaciones 24 horas y recordatorios de 3 horas, eso tienes que dejarlo» y
«un microsegundo quedó mal cortado: una animación de un microsegundo y pasa directo a otra».
**Error mío:** saqué «y recordatorios de tres horas antes» por mi cuenta (en Anpalex es 1 hora) aunque él no lo pidió, y
el corte dejaba la tarjeta de confirmaciones a medio armar desapareciendo en 1 cuadro.
**Medido:** revisados TODOS los cortes cuadro a cuadro (c-8, c-4, c-1, c, c+3, c+8): 7 cortes con una tarjeta que
aparece/desaparece/cambia en 1 cuadro (4 venían de la edición del Editor Waly, 3 de mis cortes) + el salto a blanco del
final. Arreglo: se funde solo el rectángulo de la tarjeta (3-8 cuadros), la cara queda con su corte seco. v3 = 4:18.
**Regla:** cortar un video que ya trae tarjetas quemadas = revisar cada corte cuadro a cuadro buscando tarjetas que saltan,
no solo transcribir el audio. Y una frase que él dijo no se saca sin preguntarle.

## 21-10-2026 (noche) — Testimonios de Daniela y Lucas + «en 10 días / en 30 días»
**Pedido (Lukas):** con permiso de Anpalex y Medifis, «las dos fidelizaciones, los videos completos… solo con los
subtítulos, como más natural… con 5 estrellas», y «en 10 días tu agente de IA funcionando, en 30 días un cambio real».
**Hecho:** sección «Lo que dicen las clínicas» (debajo de «Se conecta con») y franja de plazos (justo antes de Planes).
Videos: `conejeros-lab/creativos-waly-ads/testimonios-web/armar.py` — los clips de WhatsApp enteros y en orden (solo sin
el silencio de cada punta), texto escrito a mano y alineado con la voz (MMS_FA), subtítulos Figtree 800 quemados,
720×1290, −16 LUFS. `preload="none"`: no pesan nada hasta que alguien aprieta play.
**Ojo con:** la portada que sale sola puede pillar los ojos cerrados (pasó con Daniela): elegir el cuadro mirando una
hoja de cuadros. Y no escribir «sin guion» en la página: a los dos se les mandó una guía para grabar.
**Pruebas viejas:** pruebas.cjs, prueba_revisar.cjs y prueba_meta.cjs fallaban IGUAL antes de este cambio porque no
conocían el aviso de videos (`/api/agenda-web/video`, del 21-10): se les enseñó a contestarlo 204. Quedaron 414/0, 421/0
y 80/0; prueba_medir 27/0 y la nueva prueba_testimonios 49/0 (390, 360 y 1366: play, uno a la vez, sin scroll de lado).

## 21-10-2026 (noche) — Modo prueba: las pruebas no cuentan para Meta
**Pedido (Lukas):** «que estas pruebas no cuenten para el estudio de Meta». Del 19 al 21-10 todos los Lead/Schedule del
pixel fueron pruebas nuestras (6 avisos el 21-10).
**Hecho:** abrir cualquier página con `?prueba` (o `?prueba=1`) lo prende en ese navegador (`localStorage waly_prueba`),
`?prueba=0` lo apaga. Prendido: el pixel no se carga (ni PageView, ni Lead, ni Schedule, ni VisitaDesdeIA; `fbq` no
existe y `oTrack` no hace nada), `medir-video.js` no mide y agenda.js manda `prueba:true` en el contacto y la reserva
(la app no se lo avisa a Meta y no lo cuenta en «Formularios»). Cartel abajo a la izquierda «Modo prueba · no cuenta
para Meta», sin tomar los clics. Sin almacenamiento vale solo para esa visita. El número de Lukas cuenta como prueba
igual (lo decide la app), aunque la página no esté en modo prueba: OJO, eso solo frena el aviso del SERVIDOR; el pixel
del navegador sí se dispara si no se abrió con `?prueba`.
**Decisión:** el pixel queda envuelto en `if(!window.WALY_PRUEBA){…}` en vez de un `fbq` de mentira: si la decisión
fallara, el pixel carga como siempre (nunca se pierde una visita real por un error del modo prueba). En 31 de las 33
páginas el pixel está al final del body: la decisión va justo antes, igual que en el <head> de la portada y /metodologia.
**Pruebas:** `prueba_modo.cjs` nueva, 45/41 contra la versión anterior y 86/0 después (Edge 390 y 1366; las 33
páginas con y sin `?prueba`; con el botón pegado abajo en el teléfono el cartel tapa una esquina de 22 px, pero el
toque llega igual). Las viejas, iguales que antes: pruebas 414/0, prueba_revisar 421/0, prueba_meta 80/0,
prueba_medir 27/0, prueba_testimonios 49/0.
**22-10, corrección del revisor (sonnet):** con el número de Lukas y SIN `?prueba` el pixel del navegador igual mandaba
el Lead y el Schedule, mientras el aviso a Lukas decía «no se mandó a Meta». Ahora agenda.js lee la respuesta del
contacto: si la app dice `prueba:true`, `fbq` queda mudo y el navegador pasa a modo prueba para las páginas siguientes
(la reserva ya sale con `prueba:true`). `prueba_modo.cjs` caso f: 4 fallas con 0e70159, 93/0 con el arreglo. Viejas
iguales: 414/0, 421/0 (una corrida dio 420/1 por lentitud del PC en 5j, repetida 421/0 y 421/0 con la versión
anterior), 80/0, 27/0, 49/0. Lo que queda: el PageView de esa visita sí llega (no es un Lead).

## 03-12-2026 — Web de marca walybot.cl/waly (estilo Vambe)
**Acierto/lección 1:** un `<svg><use href="#icono"/></svg>` con solo `width` en el CSS y sin `viewBox` en el `<svg>` de
afuera queda de **150 px de alto** (alto por defecto del navegador): se veía un rectángulo blanco gigante en la tarjeta
«Agendado» y en las casillas de «Misiones». Arreglo: todo ícono con `width` Y `height`.
**Lección 2:** la grilla del bento de 3 columnas con una tarjeta alta dejaba 2 huecos; la sexta tarjeta va a lo ancho
(`.card.row`) y en tablet la alta se manda al final (`order:3`) para que no quede una tarjeta sola.
**Lección 3:** la captura de página completa en iPhone (escala 3) sale con tramos en blanco que NO existen en la página
(se comprobó sección por sección con `locator.screenshot` y con la lista de bloques sin mostrar = 0). Para revisar el
celular, capturar por secciones con escala 1.
**Pruebas:** Playwright iPhone 13 / 820 / 1440 sin desborde horizontal (ancho de página = ancho de pantalla) y sin
errores de la página; con `?prueba` el pixel no se carga (0 pedidos a Meta).

## 03-12-2026 — Planes nuevos en la portada y en /waly
- Pedido de Lukas: se elimina el Esencial ($200.000), Pro pasa de $310.000 a $320.000 y entra «Diagnóstico» $10.000
  (después de la 1.ª reunión sin costo: propuesta a la medida con 2 opciones, presentada en una 2.ª reunión). Logo de
  CDS Diagnóstico agregado a /waly (dibujado en azul oscuro igual que los otros, a partir de su cabecera).
- Acierto: al sacar el Esencial, el Pro decía «Todo lo del Esencial» → se le pasaron esas 4 cosas al Pro. En /waly la
  pregunta del software y el cierre («reunión de diagnóstico sin costo») chocaban con el diagnóstico de $10.000: corregidos.
- Ojo: las ~30 guías todavía muestran el esquema viejo (Plan Pro $244.000 / Business Pro $313.000). No se tocaron.

## 03-12-2026 — Landing nueva walybot.cl/videos-para-clinicas (videos con la marca de la clínica)
- Pedido de Lukas: vender a clínicas NUEVAS 8 videos al mes a $89.000 + IVA (sin mes gratis), con una sola acción: la
  reunión gratis. Se reusó agenda.js tal cual (formulario → calendario en la misma página); la reserva llega a la app
  con `plan:'Videos para clínicas'` («Interesado en: …» en la nota). Lead con content_name «Formulario videos».
- Videos: 2 de muestra con una clínica inventada («Dental Lumen», AGW20 y AGW21 Lumen sellados, recomprimidos a crf 23
  con el audio copiado, ~15 MB) + 4 de @waly_ia desde /redes/ (agw29, AGW36-v3, AGW40-v3, agw31). Todos con
  `preload="none"` y póster en `img/videos-clinicas/` (al cargar la página se bajan 0 bytes de video).
- Ojo: los 4 de /redes/ todavía dicen «Síguenos @agente.waly» al final. Cuando salgan las versiones con @waly_ia,
  cambiar el nombre del archivo en la página. De paso: el pie de /waly apuntaba a instagram.com/agente.waly → @waly_ia.
- Lección: en un calendario que se vuelve a dibujar al elegir un día, la prueba tiene que buscar el día por su
  atributo (`[data-dia="…"]`) cada vez; el elemento guardado de antes queda suelto del DOM.
- Pruebas: Playwright con Edge a 390, 360 y 1366, app reemplazada por un doble: 60/0 (rewrite, sin desborde, 0 videos
  al cargar, play y uno a la vez, formulario → calendario → reserva con prueba:true, sin pixel con ?prueba y con
  pixel sin él, / y /waly con el enlace nuevo). Único 404: /_vercel/insights (solo existe en Vercel).

## 09-12-2026 — Etiqueta de Google (GTM-5QHMW8PS) y el clic de Google Ads (gclid)
- Etiqueta en las 35 páginas que tienen el pixel de Meta (las mismas que cargan agenda.js; /waly incluida). Va justo
  después de `<meta charset>` (no antes: el charset tiene que quedar en los primeros 1024 bytes) y el `<noscript>` justo
  después de `<body>`. Con modo prueba (`?prueba` o `waly_prueba` guardado) GTM no carga, igual que el pixel.
- agenda.js guarda `gclid`/`gbraid`/`wbraid` en localStorage (`waly_google_clic`) 90 días y los manda dentro de `meta`
  (`meta.gclid`, `meta.gbraid`, `meta.wbraid`, `meta.google_clic_fecha`) al contacto y a la reserva. Si llega con gclid
  y sin utm, el utm queda `google/cpc` (antes «entró directo»). Avisos a GTM sin datos de la persona: `waly_formulario`
  y `waly_reunion` en el dataLayer (en GTM hay que crear los activadores con esos nombres).
- ⚠️ La app (whatsapp-conejeros) todavía NO guarda el gclid: solo guarda `origen` (utm.source + campaign, 50 + 50
  caracteres, sin «=», máximo 80) y un gclid real tiene ~90-100. Meterlo ahí lo cortaba y no servía para Google. Hace
  falta una columna `gclid` en `seguimiento_web` (y en la reserva) leída de `meta.gclid`.
- Lección: el repo local `main` estaba DIVERGIDO (3 commits viejos de la landing /auditoria del 04-11 sin subir + 142
  de atraso). Se trabajó en un worktree limpio desde `origin/main` para no subir trabajo ajeno.
- Prueba: Playwright con la app interceptada (nada llegó a la app ni a Meta): localStorage con el gclid tras llegar,
  sigue en /privacidad, el cuerpo del contacto lleva `gclid`, dataLayer recibe `waly_formulario`, con `?prueba` 0
  pedidos a gtm.js.

---

## 10-12-2026 · La web de Waly pasó a ser la portada y el formulario vive en /reunion

- **Qué cambió:** `waly.html` → `index.html` (portada) y la portada vieja → `reunion.html` (walybot.cl/reunion, fuera de Google).
  `/waly` redirige a `/`. Los enlaces viejos `walybot.cl/#reservar` los ataja un script al principio de `index.html`.
- **Ojo:** la portada lleva lo que sostiene Google (datos JSON-LD, canonical y las 27 guías en el pie). Si se rehace, no perderlo.
- **Vista previa en WhatsApp/Instagram:** la imagen era SVG y esas apps no la muestran; ahora `img/og-waly.png`.
- **waly-landing.css** viste /reunion y /metodologia igual que la portada; no toca el formulario.
- **Call center:** solo dice lo que el agente telefónico hace hoy (contesta, resuelve dudas, toma datos, graba). No decir que
  agenda solo por teléfono ni que llama a confirmar hasta que esté funcionando en una clínica.

## 10-12-2026 · Menú de la portada: las llamadas van abajo, no arriba
- Se probó un menú con Waly Apps/Web/Ads/Call/Work y Lukas lo devolvió el mismo día («al final es todo 1», «no me gusta
  venderlo así»). El menú queda: Cómo funciona, Producto, Resultados, Primera reunión, Preguntas. El call center vive solo
  en su sección de más abajo: no ponerlo en el menú ni en la frase de la portada.

## 11-12-2026 · Los ejemplos de conversación hablan como el bot de verdad
- Lukas: la limpieza no se contesta con un precio («$35.000») y Waly no entrega las horas en cuadritos. Medido en Yaber, Anpalex
  y Medifis: el valor se da en la evaluación sin costo y las horas van en una frase («tengo el jueves a las 10:30 o a las 16:00
  con la Dra. Paz. ¿Cuál le acomoda?»). Arreglado en el chat de la portada y en la llamada de ejemplo (audio nuevo, `?v=2`).

## 11-12-2026 · En walybot.cl nunca «al tiro»
- Lukas: en la página se dice «responde enseguida». Vale para todo texto visible y descripciones de Google.

## 11-12-2026 — Guía publicada que daba 404 (/no-doy-abasto-whatsapp-clinica)
- Estaba en el mapa del sitio y con 32 enlaces, pero sin su línea en `rewrites` de vercel.json: con `.html` abría, sin
  `.html` (como la enlaza todo el sitio) daba 404. Por eso Google la tenía como «descubierta, sin guardar».
- Lección: página nueva = 4 lugares (archivo, vercel.json, sitemap.xml, enlaces), y al publicar se prueba el código de
  respuesta de TODAS las direcciones del mapa, no solo la nueva.

## 11-12-2026 · Etiqueta de Google en TODAS las páginas y el gclid llega a la app
- Faltaba en `eliminar-datos.html` (la única sin pixel): ahora las 37 páginas la tienen (fuera queda solo
  `google990f0f0b9bafff45.html`, que es la verificación de Search Console y no se toca).
- No hay plantilla ni script que genere las páginas: cada guía nueva se hace copiando una existente, así que trae el bloque GTM.
  Chequeo antes de subir una página nueva: `for f in *.html; do grep -c GTM-5QHMW8PS $f; done` → 2 en cada una (head + noscript).
- La app (whatsapp-conejeros) ya guarda el gclid entero (columnas `gclid/gbraid/wbraid` de `seguimiento_web`, 11-12): se cerró lo
  que quedó abierto el 09-12.

## 16-12-2026 · El calendario muestra solo los próximos 4 días hábiles
- Pedido de Lukas, junto con sacar las horas ocupadas falsas (eso vive en la app). Los días los dice la app (`GET /api/agenda-web?dias=1`, con feriados);
  si no contesta, agenda.js usa los 4 hábiles desde mañana. Cambiar la cantidad = `DIAS_HABILES_WEB` en whatsapp-conejeros/src/lib/agenda-web.ts.

## 17-12-2026 — El ícono de Google se veía enorme
**Causa:** la gota llenaba el 87 % del lienzo en favicon.svg/.ico/.png, y Google lo recorta en un círculo.
**Arreglo:** los 10 íconos con la gota al 50 % del ancho (viewBox `96.6 86 340 340`), mismas direcciones de archivo. `logo-waly.svg` (encabezado) no se tocó.
**Regla:** todo ícono nuevo de Waly lleva la gota a la mitad del lienzo, nunca a sangre.

## 17-12-2026 — Logo nuevo: anillo fino con los ojos del robotito
Fuente única: `conejeros-lab/logo-waly-buscadores/piezas.py` (SVG) y `web.cjs` (íconos). El hoyo va relleno de blanco para que los ojos se lean sobre fondo oscuro.
Pestaña (16 y 32 px) al 72 %, porque a la mitad los ojos se borran; de 48 px para arriba (Google, celular) a la mitad. La portada ya no ofrece el SVG como ícono: Chrome lo prefería y en la pestaña quedaba ilegible.
**Corrección 15:26 del mismo día:** Lukas no quiere lo negro: el logo va SIN ojos en todas partes. Los ojos (celestes) salen solo en la animación final de los videos (`CierreWaly`).

## 17-12-2026 — Calendario: dos semanas para elegir y las horas las dice la app
- Corrige lo del 16-12 (4 días): Lukas quería dos semanas abiertas. Los días siguen viniendo de la app (`DIAS_WEB`); el respaldo son 10 días de lunes a viernes.
- Cada día se dibujan las horas que manda la app en `slots` (antes la lista fija de agenda.js): 5 que se reservan, desde las 10:30, más 2 o 3 ocupadas en horas que Lukas no atiende.
**Forma final (15:48):** Lukas eligió el triángulo suave (forma 1) con el centro TRANSPARENTE: el blanco se notaba en la pestaña y la forma anterior se veía redonda.

## 18-12-2026 · Página nueva daba 404 sin .html
- Error: se agregó waly-vs-alexia-agendapro.html (sitemap y pie de 30 guías) pero /waly-vs-alexia-agendapro daba 404: cada página necesita su rewrite en vercel.json (no hay cleanUrls).
- Arreglo: rewrite agregado (ea759c9). Regla: página nueva = html + vercel.json + sitemap + pies, y probar la URL limpia con curl antes de avisar a IndexNow.

## 18-12-2026 · Google mostraba la foto del robot viejo con franjas grises, y «chatbot clínicas» sin aparecer
- Foto: og:image era 1200x630 con el robot pixelado; Google la mete en un cuadrado con franjas. Ahora img/waly-cuadrada.png (1200x1200, todo lo importante en la franja central para que el recorte de Facebook/WhatsApp no corte nada) + primaryImageOfPage en la portada. Las 31 guías usaban og-image.svg, formato que las redes no leen.
- Chatbot: medido el 18-12, puesto 81 a 98, 12 de 35 páginas «rastreada, no indexada» (incluida chatbot-clinica-dental-chile) y ninguna página apuntaba a «chatbot para clínicas». Se reescribió bot-whatsapp-clinica-medica-chile (ya indexada) y no se creó otra, para no competir entre páginas propias.

## 21-12-2026 · Página hub /mejores-chatbots-ia-clinicas-chile y comparaciones viejas
- Acierto: cada dato de un competidor se sacó de su web el mismo día (fuentes en la sección «Fuentes» y en un comentario HTML); lo que no se pudo comprobar quedó fuera.
- Hallazgo: al revisar, varias comparaciones antiguas ya no calzan con las webs de hoy. Clinera ahora cobra por profesional (US$29 o US$23 anual, plan con IA) y no los planes Vortex/Atlas/Summit; DentiPilot ahora publica Instagram, Messenger, Medilink y Mi Agenda Clínica; el Contact Center IA de Dentalink dice «exclusivo para clientes de Dentalink» y publica $50.000 IVA incluido para un solo profesional; agendapro.com/cl/planes-int da 404. Regla: una página vs lleva fecha y se revisa cada 3 meses.
- Hecho el mismo día: las 3 comparaciones (Clinera, DentiPilot, Contact Center de Dentalink) se pusieron al día con la fecha 21-12-2026 y dateModified en su JSON-LD; «24/7» y «24 horas» salieron de las 10 páginas y de llms.txt (el bot calla de 3 a 7 AM en una clínica). Error evitado: el script de reemplazos convertía el salto de línea solo en el texto nuevo, así que un texto viejo con salto no calzaba en el archivo CRLF; el conteo esperado por reemplazo lo atajó. Queda fuera, sin tocar: «al tiro» en bot-whatsapp-clinica-medica-chile, «a cualquier hora» en consultas-examenes y «La mejor IA» en index y reunion.

- 21-12 18:35 ERROR: se sacó el «24/7» por una nota vieja (sept, «Medifis calla de 3 a 7»). Lukas confirmó que Waly SÍ contesta toda la noche; revertido en cff6758. Antes de quitar una promesa del sitio, preguntar si sigue siendo cierta.

## 22-12-2026 · Página del estudio de las 55 clínicas (/estudio-whatsapp-clinicas-dentales-chile)
- Idea del agente de marca, aprobada por Lukas. Números re-contados el mismo día con `video-experimento/scripts/analisis.cjs`: iguales al análisis del 20-10.
- Acierto: el agente decía «clínicas de Santiago»; eran 47 de Santiago y 8 de regiones. El «17 de 28 automáticos» del análisis no sale del script y quedó fuera; se usó «19 automáticos, ninguno dio precio de noche», que sí.
- Lección: el repo local `main` seguía divergido (8 adelante, 257 atrás). Se trabajó en el worktree `~/wt-estudio-55` desde `origin/main`.
- Pruebas: Edge 390/360/1366 sin desborde ni errores; en vivo 200 y las 37 direcciones del mapa en 200; aviso a IndexNow.

## 23-12-2026 · Mejoras SEO con datos de Search Console (23-11 a 20-12: 222 impresiones, 3 clics)
- Títulos y descripciones nuevos en ley-21719, secretaria-virtual («clínica dental») y reducir-ausentismo («no show»); portada con FAQPage (sale de las preguntas visibles) y Service; descripciones de más de 200 recortadas a 155.
- /metodologia quedó con canonical y Open Graph pero NO entró al mapa ni a llms.txt: es página del embudo con noindex a propósito (meta y cabecera en vercel.json).
- Pendiente de revisar con Lukas: la guía de la Ley 21.719 dice que rige desde el 1-12-2026 y la Ley 21.855 la habría corrido al 15-10-2027. El título y la descripción nuevos no llevan fecha.

## 23-12-2026 · Página del estudio «clínica cerrada» (/estudio-pacientes-clinica-cerrada)
- Números entregados ya medidos (4 centros, 23-11 al 20-12): 848 de 3.104 = 27,3 %. Centros anónimos; para nombrarlos, comentario NOMBRES junto a la tabla. La franja se muestra sin conclusiones (el revisor dijo que «antes de abrir es el mayor» no es robusto).
- La página se arma con `ws-tmp/estudio/gen_pagina.py` (suma porHora de los 4 res3_*.json). Rewrite, sitemap, llms.txt, portada (30 guías) y pie de 36 páginas hechos; sin subir.
- Ojo: estudio-whatsapp-clinicas-dentales-chile.html tiene un salto de línea doble raro en el pie; si se «arregla», git marca el archivo entero como cambiado. La tabla de 3 columnas necesitó ancho fijo para no desbordar en el celular.

## 23-12-2026 · Calculadora «¿cuánta plata pierde tu clínica?» (/calculadora-pacientes-perdidos-clinica)
- Solo el 27 % con la clínica cerrada es dato medido; el 20 % que se va, el 30 % que agenda, los 20 mensajes y los $40.000 son supuestos o ejemplos y van marcados así. Si se cambia un valor por defecto, cambiar también el ejemplo escrito en el HTML (resultado, pasos, pregunta frecuente y schema) y en llms.txt.
- La cuenta se hace en el navegador y no manda nada; por eso el botón de compartir pasa solo el enlace, sin los números de la clínica.
- Se arma con `ws-tmp/calculadora/gen.py` (cabeza y pie copiados del estudio de clínica cerrada) y se prueba con `probar.cjs` (anchos 320 a 1440, sin desbordes). Playwright en este PC solo abre con `channel: "msedge"`. Pie de 36 páginas y portada (31 guías) hechos.

## 29-12-2026 · /reunion: el formulario va primero (los anuncios de Meta ahora llegan directo ahí)

- **Qué había:** en el teléfono (390×844) el formulario partía a 675 px: título, lista, video y recién ahí los campos. En computador iba a la derecha del video.
- **Qué se hizo:** solo ORDEN con CSS en `reunion.html` (bloque «EL FORMULARIO VA PRIMERO», después de `waly-landing.css`): teléfono y tablet = título → formulario → «Conecta en un solo lugar» → video (formulario de 344 a 825 px, botón incluido); computador = formulario a la izquierda, video a la derecha y la mascota a la esquina izquierda (por la derecha tapaba «Tu servicio al cliente»). El HTML, los textos, el píxel y `agenda.js` no se tocaron; la portada tampoco.
- **Cómo se probó sin ensuciar Meta:** capturas con `?prueba=1` (no carga el píxel) y una prueba de punta a punta en local con Playwright cortando todo lo que no es localhost: el `Lead` sale con su `eventID` y el contacto lleva `utm` y `fbc`.
- **Lo que NO arregla:** quien deja sus datos pasa a `/metodologia`, y ahí el calendario sigue DEBAJO del video largo (el texto aprobado dice «Mira el video y, más abajo, agenda»). En computador de 768 de alto el botón «Ver el video» sigue quedando bajo el borde (igual que antes).
- **Error al preparar la copia:** este repo pesa 7 GB por `redes/`. Copia liviana = `git clone --filter=blob:none --no-checkout --depth 1` + `sparse-checkout`; en Git Bash el patrón `'!/redes/'` se convierte en `!C:/Program Files/Git/redes/` y empieza a bajar los 7 GB: va con `MSYS_NO_PATHCONV=1`. La carpeta `C:\Users\lukas\conejeros-solution` está 294 commits atrás de `origin/main`: no editar ahí sin actualizarla.

## 02-01-2027 — Método Waly en la portada
La sección `#primera-reunion` pasó de 3 pasos a los 4 del Método Waly (Mirar, Atender, Medir, Escalar); menú y pie dicen «Método Waly»;
pregunta nueva en las frecuentes (también en los datos para Google) y bloque en `llms.txt`. Las anclas `#primera-reunion` y `#planes` no
cambiaron. Revisado en 390, 820 y 1440 sin desborde ni errores. `/reunion` y las guías no se tocaron.
