import { useRef } from 'react'

export default function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    const refs = useRef<(HTMLButtonElement | null)[]>([])

    function onKeyDown(e: React.KeyboardEvent, index: number) {
        let next = index
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(4, index + 1)
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(0, index - 1)
        else if (e.key === 'Home') next = 0
        else if (e.key === 'End') next = 4
        else return
        e.preventDefault()
        onChange(next + 1)
        refs.current[next]?.focus()
    }

    return (
        <div role="radiogroup" aria-label="Оценка">
            {[1, 2, 3, 4, 5].map((star, index) => (
                <button
                    key={star}
                    ref={(el) => { refs.current[index] = el }}
                    type="button"
                    role="radio"
                    aria-checked={value === star}
                    aria-label={`${star} из 5`}
                    tabIndex={value === star || (value === 0 && index === 0) ? 0 : -1}
                    onClick={() => onChange(star)}
                    onKeyDown={(e) => onKeyDown(e, index)}
                >
                    {star <= value ? '★' : '☆'}
                </button>
            ))}
        </div>
    )
}
