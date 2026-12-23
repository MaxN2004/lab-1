import { z } from 'zod'
export const reviewSchema = z.object({
    rating: z.number().int().min(1, 'Поставьте оценку').max(5),
    text: z.string().trim().min(1, 'Напишите текст отзыва').max(1000, 'Не длиннее 1000 символов'),
})
export type ReviewForm = z.infer<typeof reviewSchema>
