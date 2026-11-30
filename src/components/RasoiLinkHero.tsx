import { useEffect, useRef, useState } from 'react'
import LiquidMetalButton from './ui/liquid-metal-button'

export type PortalRole = 'donor' | 'acceptor'

export interface RasoiLinkHeroProps {
  imageUrl?: string
  onSelectRole: (role: PortalRole) => void
}

const EXIT_DURATION_MS = 550
const FALLBACK_IMAGE_URL = '/rasoilink-hero.avif'

export default function RasoiLinkHero({
  imageUrl = '/rasoilink-hero.jpg',
  onSelectRole,
}: RasoiLinkHeroProps) {
  const [isLeaving, setIsLeaving] = useState(false)
  const [backgroundImage, setBackgroundImage] = useState(imageUrl)
  const transitionTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current)
      }
    },
    [],
  )

  const handleSelectRole = (role: PortalRole) => {
    if (isLeaving) return
    setIsLeaving(true)
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : EXIT_DURATION_MS
    transitionTimer.current = window.setTimeout(() => onSelectRole(role), delay)
  }

  const handleImageError = () => {
    if (backgroundImage !== FALLBACK_IMAGE_URL) {
      setBackgroundImage(FALLBACK_IMAGE_URL)
    }
  }

  return (
    <main
      id="portal-selection"
      className={`rasoi-hero min-h-screen bg-neutral-950${isLeaving ? ' is-leaving' : ''}`}
      aria-label="RasoiLink role selection"
    >
      <img
        className="rasoi-hero__image"
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        onError={handleImageError}
      />
      <div className="rasoi-hero__vignette" aria-hidden="true" />

      <section className="rasoi-hero__content">
        <p className="rasoi-hero__eyebrow">RASOILINK</p>
        <h1 className="rasoi-hero__title">
          Rescue Surplus Food.
          <span className="rasoi-hero__title-accent">Feed Communities.</span>
        </h1>
        <p className="rasoi-hero__subtitle">Select your portal to continue.</p>

        <div className="rasoi-hero__actions" aria-label="Choose a portal">
          <LiquidMetalButton
            label="Donor Login"
            onClick={() => handleSelectRole('donor')}
            disabled={isLeaving}
            className="rasoi-hero__role-option"
            ariaLabel="Donor Login"
          />
          <LiquidMetalButton
            label="Acceptor / NGO"
            onClick={() => handleSelectRole('acceptor')}
            disabled={isLeaving}
            className="rasoi-hero__role-option"
            ariaLabel="Acceptor or NGO Login"
          />
        </div>
      </section>
    </main>
  )
}
