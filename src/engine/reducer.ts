import type { Board, Destination, GameOverResult, GameState } from '../types'
import { buildInitialBoard, rollD6, type RollFn } from './setup'
import { getLegalDestinations, applyPlayerMove } from './moves'
import { resolveBearTurn } from './bearTurn'

export type GameAction =
  | { type: 'NEW_GAME' }
  | { type: 'SELECT_STACK'; row: number; col: number }
  | { type: 'MOVE_STACK'; destination: Destination }
  | { type: 'ADVANCE_BEAR_EVENT' }
  | { type: 'FINISH_BEAR_TURN' }

export function freshInitialState(): GameState {
  return {
    board: buildInitialBoard(rollD6, rollD6),
    pools: { sky: 0, pit: 0, cave: 0, ground: [] },
    turn: 'player',
    phase: 'player-turn',
    selectedStack: null,
    legalDestinations: [],
    lastMovedStackHeight: null,
    bearEventQueue: [],
    bearEventIndex: 0,
    preBearBoardSnapshot: null,
    score: 0,
    gameOverResult: null,
  }
}

export function countPlayerOnBoard(board: Board): number {
  let count = 0
  for (const row of board) {
    for (const cell of row) {
      if (cell && cell.owner === 'player') count += cell.height
    }
  }
  return count
}

export function computeGameOverResult(score: number): GameOverResult {
  if (score >= 11) return 'superior-win'
  if (score >= 10) return 'win'
  return 'loss'
}

function rollBearDice(count: number, rollFn: RollFn): number[] {
  return Array.from({ length: count }, () => rollFn())
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_GAME':
      return freshInitialState()

    case 'SELECT_STACK': {
      if (state.phase !== 'player-turn') return state
      const stack = state.board[action.row][action.col]
      if (!stack || stack.owner !== 'player') return state
      const coord = { row: action.row, col: action.col }
      return {
        ...state,
        selectedStack: coord,
        legalDestinations: getLegalDestinations(state.board, coord),
      }
    }

    case 'MOVE_STACK': {
      if (state.phase !== 'player-turn' || !state.selectedStack) return state
      const moved = applyPlayerMove(state, action.destination)

      if (countPlayerOnBoard(moved.board) === 0) {
        const score = moved.pools.sky
        return {
          ...moved,
          turn: 'bear',
          phase: 'game-over',
          score,
          gameOverResult: computeGameOverResult(score),
        }
      }

      const diceCount = moved.lastMovedStackHeight ?? 0
      const dice = rollBearDice(diceCount, rollD6)
      const { board, pools, events } = resolveBearTurn(moved.board, moved.pools, dice, rollD6)

      return {
        ...moved,
        preBearBoardSnapshot: moved.board,
        board,
        pools,
        bearEventQueue: events,
        bearEventIndex: 0,
        phase: 'bear-turn-animating',
        turn: 'bear',
      }
    }

    case 'ADVANCE_BEAR_EVENT': {
      if (state.phase !== 'bear-turn-animating') return state
      if (state.bearEventIndex >= state.bearEventQueue.length) return state
      return { ...state, bearEventIndex: state.bearEventIndex + 1 }
    }

    case 'FINISH_BEAR_TURN': {
      if (state.phase !== 'bear-turn-animating') return state

      if (countPlayerOnBoard(state.board) === 0) {
        const score = state.pools.sky
        return {
          ...state,
          phase: 'game-over',
          turn: 'player',
          score,
          gameOverResult: computeGameOverResult(score),
          bearEventQueue: [],
          bearEventIndex: 0,
          preBearBoardSnapshot: null,
        }
      }

      return {
        ...state,
        phase: 'player-turn',
        turn: 'player',
        bearEventQueue: [],
        bearEventIndex: 0,
        preBearBoardSnapshot: null,
        selectedStack: null,
        legalDestinations: [],
      }
    }

    default:
      return state
  }
}
