# Simulador de casos clínicos de psicología

Aplicación web de práctica en la que un estudiante de psicología atiende a un
paciente sintético por fases: llegada, entrevista, evaluación del riesgo,
formulación, plan de intervención y revisión con evaluación por competencias.

Incluye 28 casos en 7 especialidades, cada uno en un archivo JSON validado.

Es un complemento de la práctica supervisada: no la reemplaza ni sirve para
evaluar, diagnosticar o atender a personas reales.

## Stack

- React 18 + TypeScript + Vite
- Estado: Zustand · Persistencia: `localStorage` (clave `psico-sim:v1`)
- Casos: JSON en `src/cases/` validados con Zod (`schema.ts`)
- Tests: Vitest (lógica) + Playwright (flujo, Chromium y Firefox)
- Funciona sin backend. La conversación con IA es opcional y usa una función de servidor (`api/paciente.ts`).
- Exportación de resultados a CSV desde el navegador.
- Español (Colombia). Todo el texto en `src/i18n/es.json`.

## Comandos

```bash
npm install            # instalar dependencias
npm run dev            # servidor de desarrollo (http://localhost:5173)
npm run build          # typecheck + build de producción
npm run preview        # servir el build
npm test               # tests unitarios (Vitest)
npm run e2e            # tests de flujo (Playwright) — requiere navegadores
npm run typecheck      # tipos de la aplicación y de la función de servidor
```

Instalar los navegadores de Playwright (una sola vez). En esta máquina la caché
global se limpia de forma intermitente, así que los guardamos dentro del proyecto
en `.pw-browsers/` (ya configurado en `playwright.config.ts`):

```bash
# PowerShell
$env:PLAYWRIGHT_BROWSERS_PATH='./.pw-browsers'; npx playwright install chromium firefox
# bash
PLAYWRIGHT_BROWSERS_PATH=./.pw-browsers npx playwright install chromium firefox
```

`npm run e2e` usa esa misma ruta automáticamente.

## Estructura

```
api/          función de servidor de la conversación con IA (opcional)
src/
  app/        shell, store (Zustand), reloj, stepper, tema, estilos
  phases/     una pantalla por fase (Inicio, Llegada, Entrevista, Riesgo,
              Formulacion, Plan, Revision)
  engine/     tipos, reloj y reglas de transición de fases
  scoring/    rúbrica, penalizaciones/topes, normalización, regla de riesgo
  cases/      schema Zod + JSON de casos (lucia-ansiedad-01.json) y sesiones de control (seguimiento.ts)
  art/        ilustraciones y avatares (los aporta el diseñador) + placeholder
  i18n/       es.json
  teacher/    panel de docente y exportación CSV
  persist/    capa de localStorage
tests/
  unit/       Vitest (casos, engine, scoring, sinónimos, proceso, realismo, conversación, ia, csv)
  e2e/        Playwright (recorrido, recepción, flujo completo, proceso de tres sesiones, riesgo, reanudar, pausa y ayuda, celular, modo realista, conversación con IA)
```

## Arte

Las ilustraciones van en `src/art/` según las rutas declaradas en el JSON del
caso (p. ej. `art/cases/lucia/avatar.png`). Si falta un archivo, la app muestra
un placeholder neutro con el nombre esperado, sin romper el flujo. Ver
`src/art/README.md`.

## Puntuación (resumen)

Cinco competencias (0–100): Alianza y entrevista (20), Evaluación del riesgo (25),
Formulación (20), Plan (20), Gestión del tiempo (15). Topes por penalización:
error grave ≤ 50; riesgo no evaluado ≤ 40; sin medida de seguridad obligatoria
≤ 60. La regla de nivel de riesgo es configurable en `src/scoring/risk.ts`.

Un caso queda logrado desde 70 (`NOTA_LOGRADA`) y cuenta la mejor nota: no hace falta llegar a 100.

