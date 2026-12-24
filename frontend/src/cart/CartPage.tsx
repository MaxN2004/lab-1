import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import type { PriceChange } from '../api/client'
import { formatPrice } from '../lib/format'
import { useCart } from './useCart'
import { preload } from '../lib/preload'

export default function CartPage() {
    const cart = useCart()
    const { data: priceChanges } = useQuery<PriceChange[]>({
        queryKey: ['cart', 'price_changes'],
        queryFn: async () => [], // enabled: false гарантирует, что не будет выполнено
        enabled: false,
    })

    if (cart.items.length === 0) {
        return (
            <section className="details narrow">
                <h1>Корзина</h1>
                <p className="muted">
                    Корзина пуста. <Link to="/">В каталог</Link>
                </p>
            </section>
        )
    }

    return (
        <section className="details narrow">
            <h1>Корзина</h1>

            {priceChanges?.map((change) => (
                <p key={change.product_id} className="error" role="alert">
                    Цена изменилась: было {formatPrice(change.old_price)} стало{' '}
                    {formatPrice(change.new_price)} — {change.name}
                </p>
            ))}

            <table className="table">
                <tbody>
                {cart.items.map((item) => (
                    <tr key={item.product_id}>
                        <td>
                            <Link to={`/products/${item.slug}`}>{item.name}</Link>
                        </td>
                        <td className="qty">
                            <button
                                type="button"
                                aria-label={`Убрать одну штуку: ${item.name}`}
                                onClick={() => cart.setQuantity(item.product_id, item.quantity - 1)}
                            >
                                −
                            </button>
                            <span>{item.quantity}</span>
                            <button
                                type="button"
                                aria-label={`Добавить одну штуку: ${item.name}`}
                                disabled={item.quantity >= item.stock}
                                onClick={() => cart.setQuantity(item.product_id, item.quantity + 1)}
                            >
                                +
                            </button>
                        </td>
                        <td>{formatPrice(item.total)}</td>
                    </tr>
                ))}
                </tbody>
            </table>

            {cart.error && (
                <p className="error" role="alert">
                    {cart.error.message}
                </p>
            )}

            <p className="price">Итого: {formatPrice(cart.total)}</p>

            {cart.isGuest && (
                <p className="muted">
                    Цены предварительные: после входа корзина перейдёт на сервер, и он пересчитает сумму.
                </p>
            )}

            <Link className="button" to="/checkout" onMouseEnter={() => void preload.checkout()}>
                Оформить заказ
            </Link>
        </section>
    )
}
