import { describe, expect, it } from 'vitest'
import { resolveBearTurn } from '../bearTurn'
import { applyBearEvents } from '../replay'
import { emptyBoard, scriptedRoll } from './testUtils'
import type { Pools } from '../../types'

function pools(overrides: Partial<Pools> = {}): Pools {
  return { sky: 0, pit: 0, cave: 0, ground: [], ...overrides }
}

describe('applyBearEvents', () => {
  it('replaying the full event queue reproduces the exact final board resolveBearTurn computed', () => {
    const board = emptyBoard()
    board[4][3] = { owner: 'bear', height: 1 }
    board[1][1] = { owner: 'bear', height: 1 }
    board[0][0] = { owner: 'bear', height: 2 }
    board[1][0] = { owner: 'bear', height: 4 } // will merge with the above

    const result = resolveBearTurn(board, pools({ cave: 5 }), [4, 2, 5, 1], scriptedRoll([4]))

    const replayed = applyBearEvents(board, result.events)
    expect(replayed).toEqual(result.board)
  })

  it('a partial replay (mid-animation) never throws and stays a valid board shape', () => {
    const board = emptyBoard()
    board[0][0] = { owner: 'player', height: 3 }
    board[4][2] = { owner: 'bear', height: 1 }

    const result = resolveBearTurn(board, pools({ cave: 4 }), [1, 3], scriptedRoll([1]))

    for (let i = 0; i <= result.events.length; i++) {
      const partial = applyBearEvents(board, result.events.slice(0, i))
      expect(partial).toHaveLength(5)
      for (const row of partial) expect(row).toHaveLength(5)
    }
  })
})
