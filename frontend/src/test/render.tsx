import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render as rtlRender } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { router } from '../router'

function LocationProbe() {
    const location = useLocation()
    return <output data-testid="location">{location.pathname + location.search}</output>
}

export function renderRoute(element: ReactNode, initialEntry = '/') {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const router = createMemoryRouter(
        [
            {
                path: '/',
                element: (
                    <>
                        {element}
                        <LocationProbe />
                    </>
                ),
            },
            {
                path: '/products/:slug',
                element: (
                    <>
                        {element}
                        <LocationProbe />
                    </>
                ),
            },
        ],
        { initialEntries: [initialEntry] },
    )
    return rtlRender(
        <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
        </QueryClientProvider>,
    )
}

export function renderAppRouter(initialEntry = '/') {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const memoryRouter = createMemoryRouter(router.routes, { initialEntries: [initialEntry] })
    return rtlRender(
        <QueryClientProvider client={queryClient}>
            <RouterProvider router={memoryRouter} />
        </QueryClientProvider>,
    )
}