En la formulación cuenta la idea, no la palabra. `src/scoring/sinonimos.ts` reúne otras maneras de decir cada clave
(«terminó con su novia» vale por «ruptura»), y la revisión muestra la frase que se reconoció. Con la IA activa, además
se le pide que señale las ideas que el diccionario no encontró; solo cuentan si la cita está escrita en el texto.

### Proceso de tres sesiones

Cada paciente se puede atender tres veces: la primera consulta, un control dos semanas después y otro a los dos meses.
Cómo llega depende de lo que hizo el estudiante.

- `src/scoring/proceso.ts` calcula cuánto ayudó cada sesión (`efectoDe`): medidas elegidas, faltantes y errores graves,
  confianza, riesgo, formulación y despedida. De ahí sale si la persona **mejora**, sigue **igual** o **empeora**. Pesa
  más lo reciente, así que un error se puede corregir. Con un error grave o sin una medida obligatoria nadie mejora.
- `src/cases/seguimiento.ts` deriva el caso de esa sesión a partir del original: estado, preguntas, nivel de riesgo, plan
  y dudas. La persona cuenta qué pasó con cada decisión y recuerda lo que se le dijo.
- En la tercera hay que decidir si se cierra, se continúa o se cambia el abordaje. La revisión muestra el desenlace, cómo
  está la persona seis meses después y qué ayudó o no en cada sesión.
- Los umbrales y pesos son una regla pedagógica propia, no una medida clínica validada.

## Estructura del centro (interfaz)

El inicio es la recepción del centro: un cuarto a pantalla completa con los pacientes sentados. Se mira alrededor con el mouse, el dedo, la rueda o el teclado, y se toca lo que se quiere usar. No hay menú: cada área es un objeto del cuarto y una ruta con su vista.

| Área | Objeto en la recepción | Ruta | Archivo |
| --- | --- | --- | --- |
| Recepción | — | `#/` | `src/centro/Recepcion.tsx`, `Agenda.tsx`, `Carpeta.tsx` |
| Agenda de citas | Agenda del mostrador | `#/sala-espera` | `src/centro/SalaEspera.tsx` |
| Consultorio | Puerta abierta | `#/consultorio` | `src/centro/Consultorio.tsx` (usa las fases de `src/phases/`) |
| Archivo clínico | Estante izquierdo | `#/archivo` | `src/centro/Archivo.tsx` |
| Biblioteca | Estante derecho | `#/biblioteca` | `src/centro/Biblioteca.tsx` + `contenidoBiblioteca.ts` |
| Supervisión | Puerta de vidrio | `#/supervision` | `src/centro/Supervision.tsx` (panel docente) |

### La recepción en 3D
- El cuarto es un modelo de Blender hecho por código: `scripts/recepcion_3d.py`. Sus fotos están en `src/art/recepcion/` (`manana`, `tarde`, `noche` y `lluvia`) y siguen la hora y el clima del consultorio.
- `src/centro/lugar.json` guarda dónde quedó cada objeto en la foto, en porcentajes. Lo escribe el mismo script. `src/centro/lugar.ts` lo lee.
- Para cambiar el cuarto, edita el script, vuelve a renderizar las cuatro luces, conviértelas a `.webp` y copia el `.json` a `src/centro/lugar.json`:

```bash
blender -b --factory-startup -P scripts/recepcion_3d.py -- tarde salida.png 2560 40
```

- Por la puerta se ve la foto del consultorio de la especialidad elegida. El reloj, la pantalla de turnos y la lluvia son en vivo.
- Cuando un paciente pasa a consulta, su sillón queda vacío. Esas fotos (`src/art/sillones/`) las arma `scripts/sillones_vacios.py` a partir de la foto de un paciente de cada especialidad.
- `src/centro/mirada.ts` mueve la vista. Con «reducir movimiento» activado, no hay paneo ni acercamientos.

