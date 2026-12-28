import { questionBank } from '../../src/data/questionBank.js';
import { resources } from '../../src/data/resources.js';
import { test, expect } from './fixtures.js';

for (const scheme of ['light', 'dark']) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });

    for (const fixture of [
      {
        route: '#/labs/questions',
        search: 'Search questions',
        list: '#qList',
        card: '.q-card',
        total: questionBank.length,
        query: 'spark',
        noun: 'question',
        filter: 'Distributed Systems & Lakehouse',
        filteredCount: questionBank.filter((q) => q.category === 'Distributed Systems & Lakehouse').length,
        empty: 'No questions match'
      },
      {
        route: '#/library',
        search: 'Search the library',
        list: '#libList',
        card: '.lib-card',
        total: resources.length,
        query: 'technical writing',
        noun: 'resource',
        filter: 'Client & communication',
        filteredCount: resources.filter((r) => r.topic === 'diplomacy').length,
        empty: 'No resources match'
      }
    ]) {
      test(`${fixture.search}: persistent result status updates on search and filter`, async ({ page }) => {
        await page.goto(fixture.route);
        const search = page.getByRole('searchbox', { name: fixture.search });
        const status = page.locator('#app').getByRole('status');
        const cards = page.locator(`${fixture.list} ${fixture.card}`);
        await expect(status).toBeVisible({ timeout: 2000 });
        await expect(status).toHaveText(`${fixture.total} ${fixture.noun}s`);
        await expect(cards).toHaveCount(fixture.total);
        const originalStatus = await status.elementHandle();

        await search.pressSequentially(fixture.query);
        await expect(status).toHaveText(`1 ${fixture.noun}`);
        await expect(cards).toHaveCount(1);
        await expect(search).toBeFocused();
        expect(await originalStatus.evaluate((el) => el.isConnected)).toBe(true);
        await expect(status).toMatchAriaSnapshot(`- status: 1 ${fixture.noun}`);

        await search.fill('zz_no_match_zz');
        await expect(status).toHaveText(fixture.empty);
        await expect(cards).toHaveCount(0);
        await expect(search).toBeFocused();
        expect(await originalStatus.evaluate((el) => el.isConnected)).toBe(true);

        await search.fill('');
        await expect(status).toHaveText(`${fixture.total} ${fixture.noun}s`);
        await expect(cards).toHaveCount(fixture.total);

        const filter = page.getByRole('button', { name: fixture.filter, exact: true });
        await filter.click();
        await expect(filter).toHaveAttribute('aria-pressed', 'true');
        await expect(filter).toBeFocused();
        await expect(status).toHaveText(`${fixture.filteredCount} ${fixture.noun}s`);
        await expect(cards).toHaveCount(fixture.filteredCount);
        expect(await originalStatus.evaluate((el) => el.isConnected)).toBe(true);
      });
    }
  });
}

test('question search matches words in any order and prioritizes the title and prompt', async ({ page }) => {
  await page.goto('#/labs/questions');
  const search = page.getByRole('searchbox', { name: 'Search questions' });
  const cards = page.locator('#qList .q-card');
  await search.fill('spark skew');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Diagnosing a skewed Spark join');
  await search.fill('kubernetes memory');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Container keeps restarting with OOMKilled');
  await search.fill('data pipeline');
  await expect(cards.first()).not.toContainText('Found in the answer');
  await expect(cards.last()).toContainText('Found in the answer');
});

test('library search matches words across the resource title and type', async ({ page }) => {
  await page.goto('#/library');
  const search = page.getByRole('searchbox', { name: 'Search the library' });
  const cards = page.locator('#libList .lib-card');
  await search.fill('python book');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Automate the Boring Stuff with Python');
  await search.fill('system design book');
  await expect(cards).toHaveCount(2);
});
