# Prompts de arte para GPT

Pega primero el **estilo común** y después el prompt de cada imagen.

## Estilo común
Flat-vector illustration with soft texture, warm and calm palette: sage green #45695D, cream #FCFCFA, ink #1C2827, brass #A9822F, muted plum #6B5B8C. Modern Colombian setting, everyday clothing, respectful and non-stereotyped people. No text, letters or logos anywhere in the image.

## Retratos (512×512, busto, fondo liso #EEF3EF)
Guardar como `src/art/cases/<nombre>/avatar.webp` (512×512).

- **lucia** — Lucía, 34, Colombian woman, data analyst, dark hair tied back, tired eyes, faint worried expression, sage cardigan over a cream blouse.
- **andres** — Andrés, 27, Colombian man, graduate student, messy dark hair, unshaven, dark circles, grey hoodie, flat and withdrawn expression, looking slightly down.
- **carmen** — Carmen, 68, Colombian retired teacher, short grey hair, reading glasses on a chain, knitted beige cardigan, gentle but uncertain expression.
- **samuel** — Samuel, 9, Colombian boy, short curly hair, school uniform polo shirt, restless lively expression, looking to the side.
- **diana** — Diana, 41, Colombian call center coordinator, hair in a low bun, headset around her neck, office blouse, tired eyes and tense jaw.
- **jorge** — Jorge, 38, Colombian intercity bus driver, short hair, light work shirt, serious guarded expression, arms crossed.
- **rosa** — Rosa, 52, Afro-Colombian community leader from the Pacific coast, colorful head wrap, simple blouse, dignified tired expression.

## Escena de consulta (1600×900)
Guardar como `src/art/cases/<nombre>/escena-consulta.png`. Usa este prompt cambiando el lugar:

> Calm room with two armchairs facing each other, a small table with a notebook, warm lamp light, a plant on a shelf. The patient sits on the left; the professional's chair on the right is empty, seen from behind.

Lugar según el caso:
- lucia, andres: psychology office in the evening.
- carmen: neuropsychology office with a table, cards and a puzzle on it; an adult daughter waits by the door.
- samuel: school counseling room with children's drawings on the wall; the mother sits next to the boy.
- diana: company wellbeing room with glass walls; a call center floor visible outside.
- jorge: forensic evaluation room, plain and neutral, a folder of documents on the table.
- rosa: community hall with plastic chairs and handmade banners without readable text.

## Slides de revisión (1600×900)
Guardar como `src/art/cases/<nombre>/slide1.png` a `slide4.png` (Lucía tiene 6). Pide a GPT una ilustración simbólica, sin personas reconocibles ni texto, del título de cada slide del caso (los títulos están en el JSON del caso, en `revision.slides`).

## Retratos de los demás pacientes (mismo formato)
- **valeria** — 19, young woman from a rural town, long braided dark hair, simple sweater, shy homesick expression.
- **hernan** — 58, taxi driver, grey mustache, flat cap, worn checked shirt, sad tired eyes.
- **mateo** — 16, teenage boy, hoodie with long sleeves pulled over his hands, guarded downcast look.
- **paula** — 29, graphic designer, short wavy hair, round glasses, mustard top, anxious alert expression.
- **camilo** — 35, software engineer, neat short hair, button-up shirt, red dry knuckles, tense face.
- **natalia** — 31, supermarket cashier, hair in a ponytail, plain cardigan, hypervigilant wide eyes.
- **julian** — 22, law student, messy hair, backpack strap on his shoulder, sleepy stressed expression.
- **oscar** — 45, delivery motorcyclist, short hair with a small scar near the temple, reflective vest, frowning.
- **lina** — 8, girl with two pigtails, school uniform, holding a pencil, shy hesitant smile.
- **isabella** — 6, little girl with a school backpack, teary eyes, holding her mother's hand (only the hand visible).
- **kevin** — 14, teenage boy, school uniform, earphones around his neck, sad and withdrawn.
- **daniela** — 17, teenage girl, paint stains on her fingers, school uniform, thoughtful and uncertain.
- **mauricio** — 29, warehouse worker, work uniform, lumbar support belt, cautious expression.
- **sandra** — 36, accountant assistant, hair in a bun, office blazer, red eyes holding back tears.
- **wilson** — 44, construction foreman, hard hat in his hands, dusty work shirt, shocked distant gaze.
- **marcela** — 30, store saleswoman, simple blouse, hands clasped, nervous expression.
- **brayan** — 16, teenage boy, cap, sports t-shirt, defiant but young and vulnerable look.
- **martha** — 46, primary school teacher, short hair, cardigan, calm but weary expression.
- **gloria** — 47, community childcare mother, warm smile, apron with simple colorful pattern, strong presence.
- **yorbelis** — 28, Venezuelan woman street vendor, hair tied back, cap, thermos in hand, exhausted but determined.
- **efrain** — 70, Colombian farmer from the Caribbean region, straw hat (sombrero vueltiao style without text), weathered face, worried eyes.

