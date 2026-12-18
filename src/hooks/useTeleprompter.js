import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Custom hook for smooth, frame-rate independent teleprompter scrolling
 * using requestAnimationFrame, with 3-2-1-Start countdown and auto-stop at end.
 */
export function useTeleprompter({ initialSpeed = 60 } = {}) {
  const containerRef = useRef(null)

  const [status, setStatus] = useState('idle') // 'idle' | 'countdown' | 'scrolling' | 'paused' | 'finished'
  const [speed, setSpeed] = useState(initialSpeed) // pixels per second (20..240)
  const [countdownValue, setCountdownValue] = useState(null) // 3 | 2 | 1 | 'Start' | null
  const [progress, setProgress] = useState(0) // 0..100

  // Refs for rAF loop so speed/status changes apply immediately without restarting loop
  const statusRef = useRef(status)
  const speedRef = useRef(speed)
  const rafIdRef = useRef(null)
  const lastFrameTimeRef = useRef(null)
  const scrollOffsetRef = useRef(0)
  const countdownTimerRef = useRef(null)
  const onCountdownCompleteRef = useRef(null)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    speedRef.current = speed
  }, [speed])

  const cancelAnimation = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    lastFrameTimeRef.current = null
  }, [])

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      clearTimeout(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
  }, [])

  const updateProgress = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll <= 0) {
      setProgress(0)
      return
    }
    const pct = Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100))
    setProgress(pct)
  }, [])

  const tick = useCallback(
    (now) => {
      if (statusRef.current !== 'scrolling') {
        cancelAnimation()
        return
      }

      const el = containerRef.current
      if (!el) {
        cancelAnimation()
        return
      }

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now
      }

      const deltaSeconds = Math.min((now - lastFrameTimeRef.current) / 1000, 0.1)
      lastFrameTimeRef.current = now

      const maxScroll = el.scrollHeight - el.clientHeight
      if (maxScroll <= 0) {
        setStatus('finished')
        setProgress(100)
        cancelAnimation()
        return
      }

      scrollOffsetRef.current += speedRef.current * deltaSeconds

      if (scrollOffsetRef.current >= maxScroll) {
        scrollOffsetRef.current = maxScroll
        el.scrollTop = maxScroll
        setProgress(100)
        setStatus('finished')
        cancelAnimation()
        return
      }

      el.scrollTop = scrollOffsetRef.current
      setProgress((scrollOffsetRef.current / maxScroll) * 100)

      rafIdRef.current = requestAnimationFrame(tick)
    },
    [cancelAnimation]
  )

  const beginScrollingLoop = useCallback(() => {
    const el = containerRef.current
    if (el) {
      // If already at the very end, restart from top
      const maxScroll = el.scrollHeight - el.clientHeight
      if (maxScroll > 0 && el.scrollTop >= maxScroll - 1) {
        el.scrollTop = 0
        scrollOffsetRef.current = 0
        setProgress(0)
      } else {
        scrollOffsetRef.current = el.scrollTop
      }
    }
    statusRef.current = 'scrolling'
    setStatus('scrolling')
    lastFrameTimeRef.current = null
    cancelAnimation()
    rafIdRef.current = requestAnimationFrame(tick)
  }, [cancelAnimation, tick])

  const start = useCallback(
    ({ withCountdown = true, onScrollingStart = null } = {}) => {
      clearCountdownTimer()
      cancelAnimation()
      onCountdownCompleteRef.current = onScrollingStart

      if (!withCountdown) {
        setCountdownValue(null)
        beginScrollingLoop()
        if (typeof onScrollingStart === 'function') {
          onScrollingStart()
        }
        return
      }

      statusRef.current = 'countdown'
      setStatus('countdown')
      const steps = [3, 2, 1, 'Start']
      let index = 0

      const runStep = () => {
        if (statusRef.current !== 'countdown') return
        const current = steps[index]
        setCountdownValue(current)

        if (current === 'Start') {
          // Brief "Start" flash then begin scrolling & trigger synced callback
          countdownTimerRef.current = setTimeout(() => {
            if (statusRef.current !== 'countdown') return
            setCountdownValue(null)
            beginScrollingLoop()
            const cb = onCountdownCompleteRef.current
            onCountdownCompleteRef.current = null
            if (typeof cb === 'function') {
              cb()
            }
          }, 550)
        } else {
          index += 1
          countdownTimerRef.current = setTimeout(runStep, 850)
        }
      }

      runStep()
    },
    [beginScrollingLoop, cancelAnimation, clearCountdownTimer]
  )

  const pause = useCallback(() => {
    clearCountdownTimer()
    setCountdownValue(null)
    cancelAnimation()
    onCountdownCompleteRef.current = null
    statusRef.current = 'paused'
    setStatus('paused')
  }, [cancelAnimation, clearCountdownTimer])

  const resume = useCallback(() => {
    if (statusRef.current === 'paused' || statusRef.current === 'idle') {
      beginScrollingLoop()
    }
  }, [beginScrollingLoop])

  const reset = useCallback(() => {
    clearCountdownTimer()
    cancelAnimation()
    onCountdownCompleteRef.current = null
    setCountdownValue(null)
    statusRef.current = 'idle'
    setStatus('idle')
    scrollOffsetRef.current = 0
    if (containerRef.current) {
      containerRef.current.scrollTop = 0
    }
    setProgress(0)
  }, [cancelAnimation, clearCountdownTimer])

  const syncManualScroll = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    scrollOffsetRef.current = el.scrollTop
    updateProgress()
  }, [updateProgress])

  const jumpToProgress = useCallback(
    (pct) => {
      const el = containerRef.current
      if (!el) return
      const clamped = Math.min(100, Math.max(0, pct))
      const maxScroll = el.scrollHeight - el.clientHeight
      const target = (clamped / 100) * Math.max(0, maxScroll)
      el.scrollTop = target
      scrollOffsetRef.current = target
      setProgress(clamped)
      if (statusRef.current === 'finished' && clamped < 99) {
        statusRef.current = 'paused'
        setStatus('paused')
      }
    },
    []
  )

  useEffect(() => {
    return () => {
      clearCountdownTimer()
      cancelAnimation()
    }
  }, [cancelAnimation, clearCountdownTimer])

  return {
    containerRef,
    status,
    speed,
    setSpeed,
    countdownValue,
    progress,
    start,
    pause,
    resume,
    reset,
    syncManualScroll,
    jumpToProgress,
    updateProgress,
  }
}
