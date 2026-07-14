import { BOARD_SIZE, type Board } from '../../types'
import type { RollFn } from '../setup'

export function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () => new Array(BOARD_SIZE).fill(null))
}

/** A rollFn that yields a fixed scripted sequence and throws if called more times than scripted (catches unexpected extra rolls). */
export function scriptedRoll(values: number[]): RollFn {
  let i = 0
  return () => {
    if (i >= values.length) throw new Error(`scriptedRoll exhausted after ${values.length} calls`)
    return values[i++]
  }
}
