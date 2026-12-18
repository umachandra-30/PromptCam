import { Share, PlusSquare, Smartphone, X } from 'lucide-react'

export function InstallModal({ open, onClose, isIOS }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Install PromptCam App"
    >
      <div
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-zinc-100">Install PromptCam</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition cursor-pointer"
            aria-label="Close install instructions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-zinc-300">
          <p className="text-zinc-400 leading-relaxed">
            Install PromptCam to launch in standalone app mode without browser bars and access your saved scripts offline.
          </p>

          {isIOS ? (
            <ol className="space-y-3 text-xs sm:text-sm bg-zinc-950/70 border border-zinc-800 rounded-xl p-4">
              <li className="flex items-center gap-2.5">
                <Share className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <PlusSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
            </ol>
          ) : (
            <div className="text-xs sm:text-sm bg-zinc-950/70 border border-zinc-800 rounded-xl p-4 space-y-2">
              <p>
                <strong>Android Chrome / Desktop Chrome &amp; Edge:</strong> Open your browser menu (⋮) and choose{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </p>
              <p className="text-zinc-500">
                Note: Installation requires serving the app over HTTPS (or localhost).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
