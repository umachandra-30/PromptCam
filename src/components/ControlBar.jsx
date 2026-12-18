import { useState } from 'react'
import {
  Gauge,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Type,
  Video,
} from 'lucide-react'
import { formatDuration } from '../utils/formatters'

export function ControlBar({
  scrollStatus,
  speed,
  onSpeedChange,
  fontSize,
  onFontSizeChange,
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
  hasScript,
  cameraReady,
}) {
  const [showMobileSliders, setShowMobileSliders] = useState(false)

  const isScrolling = scrollStatus === 'scrolling'
  const isCountdown = scrollStatus === 'countdown'
  const isPaused = scrollStatus === 'paused'

  const isRecording = recordingState === 'recording'
  const isRecPaused = recordingState === 'paused'
  const isActiveRec = isRecording || isRecPaused

  return (
    <section
      aria-label="Teleprompter and Recording Controls"
      className="bg-zinc-900/90 backdrop-blur-md border border-zinc-800/90 rounded-2xl p-3 sm:p-4 shadow-xl"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-4">
        {/* Primary Scroll & Synced Start Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {isScrolling ? (
            <button
              type="button"
              onClick={onPauseScroll}
              className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500/30 active:scale-[0.98] transition cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={onResumeScroll}
              className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 active:scale-[0.98] transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartScroll}
              disabled={!hasScript || isCountdown}
              className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:pointer-events-none text-white shadow-lg shadow-indigo-950/50 active:scale-[0.98] transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Start</span>
            </button>
          )}

          {/* Synced Countdown + Scroll + Auto-Record */}
          {!isActiveRec && (
            <button
              type="button"
              onClick={onStartSynced}
              disabled={!hasScript || isCountdown}
              title="Runs 3-2-1 countdown, starts teleprompter scrolling, and automatically starts recording"
              className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 disabled:opacity-45 disabled:pointer-events-none text-white shadow-lg shadow-rose-950/50 active:scale-[0.98] transition cursor-pointer"
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Auto-Rec</span>
              <span className="hidden sm:inline">Countdown &amp; Auto-Record</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetScroll}
            title="Reset scroll to top (R)"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/80 active:scale-[0.98] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          {/* Mobile Sliders Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowMobileSliders((v) => !v)}
            aria-expanded={showMobileSliders}
            title="Adjust speed and font size"
            className={`lg:hidden min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium border transition cursor-pointer ${
              showMobileSliders
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-zinc-800 text-zinc-300 border-zinc-700/80'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Speed & Font Size Sliders (always visible on lg+, collapsible on mobile) */}
        <div
          className={`${
            showMobileSliders ? 'grid grid-cols-1 sm:grid-cols-2' : 'hidden'
          } lg:flex lg:flex-wrap items-center gap-3 sm:gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-zinc-800/80`}
        >
          <label className="flex items-center gap-2.5 text-xs text-zinc-300">
            <Gauge className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="font-medium text-zinc-400 w-10">Speed</span>
            <input
              type="range"
              min={20}
              max={200}
              step={2}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="flex-1 lg:w-28 accent-indigo-500 cursor-pointer"
            />
            <span className="font-mono text-zinc-200 w-12 text-right">{speed} px/s</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-zinc-300">
            <Type className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="font-medium text-zinc-400 w-10">Font</span>
            <input
              type="range"
              min={20}
              max={76}
              step={2}
              value={fontSize}
              onChange={(e) => onFontSizeChange(Number(e.target.value))}
              className="flex-1 lg:w-28 accent-indigo-500 cursor-pointer"
            />
            <span className="font-mono text-zinc-200 w-10 text-right">{fontSize}px</span>
          </label>
        </div>

        {/* Manual Video Recording Controls + Timer */}
        <div className="flex flex-wrap items-center gap-2 pt-2 xl:pt-0 border-t xl:border-t-0 border-zinc-800/80">
          {isActiveRec ? (
            <>
              <div className="min-h-[44px] inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono font-semibold">
                <span
                  className={`w-2 h-2 rounded-full bg-rose-500 ${
                    isRecording ? 'animate-pulse' : ''
                  }`}
                />
                {formatDuration(elapsedSeconds)}
              </div>

              <button
                type="button"
                onClick={isRecPaused ? onResumeRecording : onPauseRecording}
                className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 active:scale-[0.98] transition cursor-pointer"
              >
                {isRecPaused ? (
                  <>
                    <Play className="w-4 h-4 text-emerald-400" />
                    <span>Resume Rec</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 text-amber-400" />
                    <span>Pause Rec</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onStopRecording}
                className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white active:scale-[0.98] transition cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Rec</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStartRecording}
              title={
                cameraReady
                  ? 'Start recording immediately (also works while scrolling) (V)'
                  : 'Enable camera and start recording (V)'
              }
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-zinc-800 hover:bg-rose-600 text-zinc-100 border border-zinc-700 hover:border-rose-500 active:scale-[0.98] transition cursor-pointer"
            >
              <Video className="w-4 h-4 text-rose-400" />
              <span>Record Manually</span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
