# Schoolwork

Un solo repositorio para las apps de estudio del cole, ordenadas por **asignatura** y **unidad**. Cada asignatura tiene su mascota y sus colores; cada unidad trae sus temas, fichas de estudio, preguntas y glosario. Funciona en móvil, tablet y ordenador, se puede instalar en la pantalla de inicio y va sin conexión.

Publicada en **https://javiercastillomejia.github.io/schoolwork/**

## Qué hay ahora

| Asignatura | Mascota | Unidades |
| --- | --- | --- |
| Natural Science (4º de Primaria, Anaya) | 🐨 **Koa, el koala** (gana una hoja de eucalipto por cada acierto a la primera) | Unit 2 · *Animals and human beings*: 10 temas, 114 preguntas y 25 palabras |
| English | 🦎 **Baco, el camaleón** (cambia de color igual que los verbos irregulares cambian de forma; una estrella por cada acierto a la primera) | *Irregular verbs*: los 74 verbos de la hoja de clase en 11 semanas (la app de verbos que se hizo primero, ahora dentro de Schoolwork) |
| Social Science (Ciencias Sociales) | 🦘 **Tula, la canguro** (salta de un lado a otro del mapa de España; clava una chincheta por cada acierto a la primera) | *Mapa de España*: las 50 provincias, las 17 comunidades autónomas (y Ceuta y Melilla) y sus capitales, en 10 temas, con mapa interactivo y un examen solo de comunidades y capitales |
| Música | 🐤 **Trino, el canario** (amarillo como la caja del carillón; canta las notas mientras se toca) | *Carillón*: un xilófono de 25 barras con los colores del carillón de clase, para tocar libre o practicar **Jingle Bells** (estrofa y estribillo, como la ficha) |
| Matemáticas (4º de Primaria, Anaya) | 🦭 **Lola, la foca** (gana un pez por cada acierto a la primera; lleva una pelota partida en cuartos) | Unidad 3 · *Las fracciones*: 7 apartados del temario, la hoja de repaso del cole (26 ejercicios) y 16 palabras; *Las tablas de multiplicar* (del 1 al 10) con tarjetas que se giran |

## Cómo funciona

- **Nombre y edad**: se piden la primera vez y sirven para todas las asignaturas. La mascota llama al alumno por su nombre.
- **Adaptado a la edad**:
  - hasta 8 años: 3 opciones por pregunta, 5 preguntas nuevas al día, quiz de 8 preguntas y pistas;
  - 9 y 10 años: 4 opciones, 6 nuevas al día, quiz de 10 y pistas (quitan una opción incorrecta);
  - 11 y 12: 8 nuevas al día y sin pistas;
  - 13 o más: 10 nuevas al día.
- **Reto de hoy** (unos minutos): los repasos que tocan y las preguntas nuevas del día, en el orden del libro. Primero salen las de los temas que ya se han abierto (lo que se está viendo en clase). Al terminar, **¡Quiero más!** sigue sin límite.
- **Cajas de Leitner** (como en la app de verbos): cada pregunta sube de caja al acertarla y tarda más en volver (1, 3, 7 y 21 días). Si se falla, vuelve a la caja 1 y se repite unas preguntas después en la misma sesión.
- **Tu camino**: los 10 temas, cada uno con su ficha de estudio (palabras clave resaltadas, tablas, cómic, mapa conceptual…), botón **Escuchar** (lee la ficha en inglés británico y va marcando lo que lee) y **Practise this topic**: 10 preguntas al azar del tema, con la explicación de cada respuesta. Estrellas según la mejor nota: ★★★ con 90 % o más, ★★ con 70 % (tema aprobado), ★ con 50 %.
- **Ejercicios de mates de verdad**: escribir fracciones (numerador sobre denominador), números mixtos y decimales; comparar con <, > o =; ordenar tocando las fracciones; clasificar en propias, impropias y unitarias; unir parejas de equivalentes; colorear o rodear partes de barras, círculos y grupos; leer la recta numérica. Muchos salen **con números nuevos cada vez**, así que no se aprenden de memoria. En sumar, amplificar y simplificar vale cualquier fracción equivalente correcta.
- **Mapa interactivo de España** (Social Science): Tula, la canguro, entra saltando por un lado del mapa y se pone junto a la provincia, comunidad, capital, mar o país que pregunta («¿Qué provincia señala Tula?»). En «Toca Soria en el mapa» se toca la provincia (en las comunidades vale cualquiera de sus provincias), Tula salta hasta allí y, al corregir, salta a la buena y dice su nombre. Las fichas traen el mapa para explorar (tocar una provincia o su nombre) y el botón **Mapa mudo**, que quita los nombres.
- **Hoja de repaso**: los 26 ejercicios de la hoja del cole, en el mismo orden («Hacer la hoja entera») o 10 al azar, con la solución explicada de cada uno. Las soluciones están también en `src/subjects/matematicas/unidad-3/CONTENT.md`.
- **Mapa conceptual con huecos**: en *Map your ideas!* se pueden esconder las palabras clave y destaparlas tocando, como los huecos del libro.
- **Fichas**: el glosario en tarjetas que se giran (palabra y traducción delante, definición detrás), barajadas, con audio.
- **Mis fallos**: repasa las preguntas que más cuestan.
- **Examen final**: 20 preguntas al azar de toda la unidad, sin corrección hasta el final, nota sobre 10 (Sobresaliente, Notable, Bien, Suficiente, Insuficiente), corrección completa y "Practicar mis fallos". Los fallos vuelven al reto.
- **Exámenes de solo unos temas**: una unidad puede traer exámenes aparte (en `exams` de su `index.ts`), con las mismas reglas que el final. En Social Science está **Comunidades y capitales** (`#/social-science/mapa-de-espana/exam/comunidades-y-capitales`): 20 preguntas solo de los temas *Las comunidades autónomas* y *Las capitales*. Su nota se guarda aparte de la del examen final.
- **Racha** de días seguidos estudiando (común a todas las asignaturas) y premios de la mascota.

