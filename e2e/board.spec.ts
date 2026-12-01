import { expect, test, type Locator, type Page } from '@playwright/test';

const cardTitles = (page: Page, column: string) =>
  page.locator(`section[aria-label="${column}"] .card__title`);

/** Drags with real pointer events (dnd-kit needs a few intermediate moves). */
async function drag(page: Page, from: Locator, to: Locator, offsetY = 10, offsetX?: number) {
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  if (!a || !b) throw new Error('element not visible');
  const targetX = b.x + (offsetX ?? b.width / 2);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  // Cross the activation distance first, then let dnd-kit measure the droppables.
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2, { steps: 3 });
  await page.waitForTimeout(150);
  await page.mouse.move(targetX, b.y + offsetY, { steps: 30 });
  // A small wiggle over the target makes collision detection settle on slow CI machines.
  await page.mouse.move(targetX + 2, b.y + offsetY + 2, { steps: 2 });
  await page.waitForTimeout(300);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./?theme=light');
  await expect(page.getByRole('heading', { name: 'Welcome to Flowboard' })).toBeVisible();
});

test('drags a card into another column with the mouse', async ({ page }) => {
  const card = page.locator('.card__button', { hasText: 'Works offline' });
  const target = page.locator('.card__button', { hasText: 'Drag me to another column' });
  await drag(page, card, target);

  await expect(cardTitles(page, 'In progress')).toHaveText([
    'Works offline',
    'Drag me to another column',
    'Fix the login redirect',
  ]);
  await expect(cardTitles(page, 'Done')).toHaveCount(0);
});

test('moves a card with the keyboard', async ({ page }) => {
  await page.locator('.card__button', { hasText: 'Press ? to see' }).focus();
  await page.keyboard.press('Space');
  // dnd-kit measures droppables right after pick-up; give it a frame or two under load.
  await expect(page.locator('.card--placeholder')).toHaveCount(1);
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');

  await expect(cardTitles(page, 'Backlog')).toHaveCount(2);
  await expect(cardTitles(page, 'In progress').first()).toHaveText('Press ? to see keyboard shortcuts');
});

test('reorders columns and undoes it', async ({ page }) => {
  const grip = page.getByRole('button', { name: 'Move column Done' });
  // Aim at Backlog's left edge: dropping on its centre makes before/after ambiguous.
  await drag(page, grip, page.locator('section[aria-label="Backlog"]'), 40, 8);
  await expect(page.locator('.column__title')).toHaveText(['Done', 'Backlog', 'In progress', 'Review']);

  await page.keyboard.press('Control+z');
  await expect(page.locator('.column__title')).toHaveText(['Backlog', 'In progress', 'Review', 'Done']);
});

test('keeps changes after a reload', async ({ page }) => {
  const done = page.locator('section[aria-label="Done"]');
  await done.getByRole('button', { name: 'Add card' }).click();
  await done.getByRole('textbox', { name: 'Card title' }).fill('Persisted card');
  await done.getByRole('textbox', { name: 'Card title' }).press('Enter');

  await page.reload();
  await expect(cardTitles(page, 'Done')).toContainText(['Persisted card']);
});

test('has no console errors and registers a web app manifest', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.reload();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /manifest\.webmanifest$/);
  expect(errors).toEqual([]);
});
