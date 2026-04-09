/**
 * ParticleBackground v2 — Effetto particelle spettacolare
 * - Particelle che reagiscono al mouse con elasticità
 * - Connessioni luminose tra particelle vicine
 * - Effetto attrattore/repulsore con click
 * - Trail luminoso che segue il cursore
 * - Colori che seguono il tema accent
 */

import { useEffect, useRef } from 'react'

const PARTICLE_COUNT = 90
const MOUSE_RADIUS = 180
const CONNECTION_DIST = 120
const BASE_SIZE = 2.5
const TRAIL_LENGTH = 8

export default function ParticleBackground({ enabled = true }) {
  const canvasRef = useRef(null)
  const particlesRef = useRef([])
  const mouseRef = useRef({ x: -1000, y: -1000 })
  const mouseTrailRef = useRef([])
  const clickRef = useRef({ active: false, x: 0, y: 0, time: 0 })
  const animationRef = useRef(null)

  useEffect(() => {
    if (!enabled) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let width = window.innerWidth
    let height = window.innerHeight

    // Get accent color from CSS
    const getAccentColor = () => {
      const style = getComputedStyle(document.documentElement)
      return style.getPropertyValue('--accent').trim() || '#3b82f6'
    }

    // Parse hex to rgb
    const hexToRgb = (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 59, g: 130, b: 246 }
    }

    let accentRgb = hexToRgb(getAccentColor())

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width
      canvas.height = height
      accentRgb = hexToRgb(getAccentColor())
    }
    resize()
    window.addEventListener('resize', resize)

    // Theme change observer
    const observer = new MutationObserver(() => {
      accentRgb = hexToRgb(getAccentColor())
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // Initialize particles
    const initParticles = () => {
      particlesRef.current = []
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const x = Math.random() * width
        const y = Math.random() * height
        particlesRef.current.push({
          x, y,
          baseX: x,
          baseY: y,
          size: BASE_SIZE + Math.random() * 1.5,
          targetSize: BASE_SIZE,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          alpha: Math.random() * 0.4 + 0.15,
          pulsePhase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.01 + Math.random() * 0.02,
        })
      }
    }
    initParticles()

    // Mouse tracking
    const handleMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY }
      mouseTrailRef.current.push({ x: e.clientX, y: e.clientY, alpha: 0.6 })
      if (mouseTrailRef.current.length > TRAIL_LENGTH) mouseTrailRef.current.shift()
    }
    const handleMouseLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 }
      mouseTrailRef.current = []
    }
    const handleClick = (e) => {
      clickRef.current = { active: true, x: e.clientX, y: e.clientY, time: Date.now() }
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseleave', handleMouseLeave)
    window.addEventListener('click', handleClick)

    // Animation loop
    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      const { r, g, b } = accentRgb
      const now = Date.now()

      // Click ripple effect
      const clickAge = clickRef.current.active ? (now - clickRef.current.time) / 1000 : 999
      if (clickAge > 1.5) clickRef.current.active = false

      // Draw mouse trail
      const trail = mouseTrailRef.current
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const t = trail[i]
          const prev = trail[i - 1]
          const progress = i / trail.length
          ctx.beginPath()
          ctx.moveTo(prev.x, prev.y)
          ctx.lineTo(t.x, t.y)
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${progress * 0.15})`
          ctx.lineWidth = progress * 2
          ctx.stroke()
        }
        // Fade trail
        trail.forEach(t => { t.alpha *= 0.92 })
      }

      // Mouse glow
      const mx = mouseRef.current.x
      const my = mouseRef.current.y
      if (mx > 0 && my > 0) {
        const glowGrad = ctx.createRadialGradient(mx, my, 0, mx, my, MOUSE_RADIUS * 0.6)
        glowGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.04)`)
        glowGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
        ctx.fillStyle = glowGrad
        ctx.fillRect(mx - MOUSE_RADIUS, my - MOUSE_RADIUS, MOUSE_RADIUS * 2, MOUSE_RADIUS * 2)
      }

      // Click ripple
      if (clickRef.current.active) {
        const cx = clickRef.current.x
        const cy = clickRef.current.y
        const rippleRadius = clickAge * 300
        const rippleAlpha = Math.max(0, 0.3 - clickAge * 0.2)
        ctx.beginPath()
        ctx.arc(cx, cy, rippleRadius, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${rippleAlpha})`
        ctx.lineWidth = 2
        ctx.stroke()
      }

      // Update and draw particles
      particlesRef.current.forEach((p) => {
        const dx = mx - p.x
        const dy = my - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        // Mouse interaction
        if (dist < MOUSE_RADIUS) {
          const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS
          const angle = Math.atan2(dy, dx)

          // Push away + slight attraction (elastic)
          const pushForce = force * 1.5
          p.vx -= Math.cos(angle) * pushForce
          p.vy -= Math.sin(angle) * pushForce

          // Size reaction
          p.targetSize = (BASE_SIZE + 1) * (1 + force * 0.8)
        } else {
          p.targetSize = p.size * 0.98 + BASE_SIZE * 0.02
        }

        // Click explosion
        if (clickRef.current.active && clickAge < 0.5) {
          const cdx = clickRef.current.x - p.x
          const cdy = clickRef.current.y - p.y
          const cdist = Math.sqrt(cdx * cdx + cdy * cdy)
          if (cdist < 250) {
            const cforce = (250 - cdist) / 250 * (1 - clickAge * 2)
            const cangle = Math.atan2(cdy, cdx)
            p.vx -= Math.cos(cangle) * cforce * 8
            p.vy -= Math.sin(cangle) * cforce * 8
          }
        }

        // Pulse
        p.pulsePhase += p.pulseSpeed
        const pulse = Math.sin(p.pulsePhase) * 0.15 + 1

        // Smooth size
        p.size += (p.targetSize * pulse - p.size) * 0.08

        // Movement
        p.x += p.vx
        p.y += p.vy

        // Return to base
        p.vx += (p.baseX - p.x) * 0.003
        p.vy += (p.baseY - p.y) * 0.003

        // Friction
        p.vx *= 0.97
        p.vy *= 0.97

        // Wrap
        if (p.x < -50) { p.x = width + 50; p.baseX = Math.random() * width }
        if (p.x > width + 50) { p.x = -50; p.baseX = Math.random() * width }
        if (p.y < -50) { p.y = height + 50; p.baseY = Math.random() * height }
        if (p.y > height + 50) { p.y = -50; p.baseY = Math.random() * height }

        // Draw particle with accent color
        const alphaBoost = dist < MOUSE_RADIUS ? 0.3 : 0
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2)
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(1, p.alpha + alphaBoost)})`)
        gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${(p.alpha + alphaBoost) * 0.3})`)
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2)
        ctx.fillStyle = gradient
        ctx.fill()
      })

      // Draw connections
      for (let i = 0; i < particlesRef.current.length; i++) {
        for (let j = i + 1; j < particlesRef.current.length; j++) {
          const p1 = particlesRef.current[i]
          const p2 = particlesRef.current[j]
          const dx = p1.x - p2.x
          const dy = p1.y - p2.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < CONNECTION_DIST) {
            const alpha = (CONNECTION_DIST - dist) / CONNECTION_DIST * 0.12

            // Connections near mouse are brighter
            const midX = (p1.x + p2.x) / 2
            const midY = (p1.y + p2.y) / 2
            const mouseDist = Math.sqrt((mx - midX) ** 2 + (my - midY) ** 2)
            const mouseBoost = mouseDist < MOUSE_RADIUS ? 0.15 * (1 - mouseDist / MOUSE_RADIUS) : 0

            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha + mouseBoost})`
            ctx.lineWidth = 0.5 + mouseBoost * 2
            ctx.stroke()
          }
        }

        // Connect to mouse if close
        const p = particlesRef.current[i]
        const mouseDist = Math.sqrt((mx - p.x) ** 2 + (my - p.y) ** 2)
        if (mouseDist < MOUSE_RADIUS * 0.7 && mouseDist > 20) {
          const alpha = (MOUSE_RADIUS * 0.7 - mouseDist) / (MOUSE_RADIUS * 0.7) * 0.2
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mx, my)
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
          ctx.lineWidth = 0.8
          ctx.stroke()
        }
      }

      animationRef.current = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseleave', handleMouseLeave)
      window.removeEventListener('click', handleClick)
      observer.disconnect()
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      className="particle-background"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.5,
      }}
    />
  )
}
