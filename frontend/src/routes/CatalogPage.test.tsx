import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderRoute } from '../test/render'
import { server } from '../test/server'
import CatalogPage from './CatalogPage'

test('debounce: за 300 мс ввода уходит один запрос', async () => {
    let count = 0

    server.use(
        http.get('*/api/catalog/products/', ({ request }) => {
            const url = new URL(request.url)
            // Считаем только запросы с искомым словом — начальные запросы
            // при монтировании и промежуточные до debounce не учитываем
            if (url.searchParams.get('q') === 'канбан') {
                count += 1
            }
            return HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
        }),
        http.get('*/api/catalog/categories/', () => HttpResponse.json([])),
        http.get('*/api/catalog/suggest/', () => HttpResponse.json({ suggestion: null })),
    )

    renderRoute(<CatalogPage />)
    await screen.findByText(/Ничего не найдено/)

    const input = screen.getByLabelText('Поиск')
    await userEvent.type(input, 'канбан', { delay: 10 })

    // Ждём, пока debounce (300 мс) сработает и запрос уйдёт
    await waitFor(() => expect(count).toBe(1), { timeout: 1000 })

    // Небольшая пауза, чтобы убедиться, что второй запрос не уходит
    await new Promise((r) => setTimeout(r, 200))
    expect(count).toBe(1)
})
