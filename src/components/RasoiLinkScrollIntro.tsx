import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'

const foodStories = [
  { src: '/login-community-meals.jpg', title: 'Meals shared together', alt: 'Children eating a meal together outdoors' },
  { src: '/login-shared-grains.jpg', title: 'Food for many', alt: 'Hands sharing rice among a group' },
  { src: '/login-food-sharing.jpg', title: 'Passed with care', alt: 'A bowl of food being shared hand to hand' },
  { src: '/login-serving-meal.jpg', title: 'Served with care', alt: 'A serving of food being placed into a plate' },
]

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const easeInOut = (value: number) =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2
const easeOut = (value: number) => 1 - Math.pow(1 - value, 3)

export default function RasoiLinkScrollIntro() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const eyebrowRef = useRef<HTMLParagraphElement | null>(null)
  const firstLineRef = useRef<HTMLSpanElement | null>(null)
  const secondLineRef = useRef<HTMLSpanElement | null>(null)
  const descriptionRef = useRef<HTMLParagraphElement | null>(null)
  const photoRefs = useRef<Array<HTMLElement | null>>([])
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(motionPreference.matches)
    updatePreference()
    motionPreference.addEventListener('change', updatePreference)
    return () => motionPreference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const eyebrow = eyebrowRef.current
    const firstLine = firstLineRef.current
    const secondLine = secondLineRef.current
    const description = descriptionRef.current
    if (!section || !stage || !eyebrow || !firstLine || !secondLine || !description) return

    let frame = 0
    const renderFrame = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const scrollRange = section.offsetHeight - stage.clientHeight
      const progress = reducedMotion || scrollRange <= 0
        ? 0
        : clamp01(-rect.top / scrollRange)
      const width = stage.clientWidth
      const height = stage.clientHeight
      const titleProgress = reducedMotion ? 0 : easeInOut(clamp01((progress - 0.03) / 0.25))
      const orbitProgress = reducedMotion ? 0 : clamp01((progress - 0.08) / 0.6)
      const gridProgress = reducedMotion ? 1 : easeOut(clamp01((progress - 0.54) / 0.24))
      const photoEntrance = clamp01((progress - 0.2) / 0.12)
      const cardGap = width < 720 ? 8 : 16
      const sidePadding = width < 720 ? 40 : 64
      const cardWidth = Math.min(320, (width - sidePadding - cardGap) / 2)
      const cardHeight = cardWidth * 0.67
      const gridCenterY = height * 0.54
      const travelX = width * 0.53 * titleProgress

      firstLine.style.transform = `translate3d(${travelX}px, 0, 0)`
      secondLine.style.transform = `translate3d(${-travelX}px, 0, 0)`
      firstLine.style.opacity = String(1 - titleProgress)
      secondLine.style.opacity = String(1 - titleProgress)
      eyebrow.style.opacity = String(1 - titleProgress)
      description.style.opacity = String(1 - titleProgress)
      section.style.setProperty('--story-progress', String(progress))
      section.style.setProperty('--story-finish-opacity', String(
        reducedMotion ? 0 : easeOut(clamp01((progress - 0.78) / 0.14)),
      ))

      photoRefs.current.forEach((photo, index) => {
        if (!photo) return
        const row = Math.floor(index / 2)
        const column = index % 2
        const angle = orbitProgress * Math.PI * 4.4 + index * Math.PI / 2
        const orbitX = width / 2 + Math.cos(angle) * width * 0.28
        const orbitY = height * (0.68 - orbitProgress * 0.9) + Math.sin(angle) * height * 0.25
        const targetX = width / 2 + (column - 0.5) * (cardWidth + cardGap)
        const targetY = gridCenterY + (row - 0.5) * (cardHeight + cardGap)
        const x = orbitX + (targetX - orbitX) * gridProgress
        const y = orbitY + (targetY - orbitY) * gridProgress
        const scale = 0.62 + 0.38 * gridProgress
        const rotation = (1 - gridProgress) * Math.sin(angle) * 24
        const opacity = reducedMotion ? 1 : photoEntrance + gridProgress * (1 - photoEntrance)

        photo.style.width = `${cardWidth}px`
        photo.style.height = `${cardHeight}px`
        photo.style.opacity = String(opacity)
        photo.style.zIndex = String(2 + Math.round((Math.cos(angle) + 1) * 4))
        photo.style.transform =
          `translate3d(${x - cardWidth / 2}px, ${y - cardHeight / 2}px, 0) rotate(${rotation}deg) scale(${scale})`
        photo.style.setProperty('--caption-opacity', String(gridProgress))
      })
    }

    const scheduleRender = () => {
      if (!frame) frame = window.requestAnimationFrame(renderFrame)
    }

    window.addEventListener('scroll', scheduleRender, { passive: true })
    window.addEventListener('resize', scheduleRender)
    scheduleRender()

    return () => {
      window.removeEventListener('scroll', scheduleRender)
      window.removeEventListener('resize', scheduleRender)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [reducedMotion])

  const skipToPortalSelection = () => {
    document.getElementById('portal-selection')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section
      ref={sectionRef}
      className={`post-login-story${reducedMotion ? ' post-login-story--reduced' : ''}`}
      style={{ height: reducedMotion ? '100svh' : '500svh' }}
      aria-label="RasoiLink food-sharing introduction"
    >
      <div ref={stageRef} className="post-login-story__stage">
        <div className="post-login-story__progress" aria-hidden="true">
          <span />
        </div>

        <header className="post-login-story__header">
          <span className="post-login-story__brand">RasoiLink</span>
          <span className="post-login-story__role">Food rescue network</span>
        </header>

        <div className="post-login-story__copy">
          <p ref={eyebrowRef} className="post-login-story__eyebrow">
            Good food, shared with care
          </p>
          <h1>
            <span ref={firstLineRef}>Good food.</span>
            <span ref={secondLineRef}>Goes further.</span>
          </h1>
          <p ref={descriptionRef} className="post-login-story__welcome">
            Surplus meals can bring people and communities closer.
          </p>
        </div>

        <div
          className="post-login-story__photos"
          role="group"
          aria-label="Meals shared with the community"
        >
          {foodStories.map((story, index) => (
            <figure
              className="post-login-story__photo"
              key={story.src}
              ref={element => {
                photoRefs.current[index] = element
              }}
            >
              <img src={story.src} alt={story.alt} />
              <figcaption>{story.title}</figcaption>
            </figure>
          ))}
        </div>

        <div className="post-login-story__finish" aria-hidden="true">
          <p>Choose your portal to continue.</p>
        </div>

        <div className="post-login-story__footer">
          <span className="post-login-story__scroll-hint">
            <ArrowDown aria-hidden="true" size={15} />
            Scroll to choose your portal
          </span>
          <button type="button" onClick={skipToPortalSelection}>
            Choose a portal <ArrowRight aria-hidden="true" size={15} />
          </button>
        </div>
      </div>
    </section>
  )
}
