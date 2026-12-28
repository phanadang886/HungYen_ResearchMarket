import { useEffect, useRef, useState } from 'react'

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useRevealInView(options = {}) {
  const { threshold = 0.16, rootMargin = '0px 0px -6% 0px', immediate = false } = options
  const ref = useRef(null)
  const [inView, setInView] = useState(() => prefersReducedMotion())

  useEffect(() => {
    if (inView) return
    if (prefersReducedMotion()) {
      setInView(true)
      return
    }
    if (immediate) {
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setInView(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [inView, immediate, threshold, rootMargin])

  return [ref, inView]
}

export function RevealPhrase({
  as: Tag = 'h2',
  lines = [],
  immediate = false,
  baseDelay = 0,
  stepDelay = 75,
  className = '',
}) {
  const [ref, inView] = useRevealInView({ immediate })

  return (
    <Tag ref={ref} className={`reveal-phrase ${inView ? 'is-in' : ''} ${className}`.trim()}>
      {lines.map((item, idx) => {
        const line = typeof item === 'string' ? { text: item } : item
        const tone = line.accent ? 'accent' : line.muted ? 'muted' : ''
        return (
          <span className="reveal-track" key={`${idx}-${line.text}`}>
            <span
              className={`reveal-word ${tone}`.trim()}
              style={{ '--delay': `${baseDelay + idx * stepDelay}ms` }}
            >
              {line.text}
            </span>
          </span>
        )
      })}
    </Tag>
  )
}

export function RevealBlock({
  as: Tag = 'div',
  delay = 0,
  immediate = false,
  className = '',
  children,
}) {
  const [ref, inView] = useRevealInView({ immediate, threshold: 0.12 })
  return (
    <Tag
      ref={ref}
      className={`reveal-block ${inView ? 'is-in' : ''} ${className}`.trim()}
      style={{ '--delay': `${delay}ms` }}
    >
      {children}
    </Tag>
  )
}

export default RevealPhrase
