import { BOARD_SIZE, type Board, type Coord, type Destination, type GameState } from '../types'

const RAY_DIRECTIONS: Coord[] = [
  { row: -1, col: -1 },
  { row: -1, col: 1 },
  { row: 1, col: -1 },
  { row: 1, col: 1 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
]

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE
}

/**
 * Legal destinations for the stack at `coord`: a "pass" (move 0 spaces), any empty cell
 * reachable via a clear diagonal or lateral ray up to the stack's height, and — only from
 * the top row — an unconstrained exit into the Sky.
 */
export function getLegalDestinations(board: Board, coord: Coord): Destination[] {
  const stack = board[coord.row][coord.col]
  if (!stack) return []

  const destinations: Destination[] = [{ kind: 'pass' }]

  for (const dir of RAY_DIRECTIONS) {
    for (let dist = 1; dist <= stack.height; dist++) {
      const row = coord.row + dir.row * dist
      const col = coord.col + dir.col * dist
      if (!inBounds(row, col)) break
      if (board[row][col] !== null) break
      destinations.push({ kind: 'move', row, col })
    }
  }

  if (coord.row === 0) {
    destinations.push({ kind: 'sky' })
  }

  return destinations
}

/**
 * Applies the player's chosen destination for the currently selected stack: mutates board/pools
 * (via a shallow copy), records the moved stack's height (needed for the Bear's dice count, even
 * on a pass), and clears selection state. Turn/phase transitions are the reducer's responsibility.
 */
export function applyPlayerMove(state: GameState, destination: Destination): GameState {
  const from = state.selectedStack
  if (!from) return state
  const stack = state.board[from.row][from.col]
  if (!stack) return state

  const board = state.board.map((row) => row.slice())
  let pools = state.pools

  if (destination.kind === 'move') {
    board[from.row][from.col] = null
    board[destination.row][destination.col] = stack
  } else if (destination.kind === 'sky') {
    board[from.row][from.col] = null
    pools = { ...pools, sky: pools.sky + stack.height }
  }
  // 'pass' leaves the board untouched.

  return {
    ...state,
    board,
    pools,
    lastMovedStackHeight: stack.height,
    selectedStack: null,
    legalDestinations: [],
  }
}
