import {
  ArrowDown,
  ArrowRight,
  Clock3,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Utensils,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type TouchEvent,
  type WheelEvent,
} from 'react'
import LiquidMetalButton from './ui/liquid-metal-button'

export interface RasoiLinkHeroProps {
  imageUrl?: string
  onEnterApp: () => void
}

const EXIT_DURATION_MS = 550

export default function RasoiLinkHero({
  imageUrl = '/rasoilink-hero.avif',
  onEnterApp,
}: RasoiLinkHeroProps) {
  const [isLeaving, setIsLeaving] = useState(false)
  const transitionTimer = useRef<number | null>(null)
  const heroRef = useRef<HTMLElement>(null)
  const touchStartY = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current)
      }
    },
    [],
  )

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || !heroRef.current) return
    const bounds = heroRef.current.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / bounds.width) * 100
    const y = ((event.clientY - bounds.top) / bounds.height) * 100
    heroRef.current.style.setProperty('--hero-light-x', `${x}%`)
    heroRef.current.style.setProperty('--hero-light-y', `${y}%`)
  }

  const handleEnter = () => {
    if (isLeaving) return
    setIsLeaving(true)
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : EXIT_DURATION_MS
    transitionTimer.current = window.setTimeout(onEnterApp, delay)
  }

  const handleWheel = (event: WheelEvent<HTMLElement>) => {
    if (event.deltaY > 0) handleEnter()
  }

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartY.current = event.changedTouches[0]?.clientY ?? null
  }

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const endY = event.changedTouches[0]?.clientY
    if (touchStartY.current !== null && endY !== undefined && touchStartY.current - endY > 48) {
      handleEnter()
    }
    touchStartY.current = null
  }

  return (
    <main
      ref={heroRef}
      className={`rasoi-hero${isLeaving ? ' is-leaving' : ''}`}
      onPointerMove={handlePointerMove}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="RasoiLink introduction"
    >
      <img
        className="rasoi-hero__image"
        src={imageUrl}
        alt=""
        aria-hidden="true"
      />
      <div className="rasoi-hero__vignette" aria-hidden="true" />
      <div className="rasoi-hero__light" aria-hidden="true" />

      <header className="rasoi-hero__header">
        <div className="rasoi-hero__brand" aria-label="RasoiLink">
          <span className="rasoi-hero__brand-mark">
            <Utensils aria-hidden="true" size={19} />
          </span>
          <span className="rasoi-hero__brand-name">
            Rasoi<span>Link</span>
          </span>
        </div>
        <span className="rasoi-hero__program">MoFPI · Problem Statement 06</span>
      </header>

      <section className="rasoi-hero__content">
        <div className="rasoi-hero__eyebrow">
          <span className="rasoi-hero__status-dot" aria-hidden="true" />
          <span>RASOILINK · ZERO-WASTE FOOD NETWORK</span>
          <span className="rasoi-hero__eyebrow-code">PS-06</span>
        </div>

        <h1 className="rasoi-hero__title">
          <span>Turning kitchen surplus</span>
          <span className="rasoi-hero__title-accent">into community sustenance.</span>
        </h1>

        <p className="rasoi-hero__summary">
          Real-time surplus food matching between local kitchens and verified NGOs.
          Coordinate safe pickups and follow each handoff through to verified community
          impact, while food is within its safe shelf-life window.
        </p>

        <div className="rasoi-hero__actions">
          <LiquidMetalButton
            label="Enter Portal"
            onClick={handleEnter}
            disabled={isLeaving}
            className="rasoi-hero__enter"
            ariaLabel="Enter RasoiLink donor and NGO portal"
          />
          <span className="rasoi-hero__action-note">
            <HeartHandshake aria-hidden="true" size={15} />
            For food donors and verified community partners
          </span>
        </div>

        <div className="rasoi-hero__highlights" aria-label="RasoiLink features">
          <span>
            <MapPin aria-hidden="true" size={15} />
            Nearby partner matching
          </span>
          <span>
            <ShieldCheck aria-hidden="true" size={15} />
            Safer food handoffs
          </span>
          <span>
            <Clock3 aria-hidden="true" size={15} />
            Verified delivery proof
          </span>
        </div>
      </section>

      <footer className="rasoi-hero__footer">
        <span>FROM LOCAL KITCHENS TO THE COMMUNITIES THAT NEED IT</span>
        <span className="rasoi-hero__scroll-hint">
          <ArrowDown aria-hidden="true" size={13} />
          Scroll to enter
        </span>
        <span className="rasoi-hero__footer-spark">
          <ArrowRight aria-hidden="true" size={14} />
          Phagwara · Punjab
        </span>
      </footer>
    </main>
  )
}
