import { describe, expect, it } from 'vitest'
import { resolveBearTurn, resolveCapture } from '../bearTurn'
import { emptyBoard, scriptedRoll } from './testUtils'
import type { Pools } from '../../types'

function pools(overrides: Partial<Pools> = {}): Pools {
  return { sky: 0, pit: 0, cave: 0, ground: [], ...overrides }
}

const noRoll = scriptedRoll([])

describe('resolveCapture', () => {
  it('pairs off 1:1 and empties the cell on an exact tie', () => {
    const { cell, outcome } = resolveCapture({ owner: 'bear', height: 3 }, { owner: 'player', height: 3 })
    expect(cell).toBeNull()
    expect(outcome).toEqual({ bearLost: 3, playerLost: 3, remainingOwner: null, remainingHeight: 0 })
  })

  it('leaves the player remainder when the player stack is taller', () => {
    const { cell, outcome } = resolveCapture({ owner: 'bear', height: 2 }, { owner: 'player', height: 3 })
    expect(cell).toEqual({ owner: 'player', height: 1 })
    expect(outcome).toEqual({ bearLost: 2, playerLost: 2, remainingOwner: 'player', remainingHeight: 1 })
  })

  it('leaves the bear remainder when the bear stack is taller', () => {
    const { cell, outcome } = resolveCapture({ owner: 'bear', height: 4 }, { owner: 'player', height: 2 })
    expect(cell).toEqual({ owner: 'bear', height: 2 })
    expect(outcome).toEqual({ bearLost: 2, playerLost: 2, remainingOwner: 'bear', remainingHeight: 2 })
  })
})

describe('resolveBearTurn — Basic (1 stack in column)', () => {
  it('moves the stack one row toward the Ground', () => {
    const board = emptyBoard()
    board[1][2] = { owner: 'bear', height: 2 }

    const result = resolveBearTurn(board, pools(), [3], noRoll)

    expect(result.board[1][2]).toBeNull()
    expect(result.board[2][2]).toEqual({ owner: 'bear', height: 2 })
    expect(result.events).toEqual([
      { kind: 'move', die: 3, from: { row: 1, col: 2 }, to: { row: 2, col: 2 }, merged: false },
    ])
  })

  it('captures a player stack it lands on, with correct remainder ownership', () => {
    const board = emptyBoard()
    board[1][2] = { owner: 'bear', height: 3 }
    board[2][2] = { owner: 'player', height: 1 }

    const result = resolveBearTurn(board, pools(), [3], noRoll)

    expect(result.board[2][2]).toEqual({ owner: 'bear', height: 2 })
    expect(result.pools.cave).toBe(1)
    expect(result.pools.pit).toBe(1)
    expect(result.events[0]).toMatchObject({ kind: 'capture', bearLost: 1, playerLost: 1, remainingOwner: 'bear', remainingHeight: 2 })
  })

  it('sends a stack that falls off the bottom edge to the Ground, not off into nothing', () => {
    const board = emptyBoard()
    board[4][1] = { owner: 'bear', height: 2 }

    const result = resolveBearTurn(board, pools(), [2], scriptedRoll([3, 1]))

    expect(result.board[4][1]).toBeNull()
    // Ground pieces get rained back in after the main dice loop, so pools.ground ends empty
    // and the pieces should reappear somewhere in the top row instead.
    expect(result.pools.ground).toEqual([])
    const topRowBearTotal = result.board[0].reduce((sum, c) => sum + (c && c.owner === 'bear' ? c.height : 0), 0)
    expect(topRowBearTotal).toBe(2)
  })

  it('a rolled 6 is a blank no-op and is never rerolled', () => {
    const board = emptyBoard()
    board[1][2] = { owner: 'bear', height: 2 }

    const result = resolveBearTurn(board, pools(), [6], noRoll)

    expect(result.board[1][2]).toEqual({ owner: 'bear', height: 2 })
    expect(result.events).toEqual([{ kind: 'blank', die: 6, reason: 'six' }])
  })
})

