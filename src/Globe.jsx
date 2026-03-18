import { useEffect, useRef, useCallback } from 'react'
import createGlobe from 'cobe'

const MARKER_DECAY_MS = 8000

export default function Globe({ plays }) {
  const canvasRef = useRef(null)
  const markersRef = useRef([])
  const phiRef = useRef(0.3)
  const thetaRef = useRef(0.15)
  const pointerDown = useRef(false)
  const pointerX = useRef(0)
  const pointerY = useRef(0)
  const dragVelocityX = useRef(0)
  const dragVelocityY = useRef(0)
  const globeRef = useRef(null)
  const rafRef = useRef(null)

  // Add new plays as markers
  useEffect(() => {
    if (!plays.length) return
    const now = Date.now()
    const newMarkers = plays.map(p => ({
      location: [p.lat, p.lng],
      size: 0.06 + Math.random() * 0.04,
      addedAt: now,
    }))
    markersRef.current = [...markersRef.current, ...newMarkers]
  }, [plays])

  const onPointerDown = useCallback((e) => {
    pointerDown.current = true
    pointerX.current = e.clientX
    pointerY.current = e.clientY
  }, [])

  const onPointerUp = useCallback(() => {
    pointerDown.current = false
  }, [])

  const onPointerMove = useCallback((e) => {
    if (pointerDown.current) {
      const dx = e.clientX - pointerX.current
      const dy = e.clientY - pointerY.current
      pointerX.current = e.clientX
      pointerY.current = e.clientY
      dragVelocityX.current = dx * 0.008
      dragVelocityY.current = dy * 0.008
      phiRef.current += dragVelocityX.current
      thetaRef.current = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, thetaRef.current + dragVelocityY.current))
    }
  }, [])

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    let width = canvas.offsetWidth
    const dpr = window.devicePixelRatio || 1

    globeRef.current = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: width * dpr,
      height: width * dpr,
      phi: 0,
      theta: 0.15,
      dark: 1,
      diffuse: 1.5,
      mapSamples: 20000,
      mapBrightness: 2.5,
      baseColor: [0.15, 0.15, 0.2],
      markerColor: [0.8, 0.4, 1.0],
      glowColor: [0.12, 0.08, 0.2],
      markers: [],
    })

    // Animation loop using update()
    function animate() {
      const now = Date.now()

      // Decay old markers
      markersRef.current = markersRef.current.filter(
        m => now - m.addedAt < MARKER_DECAY_MS
      )

      // Animate marker sizes based on age
      const markers = markersRef.current.map(m => {
        const age = now - m.addedAt
        const progress = age / MARKER_DECAY_MS
        const scale = progress < 0.15
          ? (progress / 0.15)
          : 1 - ((progress - 0.15) / 0.85)
        return {
          location: m.location,
          size: m.size * Math.max(0, scale),
        }
      })

      // Gentle idle drift + drag momentum
      if (pointerDown.current) {
        dragVelocityX.current *= 0.8
        dragVelocityY.current *= 0.8
      } else {
        dragVelocityX.current *= 0.95
        dragVelocityY.current *= 0.95
        phiRef.current += dragVelocityX.current + 0.002
        thetaRef.current = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, thetaRef.current + dragVelocityY.current))
      }

      globeRef.current?.update({
        phi: phiRef.current,
        theta: thetaRef.current,
        markers,
      })

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)

    const onResize = () => {
      width = canvas.offsetWidth
      canvas.width = width * dpr
      canvas.height = width * dpr
      globeRef.current?.update({
        width: width * dpr,
        height: width * dpr,
      })
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafRef.current)
      globeRef.current?.destroy()
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerOut={onPointerUp}
      onPointerMove={onPointerMove}
      style={{
        width: '100%',
        maxWidth: 700,
        aspectRatio: '1',
        cursor: 'grab',
        contain: 'layout paint size',
      }}
    />
  )
}
