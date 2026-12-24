import { test, expect, type Page } from '@playwright/test';

async function entrar(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.getByRole('button', { name: 'Explorar por mi cuenta' }).click();
}

test('desde la recepción se llega a todo y se vuelve', async ({ page }) => {
  await entrar(page);
  for (const [objeto, titulo] of [
    ['Archivo clínico', 'Archivo clínico'],
    ['Biblioteca', 'Biblioteca'],
    ['Supervisión', 'Panel de docente'],
  ]) {
    await page.getByRole('button', { name: objeto, exact: true }).click();
    await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Agenda de hoy' })).toBeVisible();
  }
});

test('la agenda abre la carpeta y cambiar de especialidad cambia a quienes esperan', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Agenda de hoy' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Hernán/ }).click();
  await expect(page.getByRole('button', { name: 'Llamar a Hernán' })).toBeVisible();
  await page.getByRole('button', { name: 'Ahora no' }).click();

  await page.getByRole('button', { name: /^Psicología general/ }).click();
  await page.getByRole('button', { name: /^Psicología educativa/ }).click();
  await expect(page.getByRole('button', { name: /^Isabella, 6/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hernán/ })).toHaveCount(0);
});

test('con la puerta libre se explica qué hacer', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Consultorio: consultorio libre' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'El consultorio está libre' })).toBeVisible();
});

test('funciona solo con teclado y sin animaciones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrar(page);
  const mateo = page.getByRole('button', { name: /^Mateo/ });
  for (let i = 0; i < 12 && !(await mateo.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(mateo).toBeFocused();
  await expect(mateo).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Llamar a Mateo' })).toBeVisible();
});
