import type { Board } from '../types'
import type { BearEvent } from '../types'

/**
 * Re-applies a prefix of a Bear turn's event queue to a board snapshot, purely for UI animation
 * purposes. `resolveBearTurn` already computed the final board synchronously; this lets the Board
 * component display the board as it looked after N of the turn's events instead of jumping
 * straight to the end. Pool counts are not replayed here — they're small and shown at their final
 * value throughout the animation, which is a reasonable simplification since the board (where
 * pieces visibly move/merge/capture) is what actually needs the step-by-step illusion.
 */
export function applyBearEvents(board: Board, events: BearEvent[]): Board {
  let working = board.map((row) => row.slice())

  for (const event of events) {
    switch (event.kind) {
      case 'blank':
        break

      case 'move': {
        const from = working[event.from.row][event.from.col]
        if (event.merged) {
          const existing = working[event.to.row][event.to.col]
          const height = (existing?.height ?? 0) + (from?.height ?? 0)
          working[event.to.row][event.to.col] = { owner: 'bear', height }
        } else {
          working[event.to.row][event.to.col] = from
        }
        working[event.from.row][event.from.col] = null
        break
      }

      case 'capture': {
        if (event.from) {
          working[event.from.row][event.from.col] = null
        }
        working[event.at.row][event.at.col] = event.remainingOwner
          ? { owner: event.remainingOwner, height: event.remainingHeight }
          : null
        break
      }

      case 'spawn': {
        working[0][event.col] = { owner: 'bear', height: event.fromCave }
        break
      }

      case 'toGround': {
        working[event.from.row][event.from.col] = null
        break
      }

      case 'rainDrop': {
        if (event.col === undefined) break // rolled a 6, no column touched
        if (event.capture) {
          working[0][event.col] = event.capture.remainingOwner
            ? { owner: event.capture.remainingOwner, height: event.capture.remainingHeight }
            : null
        } else if (!event.toCave) {
          const existing = working[0][event.col]
          const height = existing?.owner === 'bear' ? existing.height : 0
          working[0][event.col] = { owner: 'bear', height: height + 1 }
        }
        break
      }
    }
  }

  return working
}