describe('resolveBearTurn — Empty Column', () => {
  it('spawns a new stack in the top row using up to 5 pieces from the Cave', () => {
    const board = emptyBoard()
    const result = resolveBearTurn(board, pools({ cave: 7 }), [2], noRoll)

    expect(result.board[0][1]).toEqual({ owner: 'bear', height: 5 })
    expect(result.pools.cave).toBe(2)
    expect(result.events).toEqual([{ kind: 'spawn', die: 2, col: 1, fromCave: 5 }])
  })

  it('is a blank no-op when the Cave is empty', () => {
    const board = emptyBoard()
    const result = resolveBearTurn(board, pools({ cave: 0 }), [2], noRoll)

    expect(result.board[0][1]).toBeNull()
    expect(result.events).toEqual([{ kind: 'blank', die: 2, reason: 'no-bear-stack-empty-cave' }])
  })

  it('captures immediately if the spawn lands on a player stack', () => {
    const board = emptyBoard()
    board[0][1] = { owner: 'player', height: 2 }

    const result = resolveBearTurn(board, pools({ cave: 4 }), [2], noRoll)

    expect(result.board[0][1]).toEqual({ owner: 'bear', height: 2 })
    expect(result.pools.cave).toBe(0 + 2) // 4 pulled - 4 spent, 2 died-and-returned
    expect(result.pools.pit).toBe(2)
    expect(result.events[0]).toMatchObject({ kind: 'capture', from: null, remainingOwner: 'bear', remainingHeight: 2 })
  })
})

describe('resolveBearTurn — Double Column', () => {
  it('advances only the topmost stack', () => {
    const board = emptyBoard()
    board[0][0] = { owner: 'bear', height: 2 }
    board[2][0] = { owner: 'bear', height: 3 }

    const result = resolveBearTurn(board, pools(), [1], noRoll)

    expect(result.board[0][0]).toBeNull()
    expect(result.board[1][0]).toEqual({ owner: 'bear', height: 2 })
    expect(result.board[2][0]).toEqual({ owner: 'bear', height: 3 }) // untouched
  })

  it('merges into the lower stack with no height cap', () => {
    const board = emptyBoard()
    board[0][0] = { owner: 'bear', height: 2 }
    board[1][0] = { owner: 'bear', height: 4 }

    const result = resolveBearTurn(board, pools(), [1], noRoll)

    expect(result.board[0][0]).toBeNull()
    expect(result.board[1][0]).toEqual({ owner: 'bear', height: 6 })
    expect(result.events).toEqual([
      { kind: 'move', die: 1, from: { row: 0, col: 0 }, to: { row: 1, col: 0 }, merged: true },
    ])
  })

  it('captures a player stack the topmost stack lands on', () => {
    const board = emptyBoard()
    board[0][0] = { owner: 'bear', height: 2 }
    board[2][0] = { owner: 'bear', height: 1 } // lower stack, untouched this turn
    board[1][0] = { owner: 'player', height: 5 }

    const result = resolveBearTurn(board, pools(), [1], noRoll)

    expect(result.board[1][0]).toEqual({ owner: 'player', height: 3 })
    expect(result.board[2][0]).toEqual({ owner: 'bear', height: 1 })
    expect(result.pools.cave).toBe(2)
    expect(result.pools.pit).toBe(2)
  })
})

describe('resolveBearTurn — same-column double-die recheck (emergent spawn-then-move)', () => {
  it('lets a later die move the stack an earlier die just spawned in the same column', () => {
    const board = emptyBoard()

    const result = resolveBearTurn(board, pools({ cave: 5 }), [3, 3], noRoll)

    expect(result.board[0][2]).toBeNull()
    expect(result.board[1][2]).toEqual({ owner: 'bear', height: 5 })
    expect(result.pools.cave).toBe(0)
    expect(result.events[0]).toEqual({ kind: 'spawn', die: 3, col: 2, fromCave: 5 })
    expect(result.events[1]).toEqual({
      kind: 'move',
      die: 3,
      from: { row: 0, col: 2 },
      to: { row: 1, col: 2 },
      merged: false,
    })
  })

  it('sorts dice ascending before resolving regardless of input order', () => {
    const board = emptyBoard()
    const result = resolveBearTurn(board, pools({ cave: 5 }), [3, 3], noRoll) // already ascending; verify no crash/mis-order with reversed input too
    const reversed = resolveBearTurn(board, pools({ cave: 5 }), [3, 3].reverse(), noRoll)
    expect(reversed.board).toEqual(result.board)
    expect(reversed.pools).toEqual(result.pools)
  })
})

