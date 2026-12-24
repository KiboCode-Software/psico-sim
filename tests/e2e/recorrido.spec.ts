import { test, expect, type Page } from '@playwright/test';

const siguiente = (page: Page) => page.getByRole('button', { name: 'Siguiente' });
const guia = (page: Page) => page.getByRole('dialog', { name: 'Recorrido por el centro' });

test('el recorrido muestra la recepción y la primera consulta, una sola vez', async ({ page }) => {
  await page.goto('/');
  // Primero el aviso de cuidado; el recorrido espera.
  await expect(guia(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  for (const titulo of ['El mostrador', 'Ayuda de verdad', 'Tu especialidad', 'Estudiar y revisar', 'Tu carnet']) {
    await expect(guia(page)).toContainText(titulo);
    await siguiente(page).click();
  }
  // El último paso deja el cuarto libre: se sigue tocando a una persona.
  await expect(guia(page)).toContainText('Te están esperando');
  await page.getByRole('button', { name: /^Valeria/ }).click();
  await expect(guia(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Llamar a Valeria' }).click();

  for (const titulo of ['Observa a Valeria', 'Gestos que cuidan', 'Expediente y notas', 'El tiempo y la pausa']) {
    await expect(guia(page)).toContainText(titulo);
    await siguiente(page).click();
  }
  await page.getByRole('button', { name: 'Listo' }).click();
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await expect(page.getByRole('heading', { name: 'Entrevista' })).toBeVisible();

  await page.goto('/');
  await page.reload();
  await expect(page.getByRole('button', { name: 'En sesión con Valeria' })).toBeVisible();
  await expect(guia(page)).toHaveCount(0);
});

test('se maneja con el teclado y lo de atrás no recibe el foco', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.getByRole('button', { name: 'Empezar' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(guia(page)).toContainText('El mostrador');
  await page.keyboard.press('ArrowRight');
  await expect(guia(page)).toContainText('Ayuda de verdad');
  await page.keyboard.press('ArrowLeft');
  await expect(guia(page)).toContainText('El mostrador');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('.rec-cuarto, .rec-hud, .rec-carnet') === null)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(guia(page)).toHaveCount(0);
});

test('se puede rechazar y repetir desde Ajustes, también con letra grande en celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.getByRole('button', { name: 'Explorar por mi cuenta' }).click();
  await expect(guia(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Muy grande' }).click();
  await page.getByRole('button', { name: 'Repetir el recorrido' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  for (let i = 0; i < 5; i++) {
    await expect(siguiente(page)).toBeInViewport({ ratio: 1 });
    await siguiente(page).click();
  }
  await expect(page.getByRole('button', { name: 'Listo' })).toBeInViewport({ ratio: 1 });

  // Pedirlo otra vez en el último paso empieza de nuevo.
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Repetir el recorrido' }).click();
  await expect(page.getByRole('button', { name: 'Empezar' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
