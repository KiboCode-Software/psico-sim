import { test, expect, type Page } from '@playwright/test';

const libreta = (page: Page) => page.getByRole('dialog', { name: 'Tu libreta de práctica' });

async function entrar(page: Page, historial: unknown[] = []) {
  await page.addInitScript((h) => {
    if (localStorage.getItem('psico-sim:compromiso')) return;
    localStorage.setItem('psico-sim:compromiso', '1');
    localStorage.setItem('psico-sim:recorrido', 'recepcion,consulta');
    if (h.length) localStorage.setItem('psico-sim:v1', JSON.stringify({ sesionActiva: null, historial: h }));
  }, historial);
  await page.goto('/');
}

/** Una sesión como las guardaba la primera versión: sin encuadre, cierre ni notas propias. */
const antigua = {
  sesionId: 'vieja',
  casoId: 'lucia-ansiedad-01',
  reloj: 30,
  fase: 'revision',
  preguntasHechas: [],
  riesgoRespuestas: {},
  nivelElegido: 'medio',
  formulacion: { problema: '', predisponentes: '', precipitantes: '', mantenedores: '', protectores: '' },
  planElegido: [],
  planConfirmado: true,
  eventos: [],
  nota: { alianza: 15, riesgo: 20, formulacion: 10, plan: 15, tiempo: 12, total: 72 },
  retoRespondido: null,
  fechaInicio: '2026-01-10T10:00:00.000Z',
  fechaFin: '2026-01-10T11:00:00.000Z',
};

test('el carnet abre la libreta, que propone a quién atender', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrar(page);
  const carnet = page.getByRole('button', { name: /^Tu carnet: Ingreso/ });
  await carnet.focus();
  await page.keyboard.press('Enter');
  await expect(libreta(page)).toContainText('Metas de esta semana');
  await expect(libreta(page)).toContainText('0 de 12');

  // El ritmo lo decide el estudiante y se recuerda.
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Una más' }).click();
  await expect(page.getByRole('button', { name: 'Una más' })).toBeDisabled();
  await expect(libreta(page)).toContainText('Cerrar 5 sesiones');
  await page.keyboard.press('Escape');
  await expect(libreta(page)).toHaveCount(0);
  await expect(carnet).toBeFocused();
  await page.reload();
  await carnet.click();
  await expect(libreta(page)).toContainText('Cerrar 5 sesiones');

  await libreta(page).getByRole('button', { name: /^Conocer a/ }).click();
  await expect(page.getByRole('button', { name: /^Llamar a/ })).toBeVisible();
});

test('lee sesiones antiguas y cabe en celular con letra muy grande', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await entrar(page, [antigua, { ...antigua, sesionId: 'rara', casoId: 'ya-no-existe' }]);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Muy grande' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Tu carnet: Primera escucha/ }).click();
  await expect(libreta(page)).toContainText('1 de 3');
  expect(await libreta(page).evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await libreta(page).getByRole('button', { name: 'Cerrar la libreta' }).click();
  await page.getByRole('button', { name: /^Lucía, 34/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Tu mejor resultado con Lucía: 72 de 100');
});