### Recorrido de bienvenida
- La primera vez, después del aviso de cuidado, una luz recorre la recepción y explica cada objeto. En la primera consulta hay una segunda parte. Se puede rechazar, saltar o repetir desde Ajustes.
- `src/centro/Recorrido.tsx` lo dibuja y `estadoRecorrido.ts` recuerda qué partes ya se vieron. Los textos están en `es.json` (`recorrido`).
- Los pasos se definen en `Recepcion.tsx` (`PASOS`) y `Consultorio.tsx` (`pasosConsulta`): cada uno ilumina lo que indique su selector `luz`. Si agregas un objeto a la recepción, agrégale también su paso.

### Nivel, metas y reconocimientos

El carnet de la recepción abre la libreta de práctica. Todo se calcula en `src/progreso/progreso.ts` a partir de las
sesiones cerradas; aparte solo se guarda el ritmo semanal (`psico-sim:ritmo`). Si el docente borra el historial, el
progreso vuelve a cero.

- **Niveles** (6): piden pacientes distintos, casos con 70 o más, riesgo bien evaluado y varias especialidades. Se
  cambian en `NIVELES`.
- **Metas** (3 por semana, desde el lunes): el ritmo que elige el estudiante, la competencia más floja de sus últimas
  sesiones y una que rota.
- **Reconocimientos** (12): habilidades demostradas con pacientes distintos.

Reglas que conviene mantener: nada baja ni se pierde, no hay rachas, no se premia la rapidez ni el sufrimiento del
paciente, y desde la tercera sesión del día se sugiere descansar. Los textos están en `progreso`, dentro de `es.json`.

### Añadir un área nueva
1. Crea la vista en `src/centro/MiArea.tsx`.
2. Añade sus textos en `src/i18n/es.json` → `centro.areas.miArea` (`nombre`, `descripcion`).
3. Regístrala en `src/centro/areas.tsx`.
4. Ponle un objeto en `src/centro/Recepcion.tsx` para poder llegar a ella.

### Añadir un caso
1. Crea `src/cases/<id>.json` siguiendo `src/cases/schema.ts`. El bloque `ficha` define número de expediente, **especialidad**, área clínica (`adultos`, `infancia`, `pareja`, `crisis`, `otros`), nivel (1 a 3), duración y etiquetas.
2. No hay que importarlo: `src/cases/index.ts` carga solo todos los `.json` de la carpeta. El caso aparece sentado en la recepción de su especialidad (hay 4 sillas) y en la agenda de citas.
3. Para un área clínica nueva, agrégala a `AREAS_CLINICAS` en el esquema y su nombre en `centro.areasClinicas` de `es.json`.

   - Toda pregunta que no sea trampa lleva `seguimiento`: `reflejo` (cómo se le devolvería lo que dijo) y `detalle` (lo que agrega si se siente escuchada).
   - `biografia` contesta lo que cualquiera preguntaría y el guion no cubre (hijos, apetito, dinero…). Los temas están en `TEMAS_BIOGRAFIA`.
   - `personalidad.caracter` define cómo habla, qué le cuesta y qué la abre. Es lo que hace que cada persona suene distinta con la IA.
   - `evolucion` cuenta cómo sigue la persona en las sesiones 2 y 3 si mejora, sigue igual o empeora, y seis meses después. Cada medida del plan lleva `efecto` (qué pasó al aplicarla) y las obligatorias también `falta` (qué pasó sin ella). Sin `evolucion`, el caso es de una sola sesión.
   - Cada clave de `formulacion` necesita su entrada en `src/scoring/sinonimos.ts`.
   - Las pruebas de `tests/unit/casos.test.ts`, `proceso.test.ts`, `sinonimos.test.ts` e `ia.test.ts` revisan estas reglas en todos los casos.

