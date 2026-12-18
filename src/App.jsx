import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Clapperboard,
  Download,
  FileText,
  Keyboard,
  MonitorPlay,
  Video,
  WifiOff,
} from 'lucide-react'
import { useTeleprompter } from './hooks/useTeleprompter'
import { useMediaRecorder } from './hooks/useMediaRecorder'
import { useWakeLock } from './hooks/useWakeLock'
import { usePWAInstall } from './hooks/usePWAInstall'
import {
  deleteScript,
  getAllScripts,
  getSetting,
  saveScript,
  setSetting,
} from './utils/db'
import { SAMPLE_SCRIPTS, formatDuration } from './utils/formatters'
import { ScriptEditor } from './components/ScriptEditor'
import { TeleprompterView } from './components/TeleprompterView'
import { ControlBar } from './components/ControlBar'
import { RecordingSection } from './components/RecordingSection'
import { ShortcutsModal } from './components/ShortcutsModal'
import { InstallModal } from './components/InstallModal'

function readStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw !== null ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [script, setScript] = useState(() => readStored('promptcam_script', SAMPLE_SCRIPTS[0].content))
  const [fontSize, setFontSize] = useState(() =>
    readStored('promptcam_fontSize', typeof window !== 'undefined' && window.innerWidth < 640 ? 30 : 42)
  )
  // Three independent mirror settings: text, live camera preview, and final recorded output
  const [isTextMirrored, setIsTextMirrored] = useState(() => readStored('promptcam_mirror_text', false))
  const [isPreviewMirrored, setIsPreviewMirrored] = useState(() => readStored('promptcam_mirror_preview', true))
  const [isOutputMirrored, setIsOutputMirrored] = useState(() => readStored('promptcam_mirror_output', false))
  const [textPosition, setTextPosition] = useState(() =>
    readStored(
      'promptcam_textPosition',
      typeof window !== 'undefined' && window.innerWidth < 640 ? 'top' : 'center'
    )
  )
  const [savedScripts, setSavedScripts] = useState([])
  const [showWebcamOverlay, setShowWebcamOverlay] = useState(false)
  const [overlayDim, setOverlayDim] = useState(65)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [mobileTab, setMobileTab] = useState('teleprompter') // 'editor' | 'teleprompter' | 'recording'

  const stageRef = useRef(null)

  const teleprompter = useTeleprompter({ initialSpeed: readStored('promptcam_speed', 64) })
  const recorder = useMediaRecorder()
  const pwa = usePWAInstall()

  // Prevent screen sleep while scrolling or recording
  useWakeLock(teleprompter.status === 'scrolling' || recorder.recordingState === 'recording')

  // Load saved scripts & settings from IndexedDB on startup (offline-ready)
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const [scriptsList, storedTextPos] = await Promise.all([
        getAllScripts(),
        getSetting('textPosition', null),
      ])
      if (!mounted) return
      setSavedScripts(scriptsList)
      if (storedTextPos) setTextPosition(storedTextPos)
    })()
    return () => {
      mounted = false
    }
  }, [])

  // Persist script and user preferences across orientation changes, reloads & offline sessions
  useEffect(() => {
    try {
      localStorage.setItem('promptcam_script', JSON.stringify(script))
      localStorage.setItem('promptcam_fontSize', JSON.stringify(fontSize))
      localStorage.setItem('promptcam_speed', JSON.stringify(teleprompter.speed))
      localStorage.setItem('promptcam_mirror_text', JSON.stringify(isTextMirrored))
      localStorage.setItem('promptcam_mirror_preview', JSON.stringify(isPreviewMirrored))
      localStorage.setItem('promptcam_mirror_output', JSON.stringify(isOutputMirrored))
      localStorage.setItem('promptcam_textPosition', JSON.stringify(textPosition))
    } catch {
      // Ignore storage quota errors
    }
    setSetting('textPosition', textPosition)
    setSetting('currentScript', script)
  }, [
    script,
    fontSize,
    teleprompter.speed,
    isTextMirrored,
    isPreviewMirrored,
    isOutputMirrored,
    textPosition,
  ])

  const handleSaveScriptToLibrary = useCallback(async (title, content) => {
    const id = `script-${Date.now()}`
    await saveScript({ id, title, content })
    const updated = await getAllScripts()
    setSavedScripts(updated)
  }, [])

  const handleLoadSavedScript = useCallback((item) => {
    setScript(item.content)
  }, [])

  const handleDeleteSavedScript = useCallback(async (id) => {
    await deleteScript(id)
    const updated = await getAllScripts()
    setSavedScripts(updated)
  }, [])

  const handleCycleTextPosition = useCallback(() => {
    setTextPosition((prev) => (prev === 'top' ? 'center' : prev === 'center' ? 'lower' : 'top'))
  }, [])

  // Sync fullscreen state with browser Fullscreen API (handles Esc key)
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        if (stageRef.current?.requestFullscreen) {
          await stageRef.current.requestFullscreen()
          setIsFullscreen(true)
        } else {
          // Fallback for mobile browsers (e.g. iOS Safari) without Element.requestFullscreen
          setIsFullscreen((prev) => !prev)
        }
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch {
      // Fallback to CSS fullscreen if native Fullscreen API is blocked
      setIsFullscreen((prev) => !prev)
    }
  }, [])

  const handleStartScroll = useCallback(() => {
    if (!script.trim()) return
    teleprompter.start({ withCountdown: true })
  }, [script, teleprompter])

  const handleStartSynced = useCallback(async () => {
    if (!script.trim()) return
    // Ensure camera is ready before starting countdown so recording starts seamlessly
    let activeStream = recorder.stream
    if (!activeStream || recorder.cameraStatus !== 'ready') {
      activeStream = await recorder.initCamera()
    }
    if (!activeStream) return

    teleprompter.start({
      withCountdown: true,
      onScrollingStart: () => {
        recorder.startRecording({ mirrorOutput: isOutputMirrored })
      },
    })
  }, [isOutputMirrored, recorder, script, teleprompter])

  const handleStartManualRecording = useCallback(() => {
    recorder.startRecording({ mirrorOutput: isOutputMirrored })
  }, [isOutputMirrored, recorder])

  const handleToggleRecording = useCallback(() => {
    if (recorder.recordingState === 'recording' || recorder.recordingState === 'paused') {
      recorder.stopRecording()
    } else {
      handleStartManualRecording()
    }
  }, [handleStartManualRecording, recorder])

  // Keyboard shortcuts (ignored while typing in editor or select/text inputs)
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target
      const tag = target?.tagName?.toLowerCase()
      const isTextInput =
        tag === 'textarea' ||
        tag === 'select' ||
        (tag === 'input' && target?.type !== 'range') ||
        target?.isContentEditable

      if (isTextInput) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (teleprompter.status === 'scrolling') {
          teleprompter.pause()
        } else if (teleprompter.status === 'paused') {
          teleprompter.resume()
        } else if (teleprompter.status === 'idle' || teleprompter.status === 'finished') {
          handleStartScroll()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        teleprompter.reset()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        teleprompter.setSpeed((s) => Math.min(200, s + 6))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        teleprompter.setSpeed((s) => Math.max(20, s - 6))
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setFontSize((f) => Math.min(76, f + 2))
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        setFontSize((f) => Math.max(24, f - 2))
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault()
        handleToggleRecording()
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        setIsTextMirrored((m) => !m)
      } else if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleStartScroll, handleToggleRecording, isFullscreen, teleprompter, toggleFullscreen])

  const isRecActive =
    recorder.recordingState === 'recording' || recorder.recordingState === 'paused'
  const isInsecureMobile =
    typeof window !== 'undefined' && window.isSecureContext === false

  return (
    <div className="min-h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 pb-[env(safe-area-inset-bottom)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-12 sm:h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/60">
              <Clapperboard className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-zinc-100 leading-none">
                PromptCam
              </h1>
              <p className="text-[11px] text-zinc-400 hidden sm:block mt-0.5">
                Teleprompter &amp; Integrated Video Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {!pwa.isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" />
                <span>Offline</span>
              </span>
            )}

            {isRecActive && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono font-semibold">
                <span
                  className={`w-2 h-2 rounded-full bg-rose-500 ${
                    recorder.recordingState === 'recording' ? 'animate-pulse' : ''
                  }`}
                />
                <span>{formatDuration(recorder.elapsedSeconds)}</span>
              </div>
            )}

            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={pwa.promptInstall}
                title="Install PromptCam as an app"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowShortcuts(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Section Switcher */}
        <div className="lg:hidden border-t border-zinc-800/70 px-4 py-2 flex items-center gap-1.5 bg-zinc-900/60">
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition ${
              mobileTab === 'editor'
                ? 'bg-indigo-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Script
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('teleprompter')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition ${
              mobileTab === 'teleprompter'
                ? 'bg-indigo-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70'
            }`}
          >
            <MonitorPlay className="w-3.5 h-3.5" /> Teleprompter
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('recording')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition ${
              mobileTab === 'recording'
                ? 'bg-indigo-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Camera{recorder.recordedUrl ? ' • 1' : ''}
          </button>
        </div>
      </header>

      {/* Main Studio Dashboard */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-2.5 sm:py-5 flex flex-col gap-2.5 sm:gap-4 min-h-0">
        {isInsecureMobile && (
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs">
            Camera &amp; microphone access requires <strong>HTTPS</strong> on mobile browsers. Open this app via HTTPS or localhost.
          </div>
        )}

        {/* Mobile notification banner when a recording finishes while on another tab */}
        {recorder.recordedUrl && mobileTab !== 'recording' && (
          <button
            type="button"
            onClick={() => setMobileTab('recording')}
            className="lg:hidden w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-xs font-semibold text-indigo-200"
          >
            <span>Recording ready! Tap to preview &amp; download</span>
            <span className="underline">View</span>
          </button>
        )}

        {/* Control Bar (top on desktop, bottom thumb-dock on mobile) */}
        <div className="order-2 lg:order-1">
          <ControlBar
          scrollStatus={teleprompter.status}
          speed={teleprompter.speed}
          onSpeedChange={teleprompter.setSpeed}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          onStartScroll={handleStartScroll}
          onStartSynced={handleStartSynced}
          onPauseScroll={teleprompter.pause}
          onResumeScroll={teleprompter.resume}
          onResetScroll={teleprompter.reset}
          recordingState={recorder.recordingState}
          elapsedSeconds={recorder.elapsedSeconds}
          onStartRecording={handleStartManualRecording}
          onPauseRecording={recorder.pauseRecording}
          onResumeRecording={recorder.resumeRecording}
          onStopRecording={recorder.stopRecording}
          hasScript={Boolean(script.trim())}
          cameraReady={recorder.cameraStatus === 'ready'}
        />
        </div>

        {/* 3-Section Workspace Grid */}
        <div className="order-1 lg:order-2 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-0">
          {/* Section 1: Script Editor */}
          <div
            className={`lg:col-span-3 flex flex-col min-h-[380px] lg:h-[calc(100vh-215px)] ${
              mobileTab === 'editor' ? 'block' : 'hidden lg:flex'
            }`}
          >
            <ScriptEditor
              script={script}
              onChange={setScript}
              scrollSpeed={teleprompter.speed}
              savedScripts={savedScripts}
              onSaveScript={handleSaveScriptToLibrary}
              onLoadSavedScript={handleLoadSavedScript}
              onDeleteSavedScript={handleDeleteSavedScript}
            />
          </div>

          {/* Section 2: Teleprompter Screen */}
          <div
            className={`lg:col-span-6 flex flex-col min-h-[220px] sm:min-h-[340px] lg:h-[calc(100vh-215px)] ${
              mobileTab === 'teleprompter' ? 'flex flex-1' : 'hidden lg:flex'
            }`}
          >
            <TeleprompterView
              script={script}
              containerRef={teleprompter.containerRef}
              status={teleprompter.status}
              speed={teleprompter.speed}
              onSpeedChange={teleprompter.setSpeed}
              fontSize={fontSize}
              onFontSizeChange={setFontSize}
              countdownValue={teleprompter.countdownValue}
              progress={teleprompter.progress}
              onSyncManualScroll={teleprompter.syncManualScroll}
              onJumpToProgress={teleprompter.jumpToProgress}
              isTextMirrored={isTextMirrored}
              onToggleTextMirror={() => setIsTextMirrored((m) => !m)}
              textPosition={textPosition}
              onCycleTextPosition={handleCycleTextPosition}
              isPreviewMirrored={isPreviewMirrored}
              showWebcamOverlay={showWebcamOverlay}
              onToggleWebcamOverlay={() => {
                if (!showWebcamOverlay && recorder.cameraStatus !== 'ready') {
                  recorder.initCamera()
                }
                setShowWebcamOverlay((v) => !v)
              }}
              overlayDim={overlayDim}
              onOverlayDimChange={setOverlayDim}
              stream={recorder.stream}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              stageRef={stageRef}
              onStartScroll={handleStartScroll}
              onStartSynced={handleStartSynced}
              onPauseScroll={teleprompter.pause}
              onResumeScroll={teleprompter.resume}
              onResetScroll={teleprompter.reset}
              recordingState={recorder.recordingState}
              elapsedSeconds={recorder.elapsedSeconds}
              onStartRecording={handleStartManualRecording}
              onPauseRecording={recorder.pauseRecording}
              onResumeRecording={recorder.resumeRecording}
              onStopRecording={recorder.stopRecording}
            />
          </div>

          {/* Section 3: Recording & Output */}
          <div
            className={`lg:col-span-3 flex flex-col lg:h-[calc(100vh-215px)] lg:overflow-y-auto ${
              mobileTab === 'recording' ? 'block' : 'hidden lg:flex'
            }`}
          >
            <RecordingSection
              isSupported={recorder.isSupported}
              stream={recorder.stream}
              cameraStatus={recorder.cameraStatus}
              cameraError={recorder.cameraError}
              facingMode={recorder.facingMode}
              onSwitchCamera={recorder.switchCameraFacing}
              isPreviewMirrored={isPreviewMirrored}
              onTogglePreviewMirror={() => setIsPreviewMirrored((m) => !m)}
              isOutputMirrored={isOutputMirrored}
              onToggleOutputMirror={() => setIsOutputMirrored((m) => !m)}
              recordingState={recorder.recordingState}
              recordingError={recorder.recordingError}
              elapsedSeconds={recorder.elapsedSeconds}
              recordedBlob={recorder.recordedBlob}
              recordedUrl={recorder.recordedUrl}
              mimeType={recorder.mimeType}
              videoDevices={recorder.videoDevices}
              audioDevices={recorder.audioDevices}
              selectedVideoId={recorder.selectedVideoId}
              selectedAudioId={recorder.selectedAudioId}
              onSelectVideo={recorder.setSelectedVideoId}
              onSelectAudio={recorder.setSelectedAudioId}
              isMicMuted={recorder.isMicMuted}
              onToggleMicMute={recorder.toggleMicMute}
              onInitCamera={recorder.initCamera}
              onStopCamera={recorder.stopCamera}
              onClearRecording={recorder.clearRecording}
            />
          </div>
        </div>
      </main>

      <ShortcutsModal open={showShortcuts} onClose={() => setShowShortcuts(false)} />
      <InstallModal
        open={pwa.showIOSGuide}
        onClose={() => pwa.setShowIOSGuide(false)}
        isIOS={pwa.isIOS}
      />
    </div>
  )
}
