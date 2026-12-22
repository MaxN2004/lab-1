import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderRoute } from '../test/render'
import { server } from '../test/server'
import CatalogPage from './CatalogPage'

test('debounce: за 300 мс ввода уходит один запрос', async () => {
    let count = 0
    server.use(
        http.get('*/api/catalog/products/', () => {
            count += 1
            return HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
        }),
        http.get('*/api/catalog/categories/', () => HttpResponse.json([])),
        http.get('*/api/catalog/suggest/', () => HttpResponse.json({ suggestion: null })),
    )
    renderRoute(<CatalogPage />)
    await screen.findByText(/Ничего не найдено/) // дождаться первого запроса (пустой q)
    count = 0 // сбросить счётчик
    const input = screen.getByLabelText('Поиск')
    await userEvent.type(input, 'канбан', { delay: 10 })
    await new Promise((r) => setTimeout(r, 400))
    expect(count).toBe(1) // только один запрос после debounce
})
