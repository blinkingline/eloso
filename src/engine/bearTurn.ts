import { BOARD_SIZE, type Board, type BearEvent, type CaptureOutcome, type Cell, type Pools, type Stack } from '../types'
import type { RollFn } from './setup'

/**
 * Pairs off pieces 1:1 between a Bear stack and a player stack meeting on the same cell.
 * Paired pieces are reported as bearLost/playerLost (caller routes them to Cave/Pit). Any
 * surplus from the taller stack remains on the cell under its own owner; an exact tie empties it.
 */
export function resolveCapture(bear: Stack, player: Stack): { cell: Cell; outcome: CaptureOutcome } {
  const pairs = Math.min(bear.height, player.height)
  let cell: Cell = null
  if (bear.height > player.height) {
    cell = { owner: 'bear', height: bear.height - player.height }
  } else if (player.height > bear.height) {
    cell = { owner: 'player', height: player.height - bear.height }
  }
  return {
    cell,
    outcome: {
      bearLost: pairs,
      playerLost: pairs,
      remainingOwner: cell ? cell.owner : null,
      remainingHeight: cell ? cell.height : 0,
    },
  }
}

/**
 * Resolves one full Bear turn: sorts the rolled dice ascending, then executes each one in turn,
 * always re-deriving column state from the live (already-mutated-by-earlier-dice) board — never
 * batch-classified up front. This is what makes an early die spawning a column and a later die
 * on the same column then moving that fresh spawn "just work" with no special-casing. A rolled 6
 * is a blank no-op here (unlike setup, where 6 always rerolls). After all dice resolve, any pieces
 * that fell off the bottom edge this turn are rained back into the top row.
 */
export function resolveBearTurn(
  board: Board,
  pools: Pools,
  dice: number[],
  rollFn: RollFn,
): { board: Board; pools: Pools; events: BearEvent[] } {
  let workingBoard: Board = board.map((row) => row.slice())
  let workingPools: Pools = { ...pools, ground: [...pools.ground] }
  const events: BearEvent[] = []

  const sorted = [...dice].sort((a, b) => a - b)

  for (const die of sorted) {
    if (die === 6) {
      events.push({ kind: 'blank', die, reason: 'six' })
      continue
    }

    const col = die - 1
    const bearRows: number[] = []
    for (let row = 0; row < BOARD_SIZE; row++) {
      const cell = workingBoard[row][col]
      if (cell && cell.owner === 'bear') bearRows.push(row)
    }

    if (bearRows.length === 0) {
      // Empty column: spawn a new stack in the top row from up to 5 Cave pieces.
      if (workingPools.cave === 0) {
        events.push({ kind: 'blank', die, reason: 'no-bear-stack-empty-cave' })
        continue
      }
      const pulled = Math.min(5, workingPools.cave)
      workingPools = { ...workingPools, cave: workingPools.cave - pulled }
      const targetCell = workingBoard[0][col]
      if (targetCell && targetCell.owner === 'player') {
        const { cell, outcome } = resolveCapture({ owner: 'bear', height: pulled }, targetCell)
        workingBoard[0][col] = cell
        workingPools = {
          ...workingPools,
          cave: workingPools.cave + outcome.bearLost,
          pit: workingPools.pit + outcome.playerLost,
        }
        events.push({ kind: 'capture', die, at: { row: 0, col }, from: null, ...outcome })
      } else {
        workingBoard[0][col] = { owner: 'bear', height: pulled }
        events.push({ kind: 'spawn', die, col, fromCave: pulled })
      }
      continue
    }

    // Basic (1 Bear stack) and Double Column (2+) both advance only the topmost stack
    // (smallest row index = closest to the Sky). With exactly 1 stack in the column, the
    // destination cell can never hold another Bear stack, so the branches below are safe for both.
    const stackRow = bearRows[0]
    const stack = workingBoard[stackRow][col] as Stack
    const toRow = stackRow + 1

    if (toRow >= BOARD_SIZE) {
      workingBoard[stackRow][col] = null
      workingPools = { ...workingPools, ground: [...workingPools.ground, stack.height] }
      events.push({ kind: 'toGround', die, from: { row: stackRow, col }, height: stack.height })
      continue
    }

    const destCell = workingBoard[toRow][col]
    if (destCell === null) {
      workingBoard[stackRow][col] = null
      workingBoard[toRow][col] = stack
      events.push({ kind: 'move', die, from: { row: stackRow, col }, to: { row: toRow, col }, merged: false })
    } else if (destCell.owner === 'bear') {
      const merged: Stack = { owner: 'bear', height: destCell.height + stack.height }
      workingBoard[stackRow][col] = null
      workingBoard[toRow][col] = merged
      events.push({ kind: 'move', die, from: { row: stackRow, col }, to: { row: toRow, col }, merged: true })
    } else {
      const { cell, outcome } = resolveCapture(stack, destCell)
      workingBoard[stackRow][col] = null
      workingBoard[toRow][col] = cell
      workingPools = {
        ...workingPools,
        cave: workingPools.cave + outcome.bearLost,
        pit: workingPools.pit + outcome.playerLost,
      }
      events.push({ kind: 'capture', die, at: { row: toRow, col }, from: { row: stackRow, col }, ...outcome })
    }
  }

  // Raining back: every piece that fell off the bottom edge this turn is redistributed into the
  // top row one at a time. Unlike setup, a 6 (or a roll that would push a top-row stack above
  // height 5) sends that single piece straight to the Cave with no reroll — every roll here
  // consumes exactly one Ground piece, one way or another.
  const groundPieceCount = workingPools.ground.reduce((sum, height) => sum + height, 0)
  workingPools = { ...workingPools, ground: [] }

  for (let i = 0; i < groundPieceCount; i++) {
    const roll = rollFn()
    if (roll === 6) {
      workingPools = { ...workingPools, cave: workingPools.cave + 1 }
      events.push({ kind: 'rainDrop', roll, toCave: true })
      continue
    }

    const col = roll - 1
    const existing = workingBoard[0][col]

    if (existing && existing.owner === 'player') {
      const { cell, outcome } = resolveCapture({ owner: 'bear', height: 1 }, existing)
      workingBoard[0][col] = cell
      workingPools = {
        ...workingPools,
        cave: workingPools.cave + outcome.bearLost,
        pit: workingPools.pit + outcome.playerLost,
      }
      events.push({ kind: 'rainDrop', roll, col, toCave: false, capture: outcome })
      continue
    }

    const existingHeight = existing ? existing.height : 0
    if (existingHeight >= 5) {
      workingPools = { ...workingPools, cave: workingPools.cave + 1 }
      events.push({ kind: 'rainDrop', roll, col, toCave: true })
      continue
    }

    workingBoard[0][col] = { owner: 'bear', height: existingHeight + 1 }
    events.push({ kind: 'rainDrop', roll, col, toCave: false })
  }

  return { board: workingBoard, pools: workingPools, events }
}
