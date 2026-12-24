import { lazy, Suspense } from 'react'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { categoriesQuery, productQuery } from '../api/queries'
import AddToCartButton from '../components/AddToCartButton'
import Reviews from '../components/Reviews'
import { categoryBreadcrumbs } from '../lib/categoryTree'
import { formatPrice } from '../lib/format'
import { meQuery } from '../auth/session'

const ReviewForm = lazy(() => import('../components/ReviewForm'))

export default function ProductPage() {
    const { slug } = useParams() as { slug: string }
    const { data: product } = useSuspenseQuery(productQuery(slug))
    const { data: categories } = useQuery(categoriesQuery())
    const crumbs = categoryBreadcrumbs(categories ?? [], product.category.slug)
    const { data: me } = useQuery(meQuery())

    return (
        <article className="details">
            <nav aria-label="Хлебные крошки">
                <Link to="/">Каталог</Link>
                {crumbs.map((category) => (
                    <span key={category.slug}>
                        {' / '}
                        <Link to={`/?category=${encodeURIComponent(category.slug)}`}>
                            {category.name}
                        </Link>
                    </span>
                ))}
            </nav>
            <h1>{product.name}</h1>
            <img className="product-image" src={product.image ?? '/no-image.svg'} alt={product.name} />
            <p className="muted">Артикул {product.sku}</p>
            <p className="price">
                {formatPrice(product.price)}
                {product.old_price && <s className="old-price">{formatPrice(product.old_price)}</s>}
            </p>
            <p className={product.in_stock ? 'muted' : 'error'}>
                {product.in_stock ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
            </p>
            <AddToCartButton product={product} />
            <p>{product.description}</p>
            <h2>Отзывы ({product.reviews_count})</h2>
            <Reviews slug={slug} />
            {me ? (
                <Suspense fallback={<p className="muted">Загрузка формы…</p>}>
                    <ReviewForm slug={slug} />
                </Suspense>
            ) : (
                <p className="muted">
                    <Link to={`/login?next=/products/${slug}`}>Войдите</Link>, чтобы оставить отзыв.
                </p>
            )}
        </article>
    )
}