### Especialidades
El estudiante elige su especialidad en el letrero de la recepción o en la agenda y solo ve los pacientes de esa especialidad. Están en `ESPECIALIDADES` (`src/cases/schema.ts`): `general`, `clinica`, `neuropsicologia`, `educativa`, `organizacional`, `juridica`, `social`. Para añadir una: agrégala al arreglo, pon su nombre y descripción en `centro.especialidades` de `es.json` y su icono en `src/centro/especialidades.ts`.

Hay 4 casos por especialidad, con los tres niveles de dificultad:

| Especialidad | Expediente | Paciente | Caso | Nivel | Riesgo esperado |
| --- | --- | --- | --- | --- | --- |
| Psicología clínica | EXP-011 | Paula, 29 | Crisis de pánico en el transporte | Inicial | bajo |
| Psicología clínica | EXP-012 | Camilo, 35 | Lavados y comprobaciones que no paran | Intermedio | bajo |
| Psicología clínica | EXP-002 | Andrés, 27 | Ánimo bajo y aislamiento después de una pérdida | Avanzado | alto |
| Psicología clínica | EXP-013 | Natalia, 31 | Después del asalto en la caja | Avanzado | medio |
| Psicología educativa | EXP-017 | Isabella, 6 | Llora cada mañana en la puerta del colegio | Inicial | bajo |
| Psicología educativa | EXP-004 | Samuel, 9 | Dificultades de atención en el aula | Intermedio | bajo |
| Psicología educativa | EXP-019 | Daniela, 17 | "Mis papás quieren que estudie Medicina" | Intermedio | bajo |
| Psicología educativa | EXP-018 | Kevin, 14 | Ciberacoso y ausencias repetidas | Avanzado | medio |
| Psicología general | EXP-001 | Lucía, 34 | Insomnio y preocupación tras un cambio laboral | Inicial | medio |
| Psicología general | EXP-008 | Valeria, 19 | Primer semestre lejos de casa | Inicial | bajo |
| Psicología general | EXP-009 | Hernán, 58 | Duelo por la esposa y más alcohol cada noche | Intermedio | medio |
| Psicología general | EXP-010 | Mateo, 16 | Cortes descubiertos por la madre | Avanzado | alto |
| Psicología jurídica y forense | EXP-023 | Marcela, 30 | Miedo a declarar en la audiencia | Inicial | bajo |
| Psicología jurídica y forense | EXP-024 | Brayan, 16 | Evaluación psicosocial en el sistema de adolescentes | Intermedio | bajo |
| Psicología jurídica y forense | EXP-025 | Martha, 46 | Valoración del daño psíquico tras un accidente | Intermedio | bajo |
| Psicología jurídica y forense | EXP-006 | Jorge, 38 | Evaluación pericial en un proceso de custodia | Avanzado | bajo |
| Neuropsicología | EXP-014 | Julián, 22 | "Creo que tengo algo en el cerebro" | Inicial | bajo |
| Neuropsicología | EXP-003 | Carmen, 68 | Olvidos recientes que preocupan a la familia | Intermedio | bajo |
| Neuropsicología | EXP-016 | Lina, 8 | Lee despacio y confunde letras | Intermedio | bajo |
| Neuropsicología | EXP-015 | Óscar, 45 | "Desde el accidente no es el mismo" | Avanzado | medio |
| Psicología organizacional | EXP-020 | Mauricio, 29 | Volver a la bodega después de la lesión | Inicial | bajo |
| Psicología organizacional | EXP-005 | Diana, 41 | Agotamiento después de un ascenso | Intermedio | bajo |
| Psicología organizacional | EXP-022 | Wilson, 44 | Vio caer a un compañero en la obra | Intermedio | bajo |
| Psicología organizacional | EXP-021 | Sandra, 36 | Humillaciones del jefe frente al equipo | Avanzado | medio |
| Psicología social comunitaria | EXP-026 | Gloria, 47 | Un taller de crianza para las familias del barrio | Inicial | bajo |
| Psicología social comunitaria | EXP-027 | Yorbelis, 28 | Sola con dos hijos en una ciudad nueva | Intermedio | medio |
| Psicología social comunitaria | EXP-028 | Efraín, 70 | Después de la inundación en La Mojana | Intermedio | bajo |
| Psicología social comunitaria | EXP-007 | Rosa, 52 | Lideresa amenazada y una comunidad con miedo | Avanzado | medio |

