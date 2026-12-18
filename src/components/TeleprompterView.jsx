import { useEffect, useRef } from 'react'
import {
  AlignVerticalJustifyCenter,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Video,
  Square,
  SlidersHorizontal,
} from 'lucide-react'
import { formatDuration } from '../utils/formatters'

export function TeleprompterView({
  script,
  containerRef,
  status,
  speed,
  onSpeedChange,
  fontSize,
  onFontSizeChange,
  countdownValue,
  progress,
  onSyncManualScroll,
  onJumpToProgress,
  isTextMirrored,
  onToggleTextMirror,
  textPosition = 'top',
  onCycleTextPosition,
  isPreviewMirrored,
  showWebcamOverlay,
  onToggleWebcamOverlay,
  overlayDim,
  onOverlayDimChange,
  stream,
  isFullscreen,
  onToggleFullscreen,
  stageRef,
  // Controls for fullscreen floating bar & quick access
  onStartScroll,
  onStartSynced,
  onPauseScroll,
  onResumeScroll,
  onResetScroll,
  recordingState,
  elapsedSeconds,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
}) {
  const bgVideoRef = useRef(null)
  const pipVideoRef = useRef(null)
  const pointerStartRef = useRef(null)

  useEffect(() => {
    const videoEl = bgVideoRef.current
    if (!videoEl) return
    if (stream && showWebcamOverlay) {
      videoEl.srcObject = stream
      videoEl.play().catch(() => {})
    } else {
      videoEl.srcObject = null
    }
  }, [stream, showWebcamOverlay])

  useEffect(() => {
    const pipEl = pipVideoRef.current
    if (!pipEl) return
    if (stream && !showWebcamOverlay) {
      pipEl.srcObject = stream
      pipEl.play().catch(() => {})
    } else {
      pipEl.srcObject = null
    }
  }, [stream, showWebcamOverlay])

  const isScrolling = status === 'scrolling'
  const isCountdown = status === 'countdown'
  const isPaused = status === 'paused'
  const isFinished = status === 'finished'
  const isRecording = recordingState === 'recording'
  const isRecPaused = recordingState === 'paused'

  const paragraphs = script.trim() ? script.split(/\n/) : []

  const positionConfig = {
    top: { guideTop: '26%', paddingTop: '20vh', label: 'Top' },
    center: { guideTop: '50%', paddingTop: '42vh', label: 'Center' },
    lower: { guideTop: '66%', paddingTop: '56vh', label: 'Lower' },
  }[textPosition] || { guideTop: '26%', paddingTop: '20vh', label: 'Top' }

  return (
    <section
      ref={stageRef}
      aria-label="Teleprompter Screen"
      className={`relative flex flex-col bg-zinc-950 border border-zinc-800/90 overflow-hidden shadow-2xl transition-all ${
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none w-screen h-[100dvh] border-0'
          : 'rounded-2xl h-full min-h-[220px] sm:min-h-[340px] lg:min-h-[540px]'
      }`}
    >
      {/* Top Toolbar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Teleprompter
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
              isScrolling
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : isCountdown
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : isPaused
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : isFinished
                ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isScrolling
                  ? 'bg-emerald-400 animate-pulse'
                  : isCountdown
                  ? 'bg-amber-400 animate-ping'
                  : isPaused
                  ? 'bg-sky-400'
                  : isFinished
                  ? 'bg-indigo-400'
                  : 'bg-zinc-500'
              }`}
            />
            {isScrolling
              ? 'Scrolling'
              : isCountdown
              ? 'Starting...'
              : isPaused
              ? 'Paused'
              : isFinished
              ? 'Finished'
              : 'Ready'}
          </span>

          {(isRecording || isRecPaused) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              <span
                className={`w-2 h-2 rounded-full bg-rose-500 ${
                  isRecording ? 'animate-pulse' : ''
                }`}
              />
              {isRecPaused ? 'REC PAUSED' : 'REC'} {formatDuration(elapsedSeconds)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Webcam Overlay Toggle */}
          <button
            type="button"
            onClick={onToggleWebcamOverlay}
            title={
              showWebcamOverlay
                ? 'Hide camera behind teleprompter'
                : 'Show camera behind teleprompter for eye contact'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
              showWebcamOverlay
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-zinc-800/80 text-zinc-300 border-zinc-700/80 hover:bg-zinc-800'
            }`}
          >
            {showWebcamOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Cam Overlay</span>
          </button>

          {showWebcamOverlay && (
            <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-800/70 border border-zinc-700/60">
              <SlidersHorizontal className="w-3 h-3 text-zinc-400" />
              <input
                type="range"
                min={25}
                max={90}
                value={overlayDim}
                onChange={(e) => onOverlayDimChange(Number(e.target.value))}
                aria-label="Overlay dimness"
                title={`Background dim: ${overlayDim}%`}
                className="w-16 accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {/* Text Position Toggle (Keep text close to camera) */}
          {onCycleTextPosition && (
            <button
              type="button"
              onClick={onCycleTextPosition}
              title="Adjust reading position (Top keeps text near front camera)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800/80 text-zinc-300 border border-zinc-700/80 hover:bg-zinc-800 transition cursor-pointer"
            >
              <AlignVerticalJustifyCenter className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Pos:</span>
              <span>{positionConfig.label}</span>
            </button>
          )}

          {/* Mirror Text Toggle (Independent of Camera Preview & Saved Video) */}
          <button
            type="button"
            onClick={onToggleTextMirror}
            aria-pressed={isTextMirrored}
            title="Mirror teleprompter text horizontally for beam-splitter glass (M)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              isTextMirrored
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-zinc-800/80 text-zinc-300 border-zinc-700/80 hover:bg-zinc-800'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mirror Text</span>
            <span className="text-[10px] font-bold uppercase opacity-80">
              {isTextMirrored ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen teleprompter (F)'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800/80 text-zinc-200 border border-zinc-700/80 hover:bg-zinc-700 transition"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Main Reading Stage */}
      <div className="relative flex-1 overflow-hidden bg-zinc-950 overscroll-contain">
        {/* Optional Live Webcam Background behind text */}
        {showWebcamOverlay && stream && (
          <>
            <video
              ref={bgVideoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                isPreviewMirrored ? '-scale-x-100' : ''
              }`}
            />
            <div
              className="absolute inset-0 pointer-events-none transition-colors"
              style={{ backgroundColor: `rgba(9, 9, 11, ${overlayDim / 100})` }}
            />
          </>
        )}

        {/* Mobile Floating PiP Camera Preview when camera is active & overlay is off */}
        {stream && !showWebcamOverlay && (
          <div className="lg:hidden absolute top-3 right-3 z-20 w-20 sm:w-28 aspect-[3/4] sm:aspect-video rounded-xl overflow-hidden border border-zinc-700/80 shadow-lg bg-black pointer-events-none">
            <video
              ref={pipVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${
                isPreviewMirrored ? '-scale-x-100' : ''
              }`}
            />
          </div>
        )}

        {/* Top & Bottom Edge Gradients for smooth fade-in / fade-out */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 sm:h-20 z-10 bg-gradient-to-b from-zinc-950/90 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24 z-10 bg-gradient-to-t from-zinc-950/90 to-transparent" />

        {/* Focal Reading Guide (adjustable vertical position to stay near camera) */}
        <div
          aria-hidden="true"
          style={{ top: positionConfig.guideTop }}
          className="pointer-events-none absolute inset-x-3 sm:inset-x-8 -translate-y-1/2 h-20 sm:h-24 z-10 rounded-xl border-y border-indigo-400/20 bg-indigo-500/[0.04] transition-[top] duration-200"
        >
          <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-indigo-400/70" />
          <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-indigo-400/70" />
        </div>

        {/* Scrollable Script Content (tap to pause/resume when active, drag to scroll) */}
        <div
          ref={containerRef}
          onScroll={onSyncManualScroll}
          onPointerDown={(e) => {
            pointerStartRef.current = { x: e.clientX, y: e.clientY }
          }}
          onPointerUp={(e) => {
            const start = pointerStartRef.current
            pointerStartRef.current = null
            if (!start) return
            const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y)
            if (moved < 8) {
              if (isScrolling) onPauseScroll()
              else if (isPaused) onResumeScroll()
            }
          }}
          style={{
            transform: isTextMirrored ? 'scaleX(-1)' : undefined,
            touchAction: 'pan-y',
          }}
          className="teleprompter-scroll relative z-0 h-full overflow-y-auto overscroll-contain px-5 sm:px-12 md:px-16 select-none"
        >
          {paragraphs.length > 0 ? (
            <div
              className="mx-auto max-w-3xl text-center font-semibold tracking-tight text-zinc-50 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: 1.42,
                paddingTop: positionConfig.paddingTop,
                paddingBottom: '48vh',
              }}
            >
              {paragraphs.map((line, idx) =>
                line.trim() === '' ? (
                  <div key={idx} className="h-[0.75em]" />
                ) : (
                  <p key={idx} className="mb-[0.55em]">
                    {line}
                  </p>
                )
              )}
              <div className="pt-10 text-sm font-medium uppercase tracking-widest text-indigo-300/70">
                — End of Script —
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <p className="text-lg font-medium text-zinc-400">Your teleprompter is empty</p>
              <p className="mt-1 text-sm text-zinc-500 max-w-sm">
                Paste or type your script in the Script Editor to preview it here.
              </p>
            </div>
          )}
        </div>

        {/* Countdown Overlay (3, 2, 1, Start) */}
        {isCountdown && countdownValue !== null && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/75 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3 animate-in fade-in zoom-in-95 duration-200">
              <span
                className={`font-bold tracking-tight ${
                  countdownValue === 'Start'
                    ? 'text-5xl sm:text-6xl text-emerald-400'
                    : 'text-7xl sm:text-8xl text-white'
                }`}
              >
                {countdownValue}
              </span>
              <span className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                Look at the camera
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Progress Scrubber Bar */}
      <div className="relative z-20 px-4 py-1.5 bg-zinc-900/90 border-t border-zinc-800/80 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={progress}
          onChange={(e) => onJumpToProgress(Number(e.target.value))}
          aria-label="Scroll progress"
          className="w-full h-1.5 accent-indigo-500 cursor-pointer"
        />
        <span className="text-[11px] font-mono text-zinc-400 w-10 text-right">
          {Math.round(progress)}%
        </span>
      </div>

      {/* Fullscreen Floating Controls (only shown in fullscreen so controls stay accessible) */}
      {isFullscreen && (
        <div className="relative z-30 flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-zinc-900/95 border-t border-zinc-800">
          {isScrolling ? (
            <button
              type="button"
              onClick={onPauseScroll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500/30 transition"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={onResumeScroll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-500/30 transition"
            >
              <Play className="w-4 h-4" /> Resume
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onStartScroll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
              >
                <Play className="w-4 h-4" /> Start Scroll
              </button>
              <button
                type="button"
                onClick={onStartSynced}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition"
              >
                <Video className="w-4 h-4" /> Countdown &amp; Record
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onResetScroll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-zinc-700/70">
            <span className="text-[11px] text-zinc-400">Speed</span>
            <input
              type="range"
              min={20}
              max={200}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="w-20 accent-indigo-500 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-zinc-200 w-8">{speed}</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-zinc-700/70">
            <span className="text-[11px] text-zinc-400">Size</span>
            <input
              type="range"
              min={24}
              max={76}
              value={fontSize}
              onChange={(e) => onFontSizeChange(Number(e.target.value))}
              className="w-20 accent-indigo-500 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-zinc-200 w-8">{fontSize}</span>
          </div>

          {isRecording || isRecPaused ? (
            <>
              <button
                type="button"
                onClick={isRecPaused ? onResumeRecording : onPauseRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition"
              >
                {isRecPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {isRecPaused ? 'Resume Rec' : 'Pause Rec'}
              </button>
              <button
                type="button"
                onClick={onStopRecording}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition"
              >
                <Square className="w-3.5 h-3.5 fill-current" /> Stop Rec
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStartRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600/90 hover:bg-rose-500 text-white transition"
            >
              <Video className="w-3.5 h-3.5" /> Record Now
            </button>
          )}
        </div>
      )}
    </section>
  )
}
