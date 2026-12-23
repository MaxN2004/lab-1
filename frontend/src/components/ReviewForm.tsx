import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { api, toApiError } from '../api/client'
import { applyServerErrors } from '../lib/serverErrors'
import StarRating from './StarRating'
import { reviewSchema, type ReviewForm } from './reviewSchema'

export default function ReviewForm({ slug }: { slug: string }) {
    const queryClient = useQueryClient()
    const { control, register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } =
        useForm<ReviewForm>({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, text: '' } })

    async function onSubmit(values: ReviewForm) {
        const { error, response } = await api.POST('/api/catalog/products/{slug}/reviews/', {
            params: { path: { slug } },
            body: values,
        })
        if (error) {
            applyServerErrors(toApiError(response, error), setError, ['rating', 'text'])
            return
        }
        reset()
        await queryClient.invalidateQueries({ queryKey: ['products', 'detail', slug, 'reviews'] })
        await queryClient.invalidateQueries({ queryKey: ['products', 'detail', slug] })
    }

    return (
        <form className="details narrow form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h2>Оставить отзыв</h2>
            {errors.root && <p className="error" role="alert">{errors.root.message}</p>}
            <Controller
                control={control}
                name="rating"
                render={({ field }) => <StarRating value={field.value} onChange={field.onChange} />}
            />
            {errors.rating && <p className="error">{errors.rating.message}</p>}
            <label>
                Текст отзыва
                <textarea rows={3} {...register('text')} />
            </label>
            {errors.text && <p className="error">{errors.text.message}</p>}
            <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Отправка…' : 'Отправить'}</button>
        </form>
    )
}