El progreso se guarda en el navegador del dispositivo (localStorage). Se puede borrar por unidad desde **Ajustes**.

### English · Irregular verbs

Es la app de verbos irregulares tal cual (Baco, semanas, presentar cada verbo, elegir y escribir con corrección de erratas, «Mis verbos», repaso a su aire y examen en tabla como la hoja), metida como unidad con **app propia**: se abre a pantalla completa con sus colores. El nombre y la edad los pone Schoolwork (se cambian en los ajustes generales) y la racha es común a todas las asignaturas. Su progreso se guarda aparte (`verbos-irregulares:v1`).

### Matemáticas · Las tablas de multiplicar

Otra unidad con app propia (`src/subjects/matematicas/tablas/app/`), para las tablas del 1 al 10 con **tarjetas que se giran**:

- **Dos formas de responder** (botón de arriba): *Escribir* el resultado con un teclado de números (la tarjeta se gira sola y dice si está bien), o *Girar* la tarjeta después de pensarlo y decir «¡La sabía!» o «No la sabía».
- **Detrás de la tarjeta**: el resultado, el dibujo de puntos (7 × 8 son 7 filas de 8), el **truco** con los números de esa operación (×8 es doblar tres veces: 7 → 14 → 28 → 56; ×9 es ×10 y quitar uno; ×6 es ×5 y uno más…), la otra forma (7 × 8 = 8 × 7), rimas para las rebeldes (5, 6, 7, 8: 56 = 7 × 8) y, en la del 9, el truco de los dedos.
- **Reto de hoy**: primero las que se han fallado, luego los repasos que tocan y hasta 15 nuevas al día (las difíciles antes que las de ×1, ×2, ×5 y ×10). Cajas de Leitner como en el resto: la que se acierta la primera vez pasa directa a la caja 3 (las tablas ya se han estudiado mucho); la que se falla vuelve a salir 3 tarjetas después y otra vez mañana. A las que ya se saben a veces se les pregunta al revés: «7 × ? = 56».
- **Las rebeldes**: practicar solo las que se fallan. **Mi mapa**: las 100 operaciones en una cuadrícula que se colorea (sin ver, se resiste, aprendiendo, me la sé, ¡dominada!). Tocando una fila se abre **esa tabla** en mini tarjetas para decirla en voz alta y girarlas, o practicarla salteada.
- Lola, la foca, gana un pez por cada acierto a la primera, cuenta las seguidas y guarda el **récord**. **Trucos** reúne todos los trucos. Su progreso se guarda aparte (`tablas:v1`) y se sincroniza con la cuenta.

### Música · Carillón

Otra unidad con app propia (`src/subjects/musica/carillon/app/`), pensada para practicar en la tablet o el móvil sin llevar el carillón a cuestas:

