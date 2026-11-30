import { clsx, type ClassValue } from 'clsx'
import { liquidMetalFragmentShader, ShaderMount } from '@paper-design/shaders'
import { Sparkles } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from 'react'
import { twMerge } from 'tailwind-merge'

const cn = (...values: ClassValue[]) => twMerge(clsx(values))

export interface LiquidMetalButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> {
  label?: string
  onClick?: MouseEventHandler<HTMLButtonElement>
  children?: ReactNode
  viewMode?: 'text' | 'icon'
  ariaLabel?: string
}

interface Ripple {
  x: number
  y: number
  id: number
}

const SHADER_UNIFORMS = {
  u_repetition: 4,
  u_softness: 0.5,
  u_shiftRed: 0.3,
  u_shiftBlue: 0.3,
  u_distortion: 0,
  u_contour: 0,
  u_angle: 45,
  u_scale: 8,
  u_shape: 1,
  u_offsetX: 0.1,
  u_offsetY: -0.1,
  u_colorBack: [0, 0, 0, 0],
  u_colorTint: [1, 1, 1, 1],
}

export default function LiquidMetalButton({
  label = 'Enter Portal',
  onClick,
  children,
  viewMode = 'text',
  className,
  type = 'button',
  disabled = false,
  ariaLabel,
  ...buttonProps
}: LiquidMetalButtonProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [isPressed, setIsPressed] = useState(false)
  const [ripples, setRipples] = useState<Ripple[]>([])
  const shaderHostRef = useRef<HTMLDivElement>(null)
  const shaderMountRef = useRef<ShaderMount | null>(null)
  const hoveredRef = useRef(false)
  const nextRippleId = useRef(0)
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    const host = shaderHostRef.current
    if (!host) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let cleanupFallback = () => {}

    try {
      shaderMountRef.current = new ShaderMount(
        host,
        liquidMetalFragmentShader,
        SHADER_UNIFORMS,
        { alpha: true, powerPreference: 'low-power' },
        reducedMotion.matches ? 0 : 0.6,
        undefined,
        1,
        250_000,
      )
    } catch (error) {
      console.warn('[RasoiLink] WebGL2 unavailable for liquid-metal button; using 2D fallback.', error)
      host.replaceChildren()

      const canvas = document.createElement('canvas')
      canvas.setAttribute('aria-hidden', 'true')
      canvas.className = 'liquid-metal-button__fallback'
      host.appendChild(canvas)

      const context = canvas.getContext('2d')
      if (!context) {
        console.error('[RasoiLink] Could not create a 2D fallback for the liquid-metal button.')
        return
      }

      const drawFallback = () => {
        const bounds = host.getBoundingClientRect()
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
        const width = Math.max(1, Math.round(bounds.width * pixelRatio))
        const height = Math.max(1, Math.round(bounds.height * pixelRatio))
        canvas.width = width
        canvas.height = height
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

        const gradient = context.createLinearGradient(0, 0, bounds.width, bounds.height)
        gradient.addColorStop(0, '#404040')
        gradient.addColorStop(0.35, '#111111')
        gradient.addColorStop(0.62, '#525252')
        gradient.addColorStop(1, '#080808')
        context.fillStyle = gradient
        context.fillRect(0, 0, bounds.width, bounds.height)
      }

      drawFallback()
      const resizeObserver = new ResizeObserver(drawFallback)
      resizeObserver.observe(host)
      cleanupFallback = () => resizeObserver.disconnect()
    }

    const ambientTimer = window.setInterval(() => {
      if (!reducedMotion.matches && !hoveredRef.current) {
        const ambientSpeed = 0.58 + Math.sin(Date.now() / 1200) * 0.1
        shaderMountRef.current?.setSpeed(ambientSpeed)
      }
    }, 700)

    const handleMotionChange = (event: MediaQueryListEvent) => {
      shaderMountRef.current?.setSpeed(event.matches ? 0 : 0.6)
    }
    reducedMotion.addEventListener('change', handleMotionChange)

    return () => {
      window.clearInterval(ambientTimer)
      timersRef.current.forEach(window.clearTimeout)
      timersRef.current = []
      reducedMotion.removeEventListener('change', handleMotionChange)
      shaderMountRef.current?.dispose()
      shaderMountRef.current = null
      cleanupFallback()
    }
  }, [])

  const handlePointerEnter = () => {
    if (disabled) return
    hoveredRef.current = true
    setIsHovered(true)
    shaderMountRef.current?.setSpeed(1)
  }

  const handlePointerLeave = () => {
    hoveredRef.current = false
    setIsHovered(false)
    setIsPressed(false)
    shaderMountRef.current?.setSpeed(0.6)
  }

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const mount = shaderMountRef.current
    if (mount) {
      mount.setSpeed(2.4)
      const timer = window.setTimeout(() => {
        mount.setSpeed(hoveredRef.current ? 1 : 0.6)
      }, 300)
      timersRef.current.push(timer)
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    const id = nextRippleId.current++
    setRipples((current) => [
      ...current,
      { x: event.clientX - bounds.left, y: event.clientY - bounds.top, id },
    ])
    const rippleTimer = window.setTimeout(() => {
      setRipples((current) => current.filter((ripple) => ripple.id !== id))
    }, 620)
    timersRef.current.push(rippleTimer)
    onClick?.(event)
  }

  return (
    <div
      className={cn(
        'liquid-metal-button',
        viewMode === 'icon' && 'liquid-metal-button--icon',
        isHovered && 'is-hovered',
        isPressed && 'is-pressed',
        className,
      )}
    >
      <div
        ref={shaderHostRef}
        className="liquid-metal-button__shader"
        aria-hidden="true"
      />
      <button
        {...buttonProps}
        type={type}
        disabled={disabled}
        onClick={handleClick}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={() => !disabled && setIsPressed(true)}
        onPointerUp={() => setIsPressed(false)}
        onPointerCancel={() => setIsPressed(false)}
        onBlur={() => setIsPressed(false)}
        aria-label={ariaLabel ?? (viewMode === 'icon' ? label : undefined)}
        className={cn(
          'liquid-metal-button__content',
          isHovered && 'is-hovered',
          isPressed && 'is-pressed',
        )}
      >
        {viewMode === 'icon' ? (
          <>
            <Sparkles aria-hidden="true" size={18} />
            <span className="sr-only">{label}</span>
          </>
        ) : (
          children ?? <span>{label}</span>
        )}
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="liquid-metal-button__ripple"
            style={{ left: ripple.x, top: ripple.y }}
            aria-hidden="true"
          />
        ))}
      </button>
    </div>
  )
}
