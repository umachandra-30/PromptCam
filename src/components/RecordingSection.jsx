import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  Download,
  FlipHorizontal2,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  SwitchCamera,
  Trash2,
  Video,
  VideoOff,
} from 'lucide-react'
import { formatDuration, formatFileSize } from '../utils/formatters'

export function RecordingSection({
  isSupported,
  stream,
  cameraStatus,
  cameraError,
  facingMode,
  onSwitchCamera,
  isPreviewMirrored,
  onTogglePreviewMirror,
  isOutputMirrored,
  onToggleOutputMirror,
  recordingState,
  recordingError,
  elapsedSeconds,
  recordedBlob,
  recordedUrl,
  mimeType,
  videoDevices,
  audioDevices,
  selectedVideoId,
  selectedAudioId,
  onSelectVideo,
  onSelectAudio,
  isMicMuted,
  onToggleMicMute,
  onInitCamera,
  onStopCamera,
  onClearRecording,
}) {
  const previewVideoRef = useRef(null)
  const playbackVideoRef = useRef(null)
  const [isPlayingOutput, setIsPlayingOutput] = useState(false)

  useEffect(() => {
    const el = previewVideoRef.current
    if (!el) return
    if (stream) {
      el.srcObject = stream
      el.play().catch(() => {})
    } else {
      el.srcObject = null
    }
  }, [stream])

  useEffect(() => {
    setIsPlayingOutput(false)
  }, [recordedUrl])

  const handleTogglePlayback = () => {
    const el = playbackVideoRef.current
    if (!el) return
    if (el.paused) {
      el.play()
    } else {
      el.pause()
    }
  }

  const fileExtension = mimeType?.includes('mp4') ? 'mp4' : 'webm'
  const downloadFilename = `promptcam-recording-${new Date()
    .toISOString()
    .slice(0, 19)
    .replace(/[:T]/g, '-')}.${fileExtension}`

  const isRecording = recordingState === 'recording'
  const isRecPaused = recordingState === 'paused'
  const isActiveRec = isRecording || isRecPaused

  return (
    <section
      aria-label="Webcam and Recording Output"
      className="flex flex-col gap-4"
    >
      {/* Live Camera Preview Card */}
      <div className="bg-zinc-900/70 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/90">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100 leading-tight">
                Camera Preview
              </h2>
              <p className="text-xs text-zinc-400">
                {cameraStatus === 'ready'
                  ? `${facingMode === 'user' ? 'Front' : 'Rear'} camera active`
                  : cameraStatus === 'requesting'
                  ? 'Requesting permissions...'
                  : 'Camera is off'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {cameraStatus === 'ready' && (
              <>
                <button
                  type="button"
                  onClick={onSwitchCamera}
                  disabled={isActiveRec}
                  title="Switch between front and rear camera"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-200 border border-zinc-700 hover:bg-zinc-700 disabled:opacity-40 transition cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{facingMode === 'user' ? 'Front' : 'Rear'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMicMute}
                  title={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    isMicMuted
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
                  }`}
                >
                  {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isMicMuted ? 'Muted' : 'Mic'}</span>
                </button>

                <button
                  type="button"
                  onClick={onStopCamera}
                  disabled={isActiveRec}
                  title="Turn off camera"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 disabled:opacity-40 transition cursor-pointer"
                >
                  <VideoOff className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Video Frame */}
        <div className="relative aspect-video bg-zinc-950 flex items-center justify-center overflow-hidden">
          {stream ? (
            <video
              ref={previewVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${
                isPreviewMirrored ? '-scale-x-100' : ''
              }`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-6 max-w-sm">
              {cameraError ? (
                <>
                  <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
                  <p className="text-xs sm:text-sm text-rose-200 mb-3 leading-relaxed">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => onInitCamera()}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry Camera Access
                  </button>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-full bg-zinc-900 border border-zinc-800 mb-3">
                    <Video className="w-6 h-6 text-zinc-400" />
                  </div>
                  <p className="text-sm font-medium text-zinc-300 mb-1">
                    {isSupported ? 'Camera Preview Disabled' : 'Recording Unsupported'}
                  </p>
                  <p className="text-xs text-zinc-500 mb-4">
                    Enable your webcam &amp; microphone to preview and record alongside the teleprompter.
                  </p>
                  {isSupported && (
                    <button
                      type="button"
                      onClick={() => onInitCamera()}
                      disabled={cameraStatus === 'requesting'}
                      className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      {cameraStatus === 'requesting' ? 'Starting Camera...' : 'Enable Camera & Mic'}
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Live Recording Badge on Preview */}
          {isActiveRec && (
            <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-rose-500/40 text-xs font-mono font-semibold text-rose-300">
              <span
                className={`w-2 h-2 rounded-full bg-rose-500 ${
                  isRecording ? 'animate-pulse' : ''
                }`}
              />
              {isRecPaused ? 'PAUSED' : 'REC'} {formatDuration(elapsedSeconds)}
            </div>
          )}
        </div>

        {/* Independent Camera Preview & Saved Video Orientation Controls */}
        <div className="grid grid-cols-2 gap-2 p-3 border-t border-zinc-800/80 bg-zinc-900/60">
          <button
            type="button"
            onClick={onTogglePreviewMirror}
            aria-pressed={isPreviewMirrored}
            title="Mirror live camera preview only (does not affect teleprompter text or saved video)"
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              isPreviewMirrored
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                : 'bg-zinc-950/70 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
            <span>Preview: {isPreviewMirrored ? 'Mirrored' : 'Normal'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleOutputMirror}
            disabled={isActiveRec}
            aria-pressed={isOutputMirrored}
            title="Mirror the final recorded video file (does not affect teleprompter text or live preview)"
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition disabled:opacity-45 cursor-pointer ${
              isOutputMirrored
                ? 'bg-violet-500/15 text-violet-300 border-violet-500/40'
                : 'bg-zinc-950/70 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
            <span>Output: {isOutputMirrored ? 'Mirrored' : 'Normal'}</span>
          </button>
        </div>

        {/* Device Selectors */}
        {(videoDevices.length > 0 || audioDevices.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 pt-0 bg-zinc-900/60">
            {videoDevices.length > 0 && (
              <select
                aria-label="Select camera"
                value={selectedVideoId}
                disabled={isActiveRec}
                onChange={(e) => {
                  const nextId = e.target.value
                  onSelectVideo(nextId)
                  onInitCamera({ videoId: nextId, audioId: selectedAudioId })
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-50"
              >
                <option value="">
                  Default ({facingMode === 'user' ? 'Front' : 'Rear'})
                </option>
                {videoDevices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
            )}

            {audioDevices.length > 0 && (
              <select
                aria-label="Select microphone"
                value={selectedAudioId}
                disabled={isActiveRec}
                onChange={(e) => {
                  const nextId = e.target.value
                  onSelectAudio(nextId)
                  onInitCamera({ videoId: selectedVideoId, audioId: nextId })
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-50"
              >
                <option value="">Default Microphone</option>
                {audioDevices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Microphone ${i + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {recordingError && (
          <div className="px-4 py-2.5 bg-rose-500/10 border-t border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{recordingError}</span>
          </div>
        )}

        <div className="px-4 py-2 bg-zinc-950/50 border-t border-zinc-800/70 text-[11px] text-zinc-500 leading-relaxed">
          Script editing &amp; teleprompter work offline. Camera recording requires browser support, HTTPS, and active permissions.
        </div>
      </div>

      {/* Recorded Video Output Card */}
      {recordedUrl && (
        <div className="bg-zinc-900/80 border border-indigo-500/30 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/80 bg-zinc-900">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Recorded Video Output</h3>
              <p className="text-xs text-zinc-400">
                {fileExtension.toUpperCase()} • {formatFileSize(recordedBlob?.size)} •{' '}
                {formatDuration(elapsedSeconds)}
              </p>
            </div>

            <button
              type="button"
              onClick={onClearRecording}
              title="Discard recording"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Discard
            </button>
          </div>

          <div className="bg-black aspect-video">
            <video
              ref={playbackVideoRef}
              src={recordedUrl}
              controls
              playsInline
              onPlay={() => setIsPlayingOutput(true)}
              onPause={() => setIsPlayingOutput(false)}
              onEnded={() => setIsPlayingOutput(false)}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-zinc-900/90 border-t border-zinc-800/80">
            <button
              type="button"
              onClick={handleTogglePlayback}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition cursor-pointer"
            >
              {isPlayingOutput ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Play
                </>
              )}
            </button>

            <a
              href={recordedUrl}
              download={downloadFilename}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/50 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download {fileExtension.toUpperCase()}
            </a>
          </div>
        </div>
      )}
    </section>
  )
}