- **El instrumento**: 25 barras, de SOL↓ a SOL↑, como el carillón de clase: abajo las 15 de colores (DO rojo, RE naranja, MI amarillo, FA verde, SOL azul claro, LA azul, SI morado), más largas a la izquierda, y arriba las 10 azules de los sostenidos. Se toca con varios dedos a la vez y, en *Tocar libre*, también deslizando el dedo. El sonido se sintetiza (Web Audio), sin archivos.
- **En horizontal y a pantalla completa**: si el móvil está en vertical, el carillón se dibuja girado, así que vale aunque esté puesto el bloqueo de rotación. El botón ⛶ pone la pantalla completa donde el navegador lo permite (Android, iPad, ordenador; en iPhone, mejor instalar la app en la pantalla de inicio). La pantalla no se apaga mientras se practica.
- **Jingle Bells**: las 16 filas de la ficha (8 de estrofa y 8 de estribillo), con las notas arriba y la letra debajo, igual que en papel. Se toca nota a nota y Trino avisa si una no es la buena. Tres niveles de ayuda: *Con luces* (brilla la barra que toca), *Sin luces* (solo la ficha) y *De memoria* (solo la letra). **🔊 Fila** y **🔊 Estrofa/Estribillo** la tocan para escucharla y cantarla (el ritmo es aproximado: la ficha no lo trae).
- Los nombres de las barras se cambian con el botón de arriba: DO · C, DO RE MI, C D E o sin nombres.
- **Reto de hoy**: tocar la canción entera. El porcentaje del inicio cuenta las filas tocadas alguna vez sin fallos. Su progreso se guarda aparte (`carillon:v1`). La ficha, pasada a texto, está en `src/subjects/musica/carillon/CONTENT.md`; para añadir otra canción, mira `songs.ts`.

El progreso que hubiera en la app antigua (`zunoagency.github.io/Irregular-verbs`) no pasa solo a esta: cada web guarda sus datos por separado en el navegador.

## Cuentas por invitación

