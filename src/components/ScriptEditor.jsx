import { FileText, Sparkles, Trash2 } from 'lucide-react'
import { SAMPLE_SCRIPTS, countWords, formatDuration } from '../utils/formatters'

export function ScriptEditor({ script, onChange, scrollSpeed }) {
  const words = countWords(script)
  const chars = script.length
  // Rough reading estimate: ~135 WPM adjusted slightly by scroll speed
  const estimatedSeconds = words > 0 ? Math.round((words / 135) * 60 * (60 / Math.max(25, scrollSpeed))) : 0

  return (
    <section
      aria-label="Script Editor"
      className="flex flex-col h-full bg-zinc-900/70 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/90">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 leading-tight">Script Editor</h2>
            <p className="text-xs text-zinc-400">Paste or type your presentation script</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative group">
            <select
              aria-label="Load sample script"
              value=""
              onChange={(e) => {
                const chosen = SAMPLE_SCRIPTS.find((s) => s.id === e.target.value)
                if (chosen) onChange(chosen.content)
              }}
              className="appearance-none bg-zinc-800 hover:bg-zinc-700/80 text-zinc-200 text-xs font-medium pl-7 pr-6 py-1.5 rounded-lg border border-zinc-700/80 cursor-pointer transition focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
            >
              <option value="" disabled>
                Load sample...
              </option>
              {SAMPLE_SCRIPTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={() => onChange('')}
            disabled={!script}
            title="Clear script"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 disabled:opacity-40 disabled:pointer-events-none transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[260px] lg:min-h-0 p-3">
        <textarea
          value={script}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste or type your speech, keynote, or video script here...&#10;&#10;Tip: Leave blank lines between paragraphs for natural breathing pauses."
          spellCheck="true"
          className="w-full h-full min-h-[240px] resize-none bg-zinc-950/60 border border-zinc-800/80 focus:border-indigo-500/60 rounded-xl p-4 text-base leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
        />
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 border-t border-zinc-800/80 bg-zinc-900/50 text-xs text-zinc-400">
        <div className="flex items-center gap-3">
          <span>
            <strong className="text-zinc-200 font-medium">{words}</strong> words
          </span>
          <span className="text-zinc-700">•</span>
          <span>
            <strong className="text-zinc-200 font-medium">{chars}</strong> chars
          </span>
        </div>
        <div>
          Est. read: <strong className="text-zinc-200 font-medium">~{formatDuration(estimatedSeconds)}</strong>
        </div>
      </div>
    </section>
  )
}
