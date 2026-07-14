import { BOARD_SIZE, type Board, type Owner } from '../types'

export type RollFn = () => number

export function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1
}

/**
 * Places 1 piece per column (5 total), then rolls a d6 for each of the remaining 7 pieces:
 * 1-5 adds to that column unless it's already height 5 (reroll), 6 always rerolls.
 * Returns the 5 final column heights (1-5 each, summing to 12).
 */
export function generateSetupStacks(rollFn: RollFn): number[] {
  const heights = new Array(BOARD_SIZE).fill(1) as number[]
  let remaining = 12 - BOARD_SIZE
  while (remaining > 0) {
    const roll = rollFn()
    if (roll === 6) continue
    const col = roll - 1
    if (heights[col] >= 5) continue
    heights[col]++
    remaining--
  }
  return heights
}

export function buildInitialBoard(playerRoll: RollFn, bearRoll: RollFn): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    new Array(BOARD_SIZE).fill(null),
  )
  const playerHeights = generateSetupStacks(playerRoll)
  const bearHeights = generateSetupStacks(bearRoll)
  for (let col = 0; col < BOARD_SIZE; col++) {
    board[BOARD_SIZE - 1][col] = { owner: 'player' as Owner, height: playerHeights[col] }
    board[0][col] = { owner: 'bear' as Owner, height: bearHeights[col] }
  }
  return board
}
