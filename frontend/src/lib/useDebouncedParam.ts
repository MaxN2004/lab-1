import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

export function useDebouncedParam(name: string, delay = 300) {
    const [searchParams, setSearchParams] = useSearchParams()
    const [value, setValue] = useState(searchParams.get(name) ?? '')

    useEffect(() => {
        const id = window.setTimeout(() => {
            setSearchParams(
                (prev) => {
                    const p = new URLSearchParams(prev)
                    if (value.trim()) p.set(name, value.trim())
                    else p.delete(name)
                    p.delete('page')
                    return p
                },
                { replace: name === 'q' },
            )
        }, delay)
        return () => window.clearTimeout(id)
    }, [value, name, delay, setSearchParams])

    return [value, setValue] as const
}