Escenas sugeridas: usa el lugar del caso (albergue escolar para efrain, salón comunal para gloria, obra en construcción para wilson, sala neutra de juzgado para marcela, brayan y martha, colegio para lina, isabella, kevin y daniela, bodega para mauricio, oficina para sandra, consultorio para los demás).

## Consultorios fotográficos y pacientes de cuerpo completo (generados con ChatGPT)

Se generan por especialidad, en un chat por especialidad: primero el consultorio y luego sus 4 pacientes, para que el mueble y la luz se mantengan.

- **Consultorio** → `src/art/consultorios/<especialidad>.webp` (1536×1024, 3:2). La cámara está a 1,2 m de altura, de frente a la pared del fondo, con lente de 35 mm. En el centro queda un espacio vacío de 1,3 m para el paciente. En primer plano, abajo a la izquierda, va la mesita del psicólogo. La luz entra desde la izquierda. Sin personas ni texto.
- **Paciente** → `src/art/cases/<slug>/cuerpo.webp` (recortado, 900 px de alto, con canal alfa). Se adjunta el `avatar` como referencia de la misma persona. Es una fotografía de cuerpo completo sentada en el mueble de su especialidad, de frente, a 1,2 m, con lente de 50 mm y luz desde la izquierda. Lleva la postura de su estilo de personalidad y fondo 100 % transparente.
- **Muebles por especialidad**:
  - general: sillón verde salvia con patas de madera clara
  - clínica: sillón de cuero sintético caramelo
  - neuropsicología: silla de consultorio gris carbón con madera de haya
  - educativa: butaca azul rey
  - organizacional: silla de visitante gris con cromo
  - jurídica: sillón azul petróleo con brazos de madera
  - social: silla plástica blanca con brazos
- Los originales en PNG están en `art-originales/escenas/v/`. Para un caso nuevo, generar el `cuerpo` con la misma plantilla. Si un caso no tiene `cuerpo.webp`, la escena vuelve sola al consultorio ilustrado con el retrato.

## Expresiones del paciente (cambios de humor)

Por cada paciente hay hasta tres variantes de su foto de cuerpo completo, que la escena cambia con un fundido según su estado:
- `cuerpo-triste.webp`: cuando el ánimo baja mucho.
- `cuerpo-tenso.webp`: cuando la ansiedad es alta o la confianza muy baja.
- `cuerpo-aliviado.webp`: cuando hay confianza y la ansiedad está baja.

Se generan editando el PNG original de `art-originales/escenas/v/<slug>-cuerpo.png` con este prompt: «tres imágenes separadas: triste, tenso/a, aliviado/a; misma persona, ropa, mueble, luz y encuadre 1024x1536; fondo transparente». Se recortan con la caja del cuerpo base para que no salten de posición. Si falta una variante, se usa la neutral.

Pendientes, porque la cuota de ChatGPT se agotó: Efraín, Gloria, Hernán y Mauricio (las tres), Mateo (triste) y Yorbelis (tenso).
