import { Keyboard, X } from 'lucide-react'

const SHORTCUTS = [
  { keys: ['Space'], action: 'Start / Pause / Resume scrolling' },
  { keys: ['R'], action: 'Reset scroll to top' },
  { keys: ['↑', '↓'], action: 'Increase / Decrease scroll speed' },
  { keys: ['+', '-'], action: 'Increase / Decrease font size' },
  { keys: ['V'], action: 'Start / Stop video recording' },
  { keys: ['F'], action: 'Toggle fullscreen teleprompter' },
  { keys: ['M'], action: 'Toggle mirrored text' },
]

export function ShortcutsModal({ open, onClose }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
    >
      <div
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-zinc-100">Keyboard Shortcuts</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
            aria-label="Close shortcuts"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-2.5">
          {SHORTCUTS.map((item) => (
            <div
              key={item.action}
              className="flex items-center justify-between gap-4 py-1.5 text-sm"
            >
              <span className="text-zinc-300">{item.action}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-1 text-xs font-mono font-semibold text-zinc-200 bg-zinc-800 border border-zinc-700 rounded-md shadow-sm"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 bg-zinc-950/60 border-t border-zinc-800 text-xs text-zinc-400">
          Shortcuts are automatically paused while typing inside the Script Editor.
        </div>
      </div>
    </div>
  )
}
