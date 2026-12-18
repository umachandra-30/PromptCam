import { useCallback, useEffect, useRef, useState } from 'react'

const PREFERRED_MIME_TYPES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=h264,opus',
  'video/webm',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
]

function getSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  if (typeof MediaRecorder.isTypeSupported !== 'function') return ''
  for (const type of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type
    }
  }
  return ''
}

function mapMediaError(err) {
  if (!err) return 'An unknown camera or microphone error occurred.'
  const name = err.name || ''
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Camera and microphone access was denied. Please allow permissions in your browser settings and try again.'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera or microphone was found on this device.'
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your camera or microphone is already in use by another application.'
    case 'OverconstrainedError':
      return 'The selected camera or microphone does not support the requested configuration.'
    case 'SecurityError':
      return 'Camera and microphone access requires a secure HTTPS connection (or localhost).'
    default:
      return err.message || 'Unable to access camera or microphone.'
  }
}

/**
 * Custom hook encapsulating MediaDevices webcam/mic access and MediaRecorder API
 * with front/rear camera switching, independent output mirroring via offscreen canvas,
 * WebM/MP4 support (Android Chrome, iOS Safari, Desktop), pause/resume, timer, and cleanup.
 */
export function useMediaRecorder() {
  const [stream, setStream] = useState(null)
  const [cameraStatus, setCameraStatus] = useState('idle') // 'idle' | 'requesting' | 'ready' | 'error'
  const [cameraError, setCameraError] = useState(null)
  const [facingMode, setFacingMode] = useState('user') // 'user' (front) | 'environment' (rear)

  const [recordingState, setRecordingState] = useState('idle') // 'idle' | 'recording' | 'paused' | 'stopped'
  const [recordingError, setRecordingError] = useState(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const [recordedBlob, setRecordedBlob] = useState(null)
  const [recordedUrl, setRecordedUrl] = useState(null)
  const [mimeType, setMimeType] = useState('')

  const [videoDevices, setVideoDevices] = useState([])
  const [audioDevices, setAudioDevices] = useState([])
  const [selectedVideoId, setSelectedVideoId] = useState('')
  const [selectedAudioId, setSelectedAudioId] = useState('')
  const [isMicMuted, setIsMicMuted] = useState(false)

  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const recordedUrlRef = useRef(null)
  const mirrorCleanupRef = useRef(null)

  const isSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    stopTimer()
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
  }, [stopTimer])

  const stopStreamTracks = useCallback((targetStream) => {
    if (!targetStream) return
    targetStream.getTracks().forEach((track) => {
      try {
        track.stop()
      } catch {
        // Ignore already-stopped tracks
      }
    })
  }, [])

  const cleanupMirrorPipeline = useCallback(() => {
    if (mirrorCleanupRef.current) {
      mirrorCleanupRef.current()
      mirrorCleanupRef.current = null
    }
  }, [])

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      setVideoDevices(devices.filter((d) => d.kind === 'videoinput'))
      setAudioDevices(devices.filter((d) => d.kind === 'audioinput'))
    } catch {
      // Device enumeration is optional
    }
  }, [])

  const initCamera = useCallback(
    async ({
      videoId = selectedVideoId,
      audioId = selectedAudioId,
      facing = facingMode,
    } = {}) => {
      if (!isSupported) {
        setCameraStatus('error')
        setCameraError(
          'Your browser does not support MediaDevices or MediaRecorder. On iOS, please use Safari 14.5+ over HTTPS.'
        )
        return null
      }

      setCameraStatus('requesting')
      setCameraError(null)

      if (streamRef.current) {
        stopStreamTracks(streamRef.current)
        streamRef.current = null
        setStream(null)
      }

      const videoConstraint = videoId
        ? { deviceId: { exact: videoId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { ideal: facing } }

      const audioConstraint = audioId
        ? { deviceId: { exact: audioId }, echoCancellation: true, noiseSuppression: true }
        : { echoCancellation: true, noiseSuppression: true }

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: audioConstraint,
        })
        streamRef.current = mediaStream
        setStream(mediaStream)
        setCameraStatus('ready')

        mediaStream.getAudioTracks().forEach((t) => {
          t.enabled = !isMicMuted
        })

        await refreshDevices()
        return mediaStream
      } catch (err) {
        // Fallback to basic constraints if ideal/exact constraints fail on mobile hardware
        if (err.name === 'OverconstrainedError' || err.name === 'NotFoundError') {
          try {
            const fallbackStream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: facing },
              audio: true,
            })
            streamRef.current = fallbackStream
            setStream(fallbackStream)
            setCameraStatus('ready')
            await refreshDevices()
            return fallbackStream
          } catch (fallbackErr) {
            setCameraStatus('error')
            setCameraError(mapMediaError(fallbackErr))
            return null
          }
        }

        setCameraStatus('error')
        setCameraError(mapMediaError(err))
        return null
      }
    },
    [facingMode, isMicMuted, isSupported, refreshDevices, selectedAudioId, selectedVideoId, stopStreamTracks]
  )

  const switchCameraFacing = useCallback(async () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user'
    setFacingMode(nextFacing)
    setSelectedVideoId('')
    return initCamera({ videoId: '', audioId: selectedAudioId, facing: nextFacing })
  }, [facingMode, initCamera, selectedAudioId])

  const stopCamera = useCallback(() => {
    stopTimer()
    cleanupMirrorPipeline()
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop()
      } catch {
        // Ignore
      }
    }
    stopStreamTracks(streamRef.current)
    streamRef.current = null
    setStream(null)
    setCameraStatus('idle')
  }, [cleanupMirrorPipeline, stopStreamTracks, stopTimer])

  const toggleMicMute = useCallback(() => {
    setIsMicMuted((prev) => {
      const next = !prev
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next
        })
      }
      return next
    })
  }, [])

  const clearRecording = useCallback(() => {
    if (recordedUrlRef.current) {
      URL.revokeObjectURL(recordedUrlRef.current)
      recordedUrlRef.current = null
    }
    setRecordedUrl(null)
    setRecordedBlob(null)
    setElapsedSeconds(0)
    setRecordingError(null)
    setRecordingState('idle')
  }, [])

  /**
   * Creates an offscreen canvas stream that mirrors the video horizontally
   * when mirrorOutput is enabled, without affecting the live preview or text.
   */
  const createMirroredStream = useCallback(async (sourceStream) => {
    const videoTrack = sourceStream.getVideoTracks()[0]
    if (!videoTrack || typeof document === 'undefined') return sourceStream

    const settings = videoTrack.getSettings?.() || {}
    const width = settings.width || 1280
    const height = settings.height || 720

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx || typeof canvas.captureStream !== 'function') {
      return sourceStream
    }

    const hiddenVideo = document.createElement('video')
    hiddenVideo.srcObject = sourceStream
    hiddenVideo.muted = true
    hiddenVideo.playsInline = true
    await hiddenVideo.play().catch(() => {})

    let rafId = null
    const drawFrame = () => {
      if (hiddenVideo.readyState >= 2) {
        if (hiddenVideo.videoWidth && hiddenVideo.videoHeight) {
          if (canvas.width !== hiddenVideo.videoWidth || canvas.height !== hiddenVideo.videoHeight) {
            canvas.width = hiddenVideo.videoWidth
            canvas.height = hiddenVideo.videoHeight
          }
        }
        ctx.save()
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height)
        ctx.restore()
      }
      rafId = requestAnimationFrame(drawFrame)
    }
    rafId = requestAnimationFrame(drawFrame)

    const canvasStream = canvas.captureStream(30)
    sourceStream.getAudioTracks().forEach((track) => {
      canvasStream.addTrack(track)
    })

    mirrorCleanupRef.current = () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      hiddenVideo.pause()
      hiddenVideo.srcObject = null
      canvasStream.getVideoTracks().forEach((t) => {
        try {
          t.stop()
        } catch {
          // Ignore
        }
      })
    }

    return canvasStream
  }, [])

  const startRecording = useCallback(
    async ({ mirrorOutput = false } = {}) => {
      setRecordingError(null)
      cleanupMirrorPipeline()

      let activeStream = streamRef.current
      if (!activeStream || activeStream.getTracks().every((t) => t.readyState === 'ended')) {
        activeStream = await initCamera()
      }

      if (!activeStream) {
        setRecordingError('Cannot start recording without an active camera/microphone stream.')
        return false
      }

      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current)
        recordedUrlRef.current = null
        setRecordedUrl(null)
        setRecordedBlob(null)
      }

      let recordStream = activeStream
      if (mirrorOutput) {
        recordStream = await createMirroredStream(activeStream)
      }

      const supportedType = getSupportedMimeType()
      setMimeType(supportedType || 'video/webm')
      chunksRef.current = []

      try {
        const options = supportedType ? { mimeType: supportedType } : undefined
        const recorder = new MediaRecorder(recordStream, options)
        recorderRef.current = recorder

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data)
          }
        }

        recorder.onerror = (event) => {
          stopTimer()
          cleanupMirrorPipeline()
          const msg = event?.error?.message || 'An error occurred while recording video.'
          setRecordingError(msg)
          setRecordingState('idle')
        }

        recorder.onstop = () => {
          stopTimer()
          cleanupMirrorPipeline()
          const finalMime = recorder.mimeType || supportedType || 'video/webm'
          const blob = new Blob(chunksRef.current, { type: finalMime })
          chunksRef.current = []

          if (blob.size === 0) {
            setRecordingError('Recording produced an empty file. Please try again.')
            setRecordingState('idle')
            return
          }

          const url = URL.createObjectURL(blob)
          recordedUrlRef.current = url
          setMimeType(finalMime)
          setRecordedBlob(blob)
          setRecordedUrl(url)
          setRecordingState('stopped')
        }

        // iOS Safari MP4 MediaRecorder works most reliably without small timeslices
        if ((supportedType || '').includes('mp4')) {
          recorder.start()
        } else {
          recorder.start(250)
        }
        setElapsedSeconds(0)
        setRecordingState('recording')
        startTimer()
        return true
      } catch (err) {
        cleanupMirrorPipeline()
        setRecordingError(err?.message || 'Failed to initialize MediaRecorder.')
        setRecordingState('idle')
        return false
      }
    },
    [cleanupMirrorPipeline, createMirroredStream, initCamera, startTimer, stopTimer]
  )

  const pauseRecording = useCallback(() => {
    const recorder = recorderRef.current
    if (recorder && recorder.state === 'recording') {
      try {
        recorder.pause()
        stopTimer()
        setRecordingState('paused')
      } catch (err) {
        setRecordingError(err?.message || 'Unable to pause recording.')
      }
    }
  }, [stopTimer])

  const resumeRecording = useCallback(() => {
    const recorder = recorderRef.current
    if (recorder && recorder.state === 'paused') {
      try {
        recorder.resume()
        startTimer()
        setRecordingState('recording')
      } catch (err) {
        setRecordingError(err?.message || 'Unable to resume recording.')
      }
    }
  }, [startTimer])

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current
    stopTimer()
    if (recorder && (recorder.state === 'recording' || recorder.state === 'paused')) {
      try {
        recorder.stop()
      } catch (err) {
        cleanupMirrorPipeline()
        setRecordingError(err?.message || 'Unable to stop recording.')
        setRecordingState('idle')
      }
    }
  }, [cleanupMirrorPipeline, stopTimer])

  useEffect(() => {
    return () => {
      stopTimer()
      cleanupMirrorPipeline()
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // Ignore
        }
      }
      stopStreamTracks(streamRef.current)
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current)
      }
    }
  }, [cleanupMirrorPipeline, stopStreamTracks, stopTimer])

  return {
    isSupported,
    stream,
    cameraStatus,
    cameraError,
    facingMode,
    switchCameraFacing,
    recordingState,
    recordingError,
    elapsedSeconds,
    recordedBlob,
    recordedUrl,
    mimeType,
    videoDevices,
    audioDevices,
    selectedVideoId,
    setSelectedVideoId,
    selectedAudioId,
    setSelectedAudioId,
    isMicMuted,
    toggleMicMute,
    initCamera,
    stopCamera,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    clearRecording,
  }
}
