import { describe, expect, it } from 'vitest'
import { computeGameOverResult, countPlayerOnBoard, freshInitialState, gameReducer } from '../reducer'
import { emptyBoard } from './testUtils'
import type { GameState } from '../../types'

describe('computeGameOverResult', () => {
  it('bands the score correctly at the 9/10/11/12 boundaries', () => {
    expect(computeGameOverResult(9)).toBe('loss')
    expect(computeGameOverResult(10)).toBe('win')
    expect(computeGameOverResult(11)).toBe('superior-win')
    expect(computeGameOverResult(12)).toBe('superior-win')
  })
})

describe('countPlayerOnBoard', () => {
  it('sums player stack heights and ignores Bear stacks', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'player', height: 3 }
    board[4][1] = { owner: 'player', height: 2 }
    board[0][0] = { owner: 'bear', height: 5 }
    expect(countPlayerOnBoard(board)).toBe(5)
  })
})

describe('gameReducer', () => {
  function stateWithBoard(board: ReturnType<typeof emptyBoard>): GameState {
    return { ...freshInitialState(), board }
  }

  it('SELECT_STACK computes legal destinations only for a player-owned stack', () => {
    const board = emptyBoard()
    board[4][2] = { owner: 'player', height: 2 }
    board[0][2] = { owner: 'bear', height: 2 }
    const state = stateWithBoard(board)

    const selected = gameReducer(state, { type: 'SELECT_STACK', row: 4, col: 2 })
    expect(selected.selectedStack).toEqual({ row: 4, col: 2 })
    expect(selected.legalDestinations.length).toBeGreaterThan(0)

    const ignoredBearSelection = gameReducer(state, { type: 'SELECT_STACK', row: 0, col: 2 })
    expect(ignoredBearSelection.selectedStack).toBeNull()
  })

  it('MOVE_STACK queues exactly one Bear event per die, matching the moved stack height (including on a pass)', () => {
    const board = emptyBoard()
    board[4][2] = { owner: 'player', height: 3 }
    let state = stateWithBoard(board)
    state = gameReducer(state, { type: 'SELECT_STACK', row: 4, col: 2 })
    state = gameReducer(state, { type: 'MOVE_STACK', destination: { kind: 'pass' } })

    expect(state.phase).toBe('bear-turn-animating')
    expect(state.lastMovedStackHeight).toBe(3)
    expect(state.bearEventQueue).toHaveLength(3)
  })

  it('ADVANCE_BEAR_EVENT steps the pointer and FINISH_BEAR_TURN returns control to the player', () => {
    const board = emptyBoard()
    board[4][2] = { owner: 'player', height: 1 }
    let state = stateWithBoard(board)
    state = gameReducer(state, { type: 'SELECT_STACK', row: 4, col: 2 })
    state = gameReducer(state, { type: 'MOVE_STACK', destination: { kind: 'pass' } })
    expect(state.bearEventQueue).toHaveLength(1)

    state = gameReducer(state, { type: 'ADVANCE_BEAR_EVENT' })
    expect(state.bearEventIndex).toBe(1)

    // Further advances beyond the queue length are no-ops.
    state = gameReducer(state, { type: 'ADVANCE_BEAR_EVENT' })
    expect(state.bearEventIndex).toBe(1)

    state = gameReducer(state, { type: 'FINISH_BEAR_TURN' })
    expect(state.phase).toBe('player-turn')
    expect(state.turn).toBe('player')
    expect(state.bearEventQueue).toEqual([])
  })

  it('ends the game with the correct score once the player has no pieces left on the board', () => {
    const board = emptyBoard()
    board[0][2] = { owner: 'player', height: 4 } // top row, only piece left
    let state = stateWithBoard(board)
    state = { ...state, pools: { ...state.pools, sky: 6 } } // 6 already in the Sky
    state = gameReducer(state, { type: 'SELECT_STACK', row: 0, col: 2 })
    state = gameReducer(state, { type: 'MOVE_STACK', destination: { kind: 'sky' } })

    expect(state.phase).toBe('game-over')
    expect(state.score).toBe(10)
    expect(state.gameOverResult).toBe('win')
  })

  it('NEW_GAME produces a fresh player-turn state with an empty score', () => {
    const state = gameReducer(freshInitialState(), { type: 'NEW_GAME' })
    expect(state.phase).toBe('player-turn')
    expect(state.pools.sky).toBe(0)
    expect(countPlayerOnBoard(state.board)).toBeGreaterThan(0)
  })
})
