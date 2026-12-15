import { useEffect, useReducer, useRef, useState } from 'react'
import { gameReducer, freshInitialState } from './engine/reducer'
import { applyBearEvents } from './engine/replay'
import type { BearEvent, Destination } from './types'
import { loadStats, recordGame } from './data/stats'
import { loadSavedGame, saveGame, clearSavedGame } from './data/savedGame'
import { Board } from './components/Board'
import { DiceDisplay } from './components/DiceDisplay'
import { PoolPanel } from './components/PoolPanel'
import { Controls } from './components/Controls'
import { reportSolo } from './vendor/geebkit/client'
import { GameOverModal } from './components/GameOverModal'

const BEAR_EVENT_DELAY_MS = 450

function isDieEvent(event: BearEvent): event is Extract<BearEvent, { die: number }> {
  return 'die' in event
}

const HUB = location.hostname.endsWith('geeb.us') ? 'https://games.geeb.us' : ''

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => loadSavedGame() ?? freshInitialState())
  const [stats, setStats] = useState(() => loadStats())
  const recordedRef = useRef(false)

  // Advance the Bear-turn animation on a timer, one event at a time, then hand the turn back.
  useEffect(() => {
    if (state.phase !== 'bear-turn-animating') return
    const timer = setTimeout(() => {
      if (state.bearEventIndex < state.bearEventQueue.length) {
        dispatch({ type: 'ADVANCE_BEAR_EVENT' })
      } else {
        dispatch({ type: 'FINISH_BEAR_TURN' })
      }
    }, BEAR_EVENT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state.phase, state.bearEventIndex, state.bearEventQueue.length])

  // Persist the in-progress game so a refresh resumes rather than restarting; a finished game
  // is cleared instead so the next load starts fresh.
  useEffect(() => {
    if (state.phase === 'game-over') {
      clearSavedGame()
    } else {
      saveGame(state)
    }
  }, [state])

  const [soloId, setSoloId] = useState('') // the hub's id for the finished run, for the BGG button
  // Record the finished game's score exactly once per game-over transition.
  useEffect(() => {
    if (state.phase !== 'game-over') {
      setSoloId('')
      recordedRef.current = false
      return
    }
    if (recordedRef.current) return
    recordedRef.current = true
    setStats(recordGame(state.score))
    setSoloId(reportSolo(HUB, { game: 'eloso', outcome: state.gameOverResult === 'loss' ? 'lost' : 'won', score: state.score, detail: `${state.gameOverResult === 'superior-win' ? 'Superior win' : state.gameOverResult === 'win' ? 'Win' : 'Loss'}: ${state.score} of 12 pieces moved into the Sky.` }))
  }, [state.phase, state.score])

  const isAnimating = state.phase === 'bear-turn-animating'
  const displayedBoard =
    isAnimating && state.preBearBoardSnapshot
      ? applyBearEvents(state.preBearBoardSnapshot, state.bearEventQueue.slice(0, state.bearEventIndex))
      : state.board

  const diceEvents = state.bearEventQueue.filter(isDieEvent)
  const dice = diceEvents.map((e) => e.die)
  const activeDiceIndex = Math.min(state.bearEventIndex, diceEvents.length)

  function handleSelectStack(row: number, col: number) {
    dispatch({ type: 'SELECT_STACK', row, col })
  }

  function handleChooseDestination(destination: Destination) {
    dispatch({ type: 'MOVE_STACK', destination })
  }

  function handlePass() {
    dispatch({ type: 'MOVE_STACK', destination: { kind: 'pass' } })
  }

  function handleNewGame() {
    dispatch({ type: 'NEW_GAME' })
  }

  return (
    <div className="flex min-h-screen flex-col items-center gap-2 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-2 text-sky-50">
      <header className="flex w-full max-w-3xl items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h1 className="text-2xl font-bold tracking-wide">El Oso</h1>
          <a
            href="/el-oso-rules.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-sky-300 underline underline-offset-2 hover:text-sky-200"
          >
            Rules
          </a>
        </div>
        <div className="flex gap-3">
          <PoolPanel label="Best" count={stats.bestScore} tone="neutral" />
          <PoolPanel label="Games" count={stats.gamesPlayed} tone="neutral" />
        </div>
      </header>

      <PoolPanel label="Sky" count={state.pools.sky} tone="player" />

      {isAnimating && <DiceDisplay dice={dice} activeIndex={activeDiceIndex} />}

      <div className="flex w-full max-w-3xl items-center justify-center gap-4">
        <PoolPanel label="Pit" count={state.pools.pit} tone="player" />
        <Board
          board={displayedBoard}
          selectedStack={state.selectedStack}
          legalDestinations={state.legalDestinations}
          interactive={state.phase === 'player-turn'}
          onSelectStack={handleSelectStack}
          onChooseDestination={handleChooseDestination}
        />
        <PoolPanel label="Cave" count={state.pools.cave} tone="bear" />
      </div>

      <Controls hasSelection={state.selectedStack !== null} onPass={handlePass} onNewGame={handleNewGame} />

      {state.phase === 'game-over' && state.gameOverResult && (
        <GameOverModal score={state.score} result={state.gameOverResult} stats={stats} onNewGame={handleNewGame} soloId={soloId} />
      )}
    </div>
  )
}
