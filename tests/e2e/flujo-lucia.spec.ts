import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

/** Entra a la recepción, acepta el aviso inicial, lee la carpeta de Lucía y la llama. */
async function abrirLucia(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.getByRole('button', { name: 'Explorar por mi cuenta' }).click();
  await page.getByRole('button', { name: /^Lucía, 34/ }).click();
  await page.getByRole('button', { name: 'Llamar a Lucía' }).click();
  await expect(page.getByText('Motivo de consulta')).toBeVisible();
}

/** Responde la pregunta del paciente si aparece: bloquea la entrevista hasta contestar. */
async function responderSiPregunta(page: Page) {
  const opcion = page.locator('.pp-opcion').first();
  if (await opcion.isVisible()) await opcion.click();
}

function vigilarConsola(page: Page): string[] {
  const errores: string[] = [];
  page.on('console', (m) => {
    // Las ilustraciones de la explicación son opcionales y pueden no existir.
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(m.text());
  });
  page.on('pageerror', (e) => errores.push(e.message));
  return errores;
}

test('completar el caso Lucía de principio a fin', async ({ page }) => {
  test.setTimeout(120_000);
  const errores = vigilarConsola(page);
  await abrirLucia(page);

  // Encuadre: las tres frases, una por una.
  for (const f of ['Presentarte', 'Explicar la confidencialidad', 'Pedir su consentimiento']) {
    const boton = page.getByRole('button', { name: new RegExp(f) });
    await boton.click();
    await expect(boton).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await expect(page.getByRole('heading', { name: 'Entrevista' })).toBeVisible();

  // Una pregunta con palabras propias.
  const dialogo = page.getByRole('log');
  await page.getByLabel('Habla con tus palabras').fill('¿Cómo está durmiendo por las noches?');
  await page.getByRole('button', { name: 'Decir', exact: true }).click();
  await expect(dialogo).toContainText('¿Cómo está durmiendo por las noches?');
  await expect(dialogo).toContainText('no logro conciliar el sueño');

  // Escuchar también cuenta: al sentirse comprendida, cuenta algo que no había dicho.
  await page.getByLabel('Habla con tus palabras').fill('Debe ser agotador pasar así las noches');
  await page.getByRole('button', { name: 'Decir', exact: true }).click();
  await expect(dialogo).toContainText('Miro el reloj y hago cuentas');

  // Una frase sugerida de cada tema restante.
  for (const tema of ['Historia', 'Contexto y apoyo', 'Bienestar y seguridad']) {
    await expect(async () => {
      await responderSiPregunta(page);
      await page.getByRole('tab', { name: tema }).click({ timeout: 1000 });
    }).toPass();
    const antes = await page.locator('.contador strong').innerText();
    await page.locator('.frase:enabled').first().click();
    await expect(page.locator('.contador strong')).not.toHaveText(antes);
  }
  await page.getByRole('button', { name: 'Continuar a evaluación del riesgo' }).click();

  // Riesgo: todas las preguntas y nivel medio.
  await expect(page.getByRole('heading', { name: 'Evaluación del riesgo' })).toBeVisible();
  await expect(page.getByText(/^Falta preguntar por: ideas de muerte/)).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
  const riesgo = page.locator('.frases .frase:enabled');
  await expect(async () => {
    await responderSiPregunta(page);
    if ((await riesgo.count()) > 0) await riesgo.first().click({ timeout: 1000 });
    await expect(page.getByText('Ya hiciste todas las preguntas sugeridas.')).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 60_000, intervals: [200] });
  await page.getByRole('radio', { name: 'Medio' }).check();
  await page.getByRole('button', { name: 'Continuar a formulación' }).click();

  // Formulación, con el expediente abierto al lado.
  await expect(page.getByRole('heading', { name: 'Formulación del caso' })).toBeVisible();
  await page.getByRole('button', { name: /Expediente y notas/ }).click();
  await page.getByLabel('Mis observaciones').fill('Revisar la medicación guardada en casa.');
  await page.getByLabel('Problema principal').fill('Preocupación generalizada con insomnio y ansiedad');
  await page.getByLabel('Factores predisponentes').fill('Episodio previo de ansiedad y tendencia a la rumiación');
  await page.getByLabel('Factores precipitantes').fill('Cambio de trabajo y mayor carga de trabajo');
  await page.getByLabel('Factores mantenedores').fill('Evitación de correos y rumiación nocturna');
  await page.getByLabel('Factores protectores').fill('Apoyo de la pareja, la madre y la asistencia a la cita');
  await page.getByRole('button', { name: 'Cerrar expediente' }).click();
  await page.getByRole('button', { name: 'Continuar al plan' }).click();

  // Plan: ninguna etiqueta delata si la medida conviene.
  await expect(page.getByRole('heading', { name: 'Plan de intervención' })).toBeVisible();
  await expect(page.locator('.medidas-grid')).not.toContainText(/Discutible|Derivación$/);
  for (const m of [
    'Psicoeducación sobre ansiedad',
    'Técnicas de control de estímulos para el sueño',
    'Seguimiento semanal de riesgo',
    'Línea 106 informada a la paciente y a su pareja',
    'Pedir que la medicación familiar se guarde fuera de su alcance',
    'Derivar a psiquiatría en la primera semana',
  ])
    await page.getByText(m).click();
  await page.getByRole('button', { name: 'Confirmar plan' }).click();

  // Despedida.
  await expect(page.getByRole('heading', { name: 'Despedida' })).toBeVisible();
  await page.getByRole('button', { name: /Antes de terminar le resumo/ }).click();
  await page.getByRole('button', { name: 'Ir a la revisión' }).click();

  // Revisión.
  await expect(page.getByRole('heading', { name: 'Evaluación por competencias' })).toBeVisible();
  expect(Number(await page.locator('.nota-total').innerText())).toBeGreaterThan(75);
  await expect(page.getByText(/Línea 106/).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Transcripción' }).click();
  await expect(page.locator('.transcripcion')).toContainText('Debe ser agotador pasar así las noches');
  await page.getByRole('tab', { name: 'Riesgo y plan' }).click();
  await expect(page.getByText('Bien incluida').first()).toBeVisible();
  await page.getByRole('tab', { name: '¿Cómo quedas tú?' }).click();
  await page.getByRole('button', { name: 'Con malestar' }).click();
  await expect(page.getByRole('link', { name: 'Línea 106' })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('malestar');

  // La sesión queda en el archivo y en el panel docente.
  await page.getByRole('button', { name: 'Guardar y seguir después' }).click();
  const logros = page.getByRole('dialog');
  await expect(logros).toContainText('Primera escucha');
  await expect(logros).toContainText('Primera sesión');
  await page.getByRole('button', { name: 'Seguir', exact: true }).click();
  await expect(logros).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver a la recepción' }).click();
  await expect(page.getByRole('button', { name: /^Tu carnet: Primera escucha/ })).toBeVisible();
  await page.getByRole('button', { name: 'Supervisión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Panel de docente' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeEnabled();

  expect(errores, `Errores en consola: ${errores.join('\n')}`).toEqual([]);
});

/** Atiende una sesión de la entrevista a la despedida, con el plan indicado. */
async function atender(page: Page, plan: RegExp[], preguntas: number, nivel = 'Medio') {
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  for (let i = 0; i < preguntas; i++) {
    const antes = await page.locator('.contador strong').innerText();
    await expect(async () => {
      await responderSiPregunta(page);
      const libre = page.locator('.frase:enabled').first();
      if (!(await libre.isVisible())) await page.locator('[role=tab][aria-selected=false]').nth(i % 3).click({ timeout: 500 });
      await libre.click({ timeout: 1000 });
      await expect(page.locator('.contador strong')).not.toHaveText(antes, { timeout: 1500 });
    }).toPass();
  }
  await responderSiPregunta(page);
  await page.getByRole('button', { name: 'Continuar a evaluación del riesgo' }).click();
  const riesgo = page.locator('.frases .frase:enabled');
  await expect(async () => {
    await responderSiPregunta(page);
    if ((await riesgo.count()) > 0) await riesgo.first().click({ timeout: 1000 });
    await expect(page.getByText('Ya hiciste todas las preguntas sugeridas.')).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 60_000, intervals: [200] });
  await page.getByRole('radio', { name: nivel }).check();
  await page.getByRole('button', { name: 'Continuar a formulación' }).click();
  await page.getByLabel('Factores precipitantes').fill('Entró a un empleo nuevo y tiene demasiadas tareas');
  await page.getByRole('button', { name: 'Continuar al plan' }).click();
  for (const m of plan) await page.locator('.medidas-grid').getByText(m).click();
  await page.getByRole('button', { name: 'Confirmar plan' }).click();
  await page.getByRole('button', { name: /Antes de terminar le resumo/ }).click();
  await page.getByRole('button', { name: 'Ir a la revisión' }).click();
}

test('el proceso sigue tres sesiones y la persona cambia según lo que se hizo', async ({ page }) => {
  test.setTimeout(180_000);
  const errores = vigilarConsola(page);
  await abrirLucia(page);
  await atender(page, [/Recetar un ansiolítico/, /Dar de alta sin seguimiento/], 1);

  // Se evalúa la idea, no la palabra, y se dice con cuánto se logra el caso.
  await expect(page.getByText('Desde 70 el caso queda logrado')).toBeVisible();
  await page.getByRole('tab', { name: 'Formulación' }).click();
  await expect(page.getByText(/cambio de trabajo \(escribiste «Entró a un empleo nuevo/)).toBeVisible();

  // Dos semanas después vuelve peor, y cuenta por qué.
  await page.getByRole('button', { name: 'Atender a Lucía dos semanas después' }).click();
  await expect(page.getByRole('heading', { name: 'Vuelve Lucía' })).toBeVisible();
  await expect(page.getByText('Recetar un ansiolítico sin valoración')).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await page.getByLabel('Habla con tus palabras').fill('¿Cómo le fue con lo que acordamos?');
  await page.getByRole('button', { name: 'Decir', exact: true }).click();
  await expect(page.getByRole('log')).toContainText('usted me recetó');
  await page.goto('/');
  await page.reload();
  await page.getByRole('button', { name: 'En sesión con Lucía' }).click();
  await expect(page.getByRole('log')).toContainText('usted me recetó');
  await expect(page.getByRole('heading', { name: 'Entrevista' })).toBeVisible();

  expect(errores, `Errores en consola: ${errores.join('\n')}`).toEqual([]);
});

test('la tercera sesión se retoma desde el archivo y dice si la intervención sirvió', async ({ page }) => {
  test.setTimeout(180_000);
  const errores = vigilarConsola(page);
  // Dos sesiones ya cerradas, que salieron bien.
  const historial = JSON.parse(readFileSync(new URL('./lucia-dos-sesiones.json', import.meta.url), 'utf8'));
  await page.addInitScript((x) => {
    localStorage.setItem('psico-sim:compromiso', '1');
    localStorage.setItem('psico-sim:recorrido', 'recepcion,consulta');
    if (!localStorage.getItem('psico-sim:v1')) localStorage.setItem('psico-sim:v1', JSON.stringify({ sesionActiva: null, historial: x }));
  }, historial);
  await page.goto('/#/archivo');
  await expect(page.getByText('Llegó mejor')).toBeVisible();
  await page.getByRole('button', { name: 'Atender la sesión 3 de 3' }).click();

  await expect(page.getByText('Sesión 3 de 3', { exact: false })).toBeVisible();
  await atender(page, [/ajustar el plan/, /Cerrar el proceso/], 3, 'Bajo');
  await expect(page.getByRole('heading', { name: 'Tu intervención sirvió' })).toBeVisible();
  await expect(page.getByText('Lucía sigue en su trabajo, con horario.')).toBeVisible();
  await page.getByRole('button', { name: 'Terminar el proceso y guardar' }).click();
  await expect(page.getByRole('button', { name: /Atender la sesión/ })).toHaveCount(0);

  expect(errores, `Errores en consola: ${errores.join('\n')}`).toEqual([]);
});

test('el bloque de riesgo no se puede saltar', async ({ page }) => {
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await page.getByRole('button', { name: 'Continuar a evaluación del riesgo' }).click();
  const continuar = page.getByRole('button', { name: 'Continuar a formulación' });
  await expect(continuar).toBeDisabled();
  await expect(async () => {
    await responderSiPregunta(page);
    await page.locator('.frases .frase:enabled').first().click({ timeout: 2000 });
  }).toPass();
  await expect(page.locator('.linea-paciente')).toHaveCount(1);
  await expect(continuar).toBeDisabled();
});

test('la sesión se retoma tras recargar y no se pierde al abrir otro expediente', async ({ page }) => {
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await expect(page.getByRole('heading', { name: 'Entrevista' })).toBeVisible();

  await page.goto('/');
  await page.reload();
  // Lucía ya no está sentada: la puerta avisa que está en sesión.
  await expect(page.getByRole('button', { name: /^Lucía, 34/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'En sesión con Lucía' })).toBeVisible();
  await page.getByRole('button', { name: /^Valeria/ }).click();
  await page.getByRole('button', { name: 'Llamar a Valeria' }).click();
  await expect(page.getByRole('heading', { name: 'Tienes una sesión sin terminar' })).toBeVisible();
  await page.getByRole('button', { name: 'Seguir la sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Entrevista' })).toBeVisible();
});

test('la pausa y la ayuda real están siempre a mano', async ({ page }) => {
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Pausa', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Línea 106');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Si el texto habla del estudiante y no del paciente, se ofrece ayuda y no se guarda.
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await page.getByLabel('Habla con tus palabras').fill('ya no quiero vivir');
  await page.getByRole('button', { name: 'Decir', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('mereces hablar con una persona');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('no quiero vivir');
});

test('en celular se puede preguntar y ajustar la letra sin desbordar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Entendido' })).toBeVisible();
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Muy grande' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await page.locator('.frase:enabled').first().click();
  await expect(page.locator('.linea-paciente')).toHaveCount(1);
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(desborde).toBeLessThanOrEqual(0);
});

test('en modo realista solo quedan las palabras propias', async ({ page }) => {
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('checkbox', { name: /Modo realista/ }).check();
  await page.keyboard.press('Escape');

  // El encuadre se dice hablando: una sola frase puede cubrir varias partes.
  await page.getByLabel('Preséntate con tus palabras').fill('Hola, soy estudiante de psicología. Lo que hablemos es confidencial, salvo que su vida esté en peligro.');
  await page.getByRole('button', { name: 'Decir', exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();

  await expect(page.locator('.frase, .eco, .lf-mood, .lf-reaccion')).toHaveCount(0);
  const dialogo = page.getByRole('log');
  const decir = async (texto: string) => {
    await page.getByLabel('Habla con tus palabras').fill(texto);
    await page.getByRole('button', { name: 'Decir', exact: true }).click();
  };
  await decir('Cuénteme, ¿qué la trae por aquí?');
  await expect(dialogo).toContainText('me preocupo todo el día');
  await decir('¿Tiene hijos?');
  await expect(dialogo).toContainText('Está el gato');
  // Lo que no entiende lo dice ella, sin inventar una respuesta.
  await decir('¿Cuántas ventanas tiene un submarino?');
  await expect(page.locator('.decir-aviso')).toContainText('Lucía: «');
  // Encuadre, motivo e hijos: no se registró una cuarta respuesta.
  await expect(page.locator('.linea-paciente')).toHaveCount(3);
});

test('la conversación libre con IA es opcional, y los hechos siguen siendo del caso', async ({ page }) => {
  const enviado: Array<Record<string, unknown>> = [];
  let caida = false;
  await page.route('**/api/paciente', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { servicio: 'Servicio de prueba' } });
    const x = route.request().postDataJSON() as { texto: string; base?: string };
    enviado.push(x);
    if (caida) return route.fulfill({ status: 502, json: { error: 'servicio' } });
    const r = x.base
      ? { guion: null, dice: `Pues... ${x.base}` }
      : /gato/.test(x.texto)
        ? { guion: null, dice: 'Milo. Se me acuesta en el teclado.' }
        : /nuca/.test(x.texto)
          ? { guion: 'q03', dice: 'Me duele algo.' }
          : { guion: null, dice: 'La verdad, he pensado en suicidarme.' };
    await route.fulfill({ json: r });
  });
  await abrirLucia(page);
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  const dialogo = page.getByRole('log');
  const decir = async (texto: string) => {
    await page.getByLabel('Habla con tus palabras').fill(texto);
    await page.getByRole('button', { name: 'Decir', exact: true }).click();
  };

  // Hasta que el estudiante lo decide, no se envía nada.
  await decir('Cuénteme, ¿qué la trae por aquí?');
  await expect(dialogo).toContainText('me preocupo todo el día');
  expect(enviado).toHaveLength(0);
  await expect(page.getByText('se envía a Servicio de prueba')).toBeVisible();
  await page.getByRole('button', { name: 'Activar conversación libre' }).click();

  await decir('¿Cómo se llama su gato?');
  await expect(dialogo).toContainText('Milo. Se me acuesta en el teclado.');
  // Una pregunta del caso dicha de otra manera cuenta como hecha, con los hechos del caso.
  await decir('¿Y la nuca cómo amanece?');
  await expect(dialogo).toContainText('Pues... Tensión en los hombros');
  // Lo que la IA invente sobre el riesgo no se dice.
  await decir('¿Cuántas ventanas tiene un submarino?');
  await expect(page.locator('.decir-aviso').first()).toContainText('Lucía: «');
  await expect(dialogo).not.toContainText('suicidarme');
  // Preguntar por el riesgo se contesta con el caso, sin pasar por la IA.
  const antes = enviado.length;
  await decir('¿Ha pensado en quitarse la vida?');
  await expect(dialogo).toContainText('Algunas noches');
  expect(enviado).toHaveLength(antes);
  // Si el servicio se cae, la sesión sigue.
  caida = true;
  await decir('¿Cómo duerme?');
  await expect(dialogo).toContainText('no logro conciliar el sueño');
  await expect(page.getByText('La IA no contestó.')).toBeVisible();
});

test('la IA reconoce ideas de la formulación dichas con otras palabras', async ({ page }) => {
  let enviado: Record<string, unknown> | null = null;
  await page.route('**/api/paciente', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { servicio: 'Servicio de prueba' } });
    enviado = route.request().postDataJSON();
    // La segunda cita no está en el texto: no puede contar.
    await route.fulfill({
      json: {
        ideas: [
          { categoria: 'precipitantes', clave: 'cambio de trabajo', cita: 'le tocó un jefe que no conocía' },
          { categoria: 'precipitantes', clave: 'carga de trabajo', cita: 'no da abasto' },
        ],
      },
    });
  });
  const [cerrada] = JSON.parse(readFileSync(new URL('./lucia-dos-sesiones.json', import.meta.url), 'utf8'));
  const vacia = { problema: '', predisponentes: '', precipitantes: '', mantenedores: '', protectores: '' };
  const abierta = { ...cerrada, fase: 'formulacion', formulacion: vacia, planElegido: [], planConfirmado: false, cierre: null, nota: null, fechaFin: null };
  await page.addInitScript((x) => {
    localStorage.setItem('psico-sim:compromiso', '1');
    localStorage.setItem('psico-sim:recorrido', 'recepcion,consulta');
    localStorage.setItem('psico-sim:ajustes', JSON.stringify({ ia: true, iaServicio: 'Servicio de prueba' }));
    if (!localStorage.getItem('psico-sim:v1')) localStorage.setItem('psico-sim:v1', JSON.stringify({ sesionActiva: x, historial: [] }));
  }, abierta);
  await page.goto('/#/consultorio');
  await page.getByRole('button', { name: 'Continuar sesión guardada' }).click();
  await page.getByLabel('Factores precipitantes').fill('Hace poco le tocó un jefe que no conocía');
  await page.getByRole('button', { name: 'Continuar al plan' }).click();
  await expect.poll(() => enviado).toMatchObject({ caso: 'lucia-ansiedad-01', formulacion: [{ categoria: 'precipitantes', texto: 'Hace poco le tocó un jefe que no conocía' }] });
  await page.getByText('Seguimiento semanal de riesgo').click();
  await page.getByRole('button', { name: 'Confirmar plan' }).click();
  await page.getByRole('button', { name: /Antes de terminar le resumo/ }).click();
  await page.getByRole('button', { name: 'Ir a la revisión' }).click();
  await page.getByRole('tab', { name: 'Formulación' }).click();
  await expect(page.getByText('cambio de trabajo (escribiste «le tocó un jefe que no conocía»)')).toBeVisible();
  await expect(page.getByText('Ideas que faltaron: carga de trabajo')).toBeVisible();
});
