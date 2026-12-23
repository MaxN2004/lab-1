import { expect, test } from '@playwright/test'
import { loginAs } from './helpers.ts'

test('менеджер подтверждает новый заказ', async ({ page }) => {
    await loginAs(page, 'manager', 'manager12345', '/manager/orders?status=new')
    const row = page.locator('.table tr').first()
    const number = await row.locator('td').first().innerText()
    await row.getByRole('button', { name: 'Подтвердить' }).click()

    await page.getByLabel('Статус').selectOption('confirmed')
    await expect(page.locator('.table tr', { hasText: number })).toContainText('Подтверждён')
})

test('покупатель не попадает в раздел менеджера', async ({ page }) => {
    await loginAs(page, 'buyer', 'buyer12345')
    await page.goto('/manager/orders')
    await expect(page.getByRole('heading', { name: 'Нет доступа' })).toBeVisible()
})