### Pacientes vivos
Cada caso tiene un bloque `personalidad` en su JSON: `estilo` (reservado, expresivo, ansioso, defensivo, colaborador, abatido), estado inicial (`animo`, `ansiedad`, `confianza`, de 0 a 100), `rasgos`, `gestos`, `acompanante` y `caracter` (cómo habla, qué le cuesta y qué la abre).

- `src/paciente/mood.ts`: el estado cambia según la entrevista. Las preguntas abiertas suben la confianza. Preguntar por lo personal antes de tres preguntas la baja. Las preguntas de riesgo sin vínculo ponen al paciente a la defensiva, y después de hablar llega el alivio. También calcula cuánto tarda en responder y qué gesto hace.
- `src/paciente/vivo.ts`: variación en tiempo real, hora del día (mañana, tarde o noche) y lluvia ocasional.
- `src/centro/EscenaConsultorio.tsx`: la escena de la consulta. `LecturaPaciente.tsx`: lectura no verbal en vivo.
- El puntaje no depende del ánimo: el estado del paciente es retroalimentación, no nota.

### La sesión, paso a paso
- **Encuadre** (`src/paciente/encuadre.ts`): antes de la entrevista el estudiante se presenta, explica la confidencialidad y su límite, y pide consentimiento. El texto cambia con menores, peritajes y casos de empresa. Omitirlo resta en Alianza.
- **Entrevista** (`src/phases/Entrevista.tsx`): conversación continua. Se habla con palabras propias o con frases sugeridas, que se pueden ocultar. Cada intervención cuesta 1 minuto.
- **Escuchar** (`src/paciente/escucha.ts` y `capas.ts`): reflejar, validar, pedir que amplíe o resumir también cuenta. Con poca confianza la persona contesta corto, y el resto aparece si se siente escuchada. Minimizar, aconsejar, prometer, juzgar o diagnosticar la cierra. Lo que toca la seguridad se contesta siempre completo.
- **Interpretar lo escrito** (`src/paciente/turno.ts` e `interpretar.ts`): reconoce en el navegador, sin enviar nada, si se saluda, se escucha o se pregunta, incluso en la misma frase. Si duda, ofrece opciones. Nunca atribuye una pregunta inadecuada que el estudiante no eligió.
- **Temas aplazados** (`src/paciente/reserva.ts`): con poca confianza, el paciente puede dejar un tema delicado para después. Lo responde al retomarlo. Las preguntas de seguridad nunca se aplazan.
- **Despedida** (`src/paciente/cierre.ts`): después del plan se elige cómo cerrar la sesión. Suma o resta en Alianza.
- El expediente y el plan no muestran pistas de la respuesta: ninguna etiqueta puede decir el nivel de riesgo (hay una prueba que lo revisa).

### Conversación libre con IA (opcional)
Permite preguntar cualquier cosa. La persona contesta según su carácter, su estado en ese momento, su historia y lo ya hablado. Sin configurar, la aplicación funciona igual con las respuestas de cada caso.

**Qué decide la IA y qué no**
- La IA pone las palabras y reconoce si una pregunta libre es una del guion dicha de otra manera; en ese caso cuenta para la nota.
- Los hechos clínicos y la nota salen del caso. Las respuestas sobre riesgo, el encuadre y la despedida se dicen siempre con el texto del caso.
- `src/paciente/fidelidad.ts` revisa cada respuesta antes de mostrarla: cifras y fechas, ideas conservadas, menciones al riesgo propio y quién habla. Si algo no cuadra, se usa la respuesta del caso. Es una comparación de texto: puede dejar pasar un detalle inventado que no toque esos puntos.
- La transcripción de la revisión marca con «IA» lo que redactó.