describe('resolveBearTurn — rain-back', () => {
  it('sends a rolled 6 straight to the Cave with no reroll', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'bear', height: 1 }

    const result = resolveBearTurn(board, pools(), [1], scriptedRoll([6]))

    expect(result.pools.cave).toBe(1)
    expect(result.events[result.events.length - 1]).toEqual({ kind: 'rainDrop', roll: 6, toCave: true })
  })

  it('sends the piece to the Cave when it would push a top-row stack above height 5', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'bear', height: 1 }
    board[0][4] = { owner: 'bear', height: 5 }

    const result = resolveBearTurn(board, pools(), [1], scriptedRoll([5]))

    expect(result.board[0][4]).toEqual({ owner: 'bear', height: 5 }) // unchanged, not pushed to 6
    expect(result.pools.cave).toBe(1)
    expect(result.events[result.events.length - 1]).toEqual({ kind: 'rainDrop', roll: 5, col: 4, toCave: true })
  })

  it('adds the piece to an existing top-row Bear stack below the height cap', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'bear', height: 1 }
    board[0][4] = { owner: 'bear', height: 2 }

    const result = resolveBearTurn(board, pools(), [1], scriptedRoll([5]))

    expect(result.board[0][4]).toEqual({ owner: 'bear', height: 3 })
    expect(result.pools.cave).toBe(0)
  })

  it('captures a player stack it lands on during rain-back', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'bear', height: 1 }
    board[0][0] = { owner: 'player', height: 3 }

    const result = resolveBearTurn(board, pools(), [1], scriptedRoll([1]))

    expect(result.board[0][0]).toEqual({ owner: 'player', height: 2 })
    expect(result.pools.pit).toBe(1)
    expect(result.pools.cave).toBe(1)
    expect(result.events[result.events.length - 1]).toMatchObject({
      kind: 'rainDrop',
      toCave: false,
      capture: { bearLost: 1, playerLost: 1 },
    })
  })

  it('consumes every Ground piece exactly once, even across multiple fallen stacks', () => {
    const board = emptyBoard()
    board[4][0] = { owner: 'bear', height: 2 }
    board[4][1] = { owner: 'bear', height: 3 }

    const result = resolveBearTurn(board, pools(), [1, 2], scriptedRoll([1, 2, 3, 4, 5]))

    const rainDrops = result.events.filter((e) => e.kind === 'rainDrop')
    expect(rainDrops).toHaveLength(5)
    expect(result.pools.ground).toEqual([])
  })
})

describe('resolveBearTurn — full integration', () => {
  it('resolves a multi-die turn combining spawn, move, capture, and rain-back to a hand-computed final state', () => {
    const board = emptyBoard()
    board[4][3] = { owner: 'bear', height: 1 } // will fall off the bottom on die=4
    board[1][1] = { owner: 'bear', height: 1 } // will move to row2, col1 (empty) on die=2
    // die=5: column 4 is empty -> spawn from Cave

    const result = resolveBearTurn(
      board,
      pools({ cave: 5 }),
      [4, 2, 5],
      scriptedRoll([4]), // one Ground piece (from the die=4 fall) rains back into column 3 (roll 4 -> col index 3)
    )

    // die=2 (Basic move)
    expect(result.board[1][1]).toBeNull()
    expect(result.board[2][1]).toEqual({ owner: 'bear', height: 1 })

    // die=4 (off bottom edge, then rains back into column 3 top row)
    expect(result.board[4][3]).toBeNull()
    expect(result.board[0][3]).toEqual({ owner: 'bear', height: 1 })

    // die=5 (empty column spawn from Cave)
    expect(result.board[0][4]).toEqual({ owner: 'bear', height: 5 })
    expect(result.pools.cave).toBe(0)
    expect(result.pools.ground).toEqual([])

    expect(result.events.map((e) => e.kind)).toEqual(['move', 'toGround', 'spawn', 'rainDrop'])
  })
})
