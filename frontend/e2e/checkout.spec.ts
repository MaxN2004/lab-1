import { expect, test } from '@playwright/test'

test('гость собирает корзину, входит и оформляет заказ', async ({ page }) => {
    await page.goto('/?category=books&in_stock=true')
    const card = page.locator('.card').first()
    const name = await card.locator('h2').innerText()
    await card.getByRole('button', { name: 'В корзину' }).click()
    await expect(page.getByRole('link', { name: /Корзина: 1 шт\./ })).toBeVisible()

    await page.getByRole('link', { name: /Корзина/ }).click()
    await page.getByRole('link', { name: 'Оформить заказ' }).click()
    await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/)

    await page.getByLabel('Имя пользователя').fill('buyer')
    await page.getByLabel('Пароль').fill('buyer12345')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page).toHaveURL('/checkout')

    await page.getByLabel('Получатель').fill('Анна Смирнова')
    await page.getByLabel('Телефон').fill('+7 913 123-45-67')
    await page.getByRole('button', { name: 'Подтвердить заказ' }).click()

    await expect(page.getByText('Заказ оформлен. Спасибо!')).toBeVisible()
    await expect(page.getByRole('cell', { name })).toBeVisible()
})