Si se configura un servidor [PocketBase](https://pocketbase.io), Schoolwork pide una cuenta antes de nada y **solo se puede crear con una invitación** (cada código vale para una cuenta). Sin servidor configurado, la app va como antes, sin cuentas (así funciona también `npm run dev`).

- **Crear la cuenta**: con el enlace de invitación (`…/schoolwork/#/alta/<código>`) el código ya viene puesto; si no, se escribe a mano en «Tengo una invitación». Se escribe el **nombre** de la persona (es como la llama la app y la mascota; al entrar en otro dispositivo se pone solo) y se elige un **nombre de usuario** y una contraseña: no hace falta correo, porque los niños no suelen tenerlo (el nombre se guarda en minúsculas y sin tildes, «Ana García» → `ana.garcia`).
- **Entrar** en otro dispositivo: «Ya tengo cuenta», con el usuario (o el correo, si la cuenta lo tiene). La sesión dura **7 días** desde que se pone la contraseña y no se alarga al usar la app: pasada la semana hay que volver a escribirla (así no se olvida). Mientras dura, se entra también sin conexión. El plazo se cambia en el panel: `users` → *Options* → *Auth token duration* (en segundos; 604800 = 7 días).
- **Quitar el acceso**: borrar el usuario en el panel de PocketBase. La próxima vez que abra la app con conexión, vuelve a la pantalla de entrar.
- **Progreso en la cuenta**: el progreso (también el de los verbos y el carillón) se guarda en la cuenta, así que se puede seguir en cualquier dispositivo. Se guarda primero en el dispositivo (se puede estudiar sin conexión) y se sincroniza al abrir la app, unos segundos después de cada cambio, al dejarla y al volver la conexión. Si dos dispositivos han estudiado a la vez, se juntan: no se pierde nada (días, tarjetas, notas, exámenes y premios). El progreso que ya había en un dispositivo antes de esto se sube a la cuenta con la que se entre la primera vez. «Borrar progreso» en Ajustes lo borra también en la cuenta y en los otros dispositivos.
- **Cerrar sesión**: en Ajustes. El progreso sigue en el dispositivo; si después entra **otra** cuenta en ese dispositivo, se quita de él y se descarga el de la nueva (lo que no se hubiera llegado a subir de la anterior se pierde).
- Si alguien olvida la contraseña, se le pone una nueva desde el panel (colección `users` → el usuario → *Change password*). También se pueden crear cuentas a mano ahí: basta con `username` y contraseña; el correo es opcional.

### Ponerlo en marcha (PocketBase en Coolify)

1. En Coolify, el servicio PocketBase tiene que ir por **https** (en el dominio del servicio, `https://…`): la web está en https y el navegador no deja llamar a un servidor http.
2. Entra al panel (`https://<tu-pocketbase>/_/`) y crea el superusuario.
3. Prepara las colecciones y las reglas (se puede repetir; si ya lo pasaste antes, vuelve a pasarlo para crear la colección `progress`):
   ```bash
   PB_URL=https://<tu-pocketbase> PB_ADMIN_EMAIL=... PB_ADMIN_PASSWORD=... node scripts/pocketbase-setup.mjs
   ```
4. En GitHub, **Settings → Secrets and variables → Actions → Variables**, crea la variable `POCKETBASE_URL` con `https://<tu-pocketbase>` y vuelve a publicar (Actions → «Tests y publicación» → Run workflow).
5. Invita a alguien (escribe el código y el enlace para mandarlo):
   ```bash
   PB_URL=... PB_ADMIN_EMAIL=... PB_ADMIN_PASSWORD=... node scripts/pocketbase-invite.mjs "Para quién es"
   ```
   O desde el panel: colección `invites` → «New record» (el código se genera solo; la nota es para acordarte de a quién se la diste).
6. Programa copias de seguridad de PocketBase (en Coolify o en *Settings → Backups* del panel).

Las reglas que deja `pocketbase-setup.mjs`: nadie puede ver ni crear invitaciones salvo el administrador; una cuenta solo se crea con un código que exista y que no se haya usado; cada usuario solo ve su propia cuenta y no puede cambiarse el código; cada usuario solo ve y cambia su propio progreso (colección `progress`, un registro por usuario con todo en JSON, que se borra si se borra el usuario); se entra con nombre de usuario (o correo, si lo tiene) y contraseña, sin Google ni similares.

## Estructura

```
src/
  subjects/
    index.ts                     lista de asignaturas (SUBJECTS)
    english/
      index.ts                   asignatura: colores (violeta) y mascota (Baco)
      irregular-verbs/
        index.ts                 unidad con app propia: resumen para el inicio y borrar progreso
        app/                     la app de verbos (su motor, pantallas, tests y estilos en verbs.css)
    matematicas/
      index.ts                   asignatura: colores (océano) y mascota (Lola)
      unidad-3/
        CONTENT.md               temario, ejercicios y soluciones de la hoja
        study.ts                 apartados y fichas de estudio
        practice.ts              ejercicios de cada apartado (fijos y con números nuevos)
        sheet.ts                 la hoja de repaso del cole, ejercicio a ejercicio
        kit.ts                   piezas para escribir ejercicios de fracciones
        content.test.ts          resuelve cada ejercicio y comprueba las soluciones de la hoja
    social-science/
      index.ts                   asignatura: colores (tierra) y mascota (Tula)
      mapa-de-espana/
        CONTENT.md               lo que hay que saber y las erratas de las fichas
        zones.ts                 los temas de provincias (zona a zona)
        study.ts                 temas y fichas (con el mapa para explorar)
        questions.ts             preguntas generadas: cuál es, tócala, comunidad, capital…
        content.test.ts          comprueba provincias, comunidades, mapa y preguntas
    natural-science/
      index.ts                   asignatura: nombre, colores y mascota
      unit-2/
        CONTENT.md               contenido de la unidad tal y como se preparó (fuente)
        study.ts                 TOPICS (temas) y STUDY (fichas de estudio)
        questions.ts             QUESTIONS (la primera opción es la correcta)
        glossary.ts              GLOSSARY
        index.ts                 junta todo en la unidad
        content.test.ts          comprueba que coincide con CONTENT.md
  core/                          motor común a todas las unidades
    types.ts                     forma del contenido de una unidad
    task.ts                      ejercicios: tipos de respuesta, corrección y soluciones
    srs.ts                       cajas de Leitner
    session.ts                   reto del día, quiz de tema y repaso de fallos
    quiz.ts                      opciones, estrellas, notas y examen
    profile.ts                   ajustes según la edad
    stats.ts                     racha y progreso de cada tema
  maps/
    places.ts                    provincias, comunidades, capitales, mares y países
    spain-geo.ts                 el mapa ya dibujado (generado por scripts/build-spain-map.mjs)
    musica/
      index.ts                   asignatura: colores (sol) y mascota (Trino)
      carillon/
        index.ts                 unidad con app propia: resumen para el inicio y borrar progreso
        CONTENT.md               la ficha de Jingle Bells pasada a texto
        app/                     el carillón: barras (notes.ts), canciones (songs.ts), sonido (audio.ts) y estilos
  mascots/                       dibujos de las mascotas (Koa, el koala; Lola, la foca; Tula, la canguro; Trino, el canario)
  components/                    piezas de la interfaz (ficha, pregunta, corrección…)
  screens/                       inicio, unidad, tema, preguntas, examen, fichas y ajustes
  storage/store.ts               guardado del progreso
  lib/account.ts                 cuentas (PocketBase): alta con invitación, entrar y salir
  screens/Access.tsx             pantalla de crear la cuenta o entrar
```

Las direcciones son del tipo `#/natural-science/unit-2/topic/char`, así que se puede guardar el enlace a un tema concreto.

## Cómo añadir una unidad

1. Crea la carpeta `src/subjects/<asignatura>/unit-N/` copiando `natural-science/unit-2/` como plantilla.
2. Rellena `study.ts` (temas y fichas), las preguntas y `glossary.ts`. Hay dos clases de preguntas:
   - **de elegir** (como Natural Science): la **primera opción es la correcta** y lleva su explicación en `why`;
   - **ejercicios** (como Matemáticas, ver `src/core/task.ts`): elegir, escribir números o fracciones, comparar, ordenar, clasificar, unir parejas o colorear. Pueden ser fijos o **generar números nuevos** cada vez. Los `id` de las preguntas (`tema-01`, `tema-02`…) no deben cambiar después: el progreso guardado depende de ellos (añade las nuevas al final).
3. En `unit-N/index.ts` exporta la unidad (`id`, `label`, `title`, `subtitle`, `book`, `lang`).
4. Añádela a la lista `units` de la asignatura en `src/subjects/<asignatura>/index.ts`.
5. `npm test` comprueba los datos. Si guardas también el `CONTENT.md` de la unidad, copia `content.test.ts` y ajusta los números.

Las fichas de estudio admiten estos bloques (ver `src/core/types.ts`): `heading`, `p`, `list`, `table`, `pairs`, `tip`, `note` (nota en español para la familia, no se lee en voz alta), `dialogue` (cómic), `tree` (mapa conceptual), `steps`, `figure` (barra, círculo, grupo o recta numérica) y `map` (mapa de España para explorar). Los ejercicios pueden llevar un mapa (`map`, con el sitio que se marca) y la respuesta «tocar en el mapa». Las palabras clave se escriben entre `**dobles asteriscos**` y las fracciones entre corchetes: `[3/4]`, `[2 1/2]` (número mixto) o `[?/8]` (hueco). En español, las fracciones se leen en voz alta con palabras («tres cuartos»).

### Unidades con app propia

Si una unidad necesita algo muy distinto (como los verbos), puede traer su propia app: un `CustomUnit` (ver `src/subjects/types.ts`) con su componente, un resumen para el inicio (porcentaje, reto de hoy y días estudiados) y cómo borrar su progreso. Sus estilos deben ir dentro de un contenedor propio para no mezclarse con los demás (los verbos usan `.verbs-app`).

## Cómo añadir una asignatura

1. Crea `src/subjects/<asignatura>/index.ts` con su nombre, su tema de colores, su emoji (`icon`, el que sale en el inicio) y su mascota (nombre, cómo se presenta y qué premio gana).
2. Si lleva mascota nueva, dibújala en `src/mascots/` (con los ánimos `normal`, `happy`, `oops` y `party`) y añádela en `src/components/Mascot.tsx`.
3. Añade sus colores en `src/styles.css` con `:root[data-theme='<tema>']` (claro y oscuro).
4. Añádela a `SUBJECTS` en `src/subjects/index.ts`.

## Desarrollo

Requisitos: Node 22.

```bash
npm ci          # instalar dependencias
npm run dev     # servidor de desarrollo
npm test        # tests (Vitest)
npm run build   # compilación de producción en dist/
```

### El mapa de España

`src/maps/spain-geo.ts` se genera con `scripts/build-spain-map.mjs` (datos de es-atlas, del IGN, con licencia MIT, y de world-atlas para los países vecinos). Solo hace falta volver a generarlo si se quiere cambiar el dibujo; las instrucciones están al principio del script. El mapa se carga aparte, solo al abrir Social Science.

## Publicación

GitHub Actions pasa los tests, compila y publica en GitHub Pages cada vez que se sube algo a la rama por defecto del repositorio (`.github/workflows/deploy.yml`). Pages tiene que estar en **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Si el repositorio cambia de nombre, hay que actualizar `BASE` en `vite.config.ts`.
