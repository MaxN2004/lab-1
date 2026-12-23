import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { categories, makeProduct } from '../test/fixtures'
import { renderRoute, renderAppRouter } from '../test/render'
import { server } from '../test/server'
import ProductPage from './ProductPage'

test('показывает хлебные крошки по цепочке категорий', async () => {
    const product = makeProduct({
        category: categories[1], // «Программирование», parent: 'books'
    })
    server.use(
        http.get('*/api/catalog/products/:slug/', () => HttpResponse.json(product)),
        http.get('*/api/catalog/products/:slug/reviews/', () => HttpResponse.json([])),
        http.get('*/api/catalog/categories/', () => HttpResponse.json(categories)),
    )
    renderRoute(<ProductPage />, '/products/bk-001')

    expect(await screen.findByRole('navigation', { name: 'Хлебные крошки' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Каталог' })).toHaveAttribute('href', '/')
    expect(await screen.findByRole('link', { name: 'Книги' })).toHaveAttribute(
        'href',
        '/?category=books',
    )
    expect(await screen.findByRole('link', { name: 'Программирование' })).toHaveAttribute(
        'href',
        '/?category=programming',
    )
})

test('404 товара показывает «Не найдено»', async () => {
    server.use(
        http.get('*/api/catalog/products/:slug/', () =>
            HttpResponse.json({ detail: 'Not found' }, { status: 404 }),
        ),
        http.get('*/api/catalog/categories/', () => HttpResponse.json([])),
    )
    renderAppRouter('/products/nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('Не найдено')
})