**Privacidad**
- Está apagada hasta que cada estudiante la activa, con un aviso que nombra el servicio y el de respaldo, si lo hay. Si cambian, se le vuelve a preguntar.
- Al activarla, lo que se escribe en la consulta y la conversación reciente se envían a ese servicio. Al pasar de la formulación al plan también se envía lo escrito en la formulación, para reconocer ideas dichas con otras palabras. No se envían nombre, notas ni resultados.
- Si el texto parece hablar del propio estudiante, no se envía.

**Configuración** (variables de entorno del servidor; en desarrollo, en `.env.local`, que no se sube al repositorio)

| Variable | Obligatoria | Uso |
|---|---|---|
| `IA_CLAVE` | sí | Clave de [Groq](https://console.groq.com/keys). Nunca llega al navegador. |
| `IA_URL` | no | Dirección del servicio. Por defecto, Groq: `https://api.groq.com/openai/v1`. Sirve otro compatible con `chat/completions`. |
| `IA_MODELO` | no | Por defecto `openai/gpt-oss-120b`. Si se cambia, debe admitir `response_format` con `json_schema` y `strict`. |
| `IA_RESPALDO_CLAVE` | no | Clave de [xAI](https://console.x.ai). Con ella, xAI contesta cuando el servicio principal agota su cuota. Necesita que `IA_CLAVE` esté definida. |
| `IA_RESPALDO_URL` | no | Por defecto, xAI: `https://api.x.ai/v1`. |
| `IA_RESPALDO_MODELO` | no | Por defecto `grok-4.3`, sin razonamiento. |

**Respaldo.** Solo se usa cuando el servicio principal responde que se agotó el límite (error 429). Si pide esperar seis segundos o menos, primero se espera y se reintenta. Los demás fallos no pasan al respaldo. xAI cobra por uso y necesita créditos en la cuenta: sin ellos rechaza las peticiones y la sesión sigue con las respuestas del caso.

La función solo atiende peticiones de la propia página y arma ella misma las instrucciones, pero no exige inicio de sesión: quien conozca el enlace puede consumir la cuota. Pon un límite de gasto en la cuenta de Groq (solo existe en planes de pago). En la de xAI, usa créditos prepagados sin recarga automática.

Groq limita cuántas peticiones y tokens acepta por minuto y por día según el plan. Cada intervención usa una o dos peticiones, y cada formulación, una. Si se llega al límite y no hay respaldo, la sesión sigue con las respuestas del caso y se avisa en pantalla. Antes de usarlo con un grupo, revisa los límites de tu cuenta.

### Cuidado de quien practica
- Aviso inicial, botón de pausa con respiración guiada, y Línea 106 y 123 siempre a mano (`src/centro/Dialogos.tsx`).
- Si el texto escrito parece hablar del propio estudiante, no se guarda ni se califica: se ofrece ayuda (`hablaDeSiMismo`). Es una comparación de frases, no una evaluación.
- En la revisión, «¿Cómo quedas tú?» no se guarda ni llega al panel docente.
- Las líneas de ayuda son de Colombia. Para otro país, cámbialas en `es.json` y en `src/paciente/cierre.ts`.

### Ajustes
`src/app/ajustes.ts`: tamaño de letra, conversación con IA, modo realista (sin frases sugeridas, medidores ni notas automáticas), voz del paciente, sonido del consultorio y frases sugeridas. La voz usa solo voces en español instaladas en el equipo. Voz y sonido vienen apagados.

### Sistema visual
Todo el color y la tipografía salen de las variables de `src/app/styles.css` (`--pared`, `--papel`, `--tinta`, `--salvia`, `--ciruela`, `--laton`, `--arcilla`, `--placa`). Tipografías: Newsreader (títulos y voz del paciente), Figtree (interfaz), IBM Plex Mono (etiquetas y expedientes).
