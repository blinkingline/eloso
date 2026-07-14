import { describe, expect, it } from 'vitest'
import { getLegalDestinations, applyPlayerMove } from '../moves'
import { emptyBoard } from './testUtils'
import type { GameState } from '../../types'

describe('getLegalDestinations', () => {
  it('offers diagonal and lateral rays up to stack height, and never straight forward/back', () => {
    const board = emptyBoard()
    board[2][2] = { owner: 'player', height: 3 }

    const destinations = getLegalDestinations(board, { row: 2, col: 2 })
    const moves = destinations.filter((d) => d.kind === 'move') as { kind: 'move'; row: number; col: number }[]

    // Straight forward/back (same column, different row) must never appear.
    expect(moves.some((m) => m.col === 2 && m.row !== 2)).toBe(false)

    // Lateral within distance 3 (bounded by board edge at col 0/4) should be present.
    expect(moves).toContainEqual({ kind: 'move', row: 2, col: 0 })
    expect(moves).toContainEqual({ kind: 'move', row: 2, col: 4 })

    // Diagonal within distance 2 (board edge stops it there) should be present.
    expect(moves).toContainEqual({ kind: 'move', row: 0, col: 0 })
    expect(moves).toContainEqual({ kind: 'move', row: 0, col: 4 })
    expect(moves).toContainEqual({ kind: 'move', row: 4, col: 0 })
    expect(moves).toContainEqual({ kind: 'move', row: 4, col: 4 })

    // Pass is always offered.
    expect(destinations).toContainEqual({ kind: 'pass' })

    // Not in the top row, so no Sky exit.
    expect(destinations.some((d) => d.kind === 'sky')).toBe(false)
  })

  it('stops a ray at the first occupied cell and does not offer cells beyond it', () => {
    const board = emptyBoard()
    board[2][2] = { owner: 'player', height: 3 }
    board[2][0] = { owner: 'bear', height: 1 } // blocks the lateral-left ray at distance 2

    const destinations = getLegalDestinations(board, { row: 2, col: 2 })
    const moves = destinations.filter((d) => d.kind === 'move') as { kind: 'move'; row: number; col: number }[]

    expect(moves).toContainEqual({ kind: 'move', row: 2, col: 1 }) // reachable, before the blocker
    expect(moves.some((m) => m.row === 2 && m.col === 0)).toBe(false) // occupied, not a valid landing spot
  })

  it('only offers the Sky exit from the top row, with no height restriction', () => {
    const board = emptyBoard()
    board[0][2] = { owner: 'player', height: 1 }
    board[3][2] = { owner: 'player', height: 1 }

    expect(getLegalDestinations(board, { row: 0, col: 2 }).some((d) => d.kind === 'sky')).toBe(true)
    expect(getLegalDestinations(board, { row: 3, col: 2 }).some((d) => d.kind === 'sky')).toBe(false)
  })
})

describe('applyPlayerMove', () => {
  function baseState(board: ReturnType<typeof emptyBoard>, selected: { row: number; col: number }): GameState {
    return {
      board,
      pools: { sky: 0, pit: 0, cave: 0, ground: [] },
      turn: 'player',
      phase: 'player-turn',
      selectedStack: selected,
      legalDestinations: [],
      lastMovedStackHeight: null,
      bearEventQueue: [],
      bearEventIndex: 0,
      preBearBoardSnapshot: null,
      score: 0,
      gameOverResult: null,
      log: [],
    }
  }

  it('records the moved stack height on a pass without changing the board', () => {
    const board = emptyBoard()
    board[4][2] = { owner: 'player', height: 3 }
    const state = baseState(board, { row: 4, col: 2 })

    const result = applyPlayerMove(state, { kind: 'pass' })

    expect(result.board[4][2]).toEqual({ owner: 'player', height: 3 })
    expect(result.lastMovedStackHeight).toBe(3)
    expect(result.selectedStack).toBeNull()
  })

  it('moves the stack to the destination cell', () => {
    const board = emptyBoard()
    board[4][2] = { owner: 'player', height: 2 }
    const state = baseState(board, { row: 4, col: 2 })

    const result = applyPlayerMove(state, { kind: 'move', row: 3, col: 1 })

    expect(result.board[4][2]).toBeNull()
    expect(result.board[3][1]).toEqual({ owner: 'player', height: 2 })
    expect(result.lastMovedStackHeight).toBe(2)
  })

  it('scores the stack into the Sky and clears the cell', () => {
    const board = emptyBoard()
    board[0][2] = { owner: 'player', height: 4 }
    const state = baseState(board, { row: 0, col: 2 })

    const result = applyPlayerMove(state, { kind: 'sky' })

    expect(result.board[0][2]).toBeNull()
    expect(result.pools.sky).toBe(4)
    expect(result.lastMovedStackHeight).toBe(4)
  })
})
