export function Controls({
  hasSelection,
  onPass,
  onNewGame,
}: {
  hasSelection: boolean
  onPass: () => void
  onNewGame: () => void
}) {
  return (
    <div className="flex items-center justify-center gap-3">
      <button
        onClick={onPass}
        disabled={!hasSelection}
        className="rounded-lg border border-amber-500/60 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-30"
      >
        Pass (move 0)
      </button>
      <button
        onClick={onNewGame}
        className="rounded-lg border border-slate-500/60 bg-slate-500/10 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-500/25"
      >
        New Game
      </button>
    </div>
  )
}
