import type { GameOverResult, Stats } from '../types'
import { SoloBgg } from './SoloBgg'

const RESULT_LABEL: Record<GameOverResult, string> = {
  'superior-win': 'Superior Win!',
  win: 'You Win!',
  loss: 'You Lose',
}

const RESULT_COLOR: Record<GameOverResult, string> = {
  'superior-win': 'text-amber-300',
  win: 'text-emerald-300',
  loss: 'text-red-300',
}

export function GameOverModal({
  score,
  result,
  stats,
  onNewGame,
  soloId,
}: {
  score: number
  result: GameOverResult
  stats: Stats
  onNewGame: () => void
  soloId: string
}) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-600 bg-slate-800 p-6 text-center shadow-2xl animate-pop">
        <h2 className={`text-2xl font-bold ${RESULT_COLOR[result]}`}>{RESULT_LABEL[result]}</h2>
        <p className="mt-2 text-slate-200">
          You moved <span className="font-bold">{score}</span> of 12 pieces into the Sky.
        </p>
        <div className="mt-4 flex justify-center gap-6 text-sm text-slate-400">
          <div>
            <div className="text-lg font-bold text-slate-100">{stats.bestScore}</div>
            <div>Best Score</div>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-100">{stats.gamesPlayed}</div>
            <div>Games Played</div>
          </div>
        </div>
        <div className="mt-4"><SoloBgg game="eloso" id={soloId} objectId={371926} summary={`El Oso, played solo. ${RESULT_LABEL[result]} ${score} of 12 pieces in the Sky.`} /></div>
        <button
          onClick={onNewGame}
          className="btn mt-6 w-full"
        >
          New Game
        </button>
        <a
          href="https://games.geeb.us"
          className="mt-3 block w-full rounded-lg border border-slate-500 px-4 py-2 text-center font-semibold text-slate-300 transition-colors hover:bg-slate-700"
        >
          ← Back to Games Hub
        </a>
      </div>
    </div>
  )
}
