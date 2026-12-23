import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { productsQuery, suggestQuery } from '../api/queries'
import Filters from '../components/Filters'
import Pagination from '../components/Pagination'
import ProductCard from '../components/ProductCard'
import ProductGridSkeleton from '../components/ProductGridSkeleton'
import { parseCatalogParams } from '../lib/catalogParams'

export default function CatalogPage() {
    const [searchParams] = useSearchParams()
    const query = parseCatalogParams(searchParams)
    const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(
        productsQuery(query),
    )
    const q = searchParams.get('q') ?? ''
    const { data: suggestion } = useQuery(suggestQuery(q))

    return (
        <>
            <Filters key={query.category ?? ''} />
            {isPending ? (
                <ProductGridSkeleton />
            ) : isError ? (
                <div className="load-error" role="alert">
                    <p>Не удалось загрузить каталог: {error.message}</p>
                    <button type="button" onClick={() => void refetch()}>
                        Повторить
                    </button>
                </div>
            ) : data.results.length === 0 ? (
                <p className="muted">
                    Ничего не найдено. Измените условия поиска.
                    {suggestion?.suggestion && (
                        <>
                            {' '}Возможно, вы искали{' '}
                            <Link to={`/?q=${encodeURIComponent(suggestion.suggestion)}`}>
                                {suggestion.suggestion}
                            </Link>
                        </>
                    )}
                </p>
            ) : (
                <>
                    <p className="muted">Найдено: {data.count}</p>
                    <div className={isPlaceholderData ? 'grid stale' : 'grid'}>
                        {data.results.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                    <Pagination count={data.count} />
                </>
            )}
        </>
    )
}
