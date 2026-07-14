import { BOARD_SIZE, type GameState } from '../types'

const SAVE_KEY = 'eloso-saved-game'

function isValidCell(cell: unknown): boolean {
  if (cell === null) return true
  if (typeof cell !== 'object') return false
  const c = cell as { owner?: unknown; height?: unknown }
  return (c.owner === 'player' || c.owner === 'bear') && typeof c.height === 'number'
}

function isValidGameState(value: unknown): value is GameState {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<GameState>

  if (!Array.isArray(state.board) || state.board.length !== BOARD_SIZE) return false
  for (const row of state.board) {
    if (!Array.isArray(row) || row.length !== BOARD_SIZE) return false
    if (!row.every(isValidCell)) return false
  }

  const pools = state.pools as Partial<GameState['pools']> | undefined
  if (
    !pools ||
    typeof pools.sky !== 'number' ||
    typeof pools.pit !== 'number' ||
    typeof pools.cave !== 'number' ||
    !Array.isArray(pools.ground)
  ) {
    return false
  }

  if (state.phase !== 'player-turn' && state.phase !== 'bear-turn-animating' && state.phase !== 'game-over') {
    return false
  }

  return true
}

/**
 * Loads a saved in-progress game, if any. There is no safe way to resume mid Bear-turn-animation
 * (the animation is purely a UI replay layer, never persisted), so any resumed
 * 'bear-turn-animating' phase is normalized back to 'player-turn' with the event queue cleared.
 */
export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isValidGameState(parsed)) return null

    // Older saved games predate the log field; default it rather than rejecting the whole save.
    const log = Array.isArray(parsed.log) ? parsed.log : []

    if (parsed.phase === 'bear-turn-animating') {
      return {
        ...parsed,
        phase: 'player-turn',
        bearEventQueue: [],
        bearEventIndex: 0,
        preBearBoardSnapshot: null,
        selectedStack: null,
        legalDestinations: [],
        log,
      }
    }
    return { ...parsed, log }
  } catch {
    return null
  }
}

export function saveGame(state: GameState): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state))
}

export function clearSavedGame(): void {
  localStorage.removeItem(SAVE_KEY)
}
