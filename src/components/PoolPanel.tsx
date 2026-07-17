export function PoolPanel({ label, count, tone }: { label: string; count: number; tone: 'player' | 'bear' | 'neutral' }) {
  const toneClass =
    tone === 'player'
      ? 'border-amber-500/60 text-amber-200'
      : tone === 'bear'
        ? 'border-slate-500/60 text-slate-200'
        : 'border-sky-500/60 text-sky-200'

  return (
    <div className={`flex flex-col items-center justify-center rounded-lg border bg-black/20 px-3 py-1 ${toneClass}`}>
      <span className="text-xs uppercase tracking-wide opacity-80">{label}</span>
      <span className="text-xl font-bold">{count}</span>
    </div>
  )
}
