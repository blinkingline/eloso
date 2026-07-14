import { useEffect, useRef, useState } from 'react'

export function LogPanel({ log }: { log: string[] }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(log.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard access can fail (permissions, insecure context) — the log is still selectable by hand.
    }
  }

  return (
    <div className="w-full max-w-3xl">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Game Log</h2>
        <button
          onClick={handleCopy}
          disabled={log.length === 0}
          className="rounded border border-slate-600 bg-slate-700/40 px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-700/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copied ? 'Copied!' : 'Copy log'}
        </button>
      </div>
      <div
        ref={scrollRef}
        className="h-40 overflow-y-auto rounded-lg border border-slate-700 bg-black/30 p-2 font-mono text-xs text-slate-300"
      >
        {log.length === 0 ? (
          <p className="text-slate-500">Nothing has happened yet.</p>
        ) : (
          log.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
