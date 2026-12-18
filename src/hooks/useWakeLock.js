import { useEffect, useRef } from 'react'

/**
 * Prevents the device screen from sleeping while `active` is true
 * using the Screen Wake Lock API where supported (Android Chrome, iOS Safari 16.4+, Desktop).
 */
export function useWakeLock(active) {
  const wakeLockRef = useRef(null)

  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {})
        wakeLockRef.current = null
      }
      return
    }

    let cancelled = false

    const acquire = async () => {
      try {
        if (document.visibilityState !== 'visible' || cancelled) return
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          lock.release().catch(() => {})
          return
        }
        wakeLockRef.current = lock
        lock.addEventListener('release', () => {
          if (wakeLockRef.current === lock) {
            wakeLockRef.current = null
          }
        })
      } catch {
        // Wake Lock may fail on low battery or unsupported browsers — fail silently
      }
    }

    acquire()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && active && !wakeLockRef.current) {
        acquire()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {})
        wakeLockRef.current = null
      }
    }
  }, [active])
}
