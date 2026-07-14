export const BOARD_SIZE = 5

export interface Coord {
  row: number
  col: number
}

export type Owner = 'player' | 'bear'

export interface Stack {
  owner: Owner
  height: number
}

export type Cell = Stack | null

/** board[row][col]. row 0 = top row (Bear start, adjacent to Sky/Cave). row 4 = bottom row (player start, adjacent to Pit/Ground). */
export type Board = Cell[][]

export interface Pools {
  sky: number
  pit: number
  cave: number
  /** Bear pieces currently held off-board after falling past the bottom edge this Bear turn, as a list of intact stack heights (provenance only — rain-back always treats them as loose pieces). */
  ground: number[]
}

export type Destination =
  | { kind: 'pass' }
  | { kind: 'move'; row: number; col: number }
  | { kind: 'sky' }

export type Phase = 'player-turn' | 'bear-turn-animating' | 'game-over'

export type GameOverResult = 'win' | 'superior-win' | 'loss'

export interface CaptureOutcome {
  bearLost: number
  playerLost: number
  remainingOwner: Owner | null
  remainingHeight: number
}

export type BlankReason = 'six' | 'no-bear-stack-empty-cave'

export type BearEvent =
  | { kind: 'blank'; die: number; reason: BlankReason }
  | { kind: 'move'; die: number; from: Coord; to: Coord; merged: boolean }
  | ({ kind: 'capture'; die: number; at: Coord; from: Coord | null } & CaptureOutcome)
  | { kind: 'spawn'; die: number; col: number; fromCave: number }
  | { kind: 'toGround'; die: number; from: Coord; height: number }
  | { kind: 'rainDrop'; roll: number; col?: number; toCave: boolean; capture?: CaptureOutcome }

export interface GameState {
  board: Board
  pools: Pools
  turn: 'player' | 'bear'
  phase: Phase
  selectedStack: Coord | null
  legalDestinations: Destination[]
  lastMovedStackHeight: number | null
  bearEventQueue: BearEvent[]
  bearEventIndex: number
  preBearBoardSnapshot: Board | null
  score: number
  gameOverResult: GameOverResult | null
  /** Human-readable turn-by-turn history, newest last, capped in length — shown in the on-screen log so a confusing turn can be pasted verbatim for debugging. */
  log: string[]
}

export interface Stats {
  bestScore: number
  gamesPlayed: number
}
