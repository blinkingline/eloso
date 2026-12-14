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
        className="btn"
      >
        Pass (move 0)
      </button>
      <button
        onClick={onNewGame}
        className="btn alt"
      >
        New Game
      </button>
    </div>
  )
}
