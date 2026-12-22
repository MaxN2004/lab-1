import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

export function useDebouncedParam(name: string, delay = 300) {
    const [searchParams, setSearchParams] = useSearchParams()
    const [value, setValue] = useState(searchParams.get(name) ?? '')
    const timer = useRef<number | undefined>(undefined)

    useEffect(() => () => window.clearTimeout(timer.current), [])

    function onChange(next: string) {
        setValue(next)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
            setSearchParams(
                (prev) => {
                    const p = new URLSearchParams(prev)
                    if (next.trim()) p.set(name, next.trim())
                    else p.delete(name)
                    p.delete('page')
                    return p
                },
                { replace: name === 'q' },
            )
        }, delay)
    }

    return [value, onChange] as const
}
