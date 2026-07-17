import { useEffect, useRef, useState } from 'react'
import type { Board as BoardType, Coord, Destination } from '../types'
import { BOARD_SIZE } from '../types'
import { StackToken } from './StackToken'

export const TILE_SIZE = 72
const MIN_SCALE = 0.4
const LABEL_HEIGHT = 18
const LABEL_GAP = 4
const SKY_BUTTON_HEIGHT = TILE_SIZE - 8
const SKY_BUTTON_TOP = -TILE_SIZE + 4
// Reserved space above the board (unscaled) for the Sky-exit button, so it never overlaps the Sky
// pool panel rendered above the Board component. Column labels sit below the board instead, where
// nothing else competes for the space, so they can hug the board edge.
const TOP_MARGIN = -SKY_BUTTON_TOP + 8
const BOTTOM_PAD = LABEL_GAP + LABEL_HEIGHT + 8

export function Board({
  board,
  selectedStack,
  legalDestinations,
  interactive,
  onSelectStack,
  onChooseDestination,
}: {
  board: BoardType
  selectedStack: Coord | null
  legalDestinations: Destination[]
  interactive: boolean
  onSelectStack: (row: number, col: number) => void
  onChooseDestination: (destination: Destination) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const size = BOARD_SIZE * TILE_SIZE

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const compute = () => {
      const pad = 16
      const factor = Math.min((el.clientWidth - pad) / size, (el.clientHeight - pad) / size, 1)
      setScale(Math.max(factor, MIN_SCALE))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    return () => ro.disconnect()
  }, [size])

  const moveDestinations = legalDestinations.filter((d) => d.kind === 'move') as Extract<
    Destination,
    { kind: 'move' }
  >[]
  const skyAvailable = legalDestinations.some((d) => d.kind === 'sky')

  return (
    <div
      ref={containerRef}
      className="relative flex-1"
      style={{ minHeight: (size + TOP_MARGIN + BOTTOM_PAD) * scale }}
    >
      <div
        className="absolute left-1/2"
        style={{
          top: TOP_MARGIN * scale,
          width: size,
          height: size,
          transform: `translate(-50%, 0) scale(${scale})`,
          transformOrigin: 'top center',
        }}
      >
        {Array.from({ length: BOARD_SIZE }, (_, col) => (
          <div
            key={`col-label-${col}`}
            className="absolute flex items-center justify-center text-xs font-semibold text-slate-400"
            style={{ left: col * TILE_SIZE, top: size + LABEL_GAP, width: TILE_SIZE, height: LABEL_HEIGHT }}
          >
            {col + 1}
          </div>
        ))}

        {skyAvailable && selectedStack && (
          <button
            aria-label="Move into the Sky"
            onClick={() => onChooseDestination({ kind: 'sky' })}
            className="absolute flex items-center justify-center rounded-lg border-2 border-dashed border-sky-300 bg-sky-200/20 text-sky-100 hover:bg-sky-200/40 transition-colors animate-pop"
            style={{
              left: selectedStack.col * TILE_SIZE + 4,
              top: SKY_BUTTON_TOP,
              width: SKY_BUTTON_HEIGHT,
              height: SKY_BUTTON_HEIGHT,
            }}
          >
            ↑ Sky
          </button>
        )}

        <div
          className="absolute rounded-lg bg-emerald-900/40 border border-emerald-700/40"
          style={{ width: size, height: size }}
        />

        {board.map((rowCells, row) =>
          rowCells.map((cell, col) => {
            const isSelected = selectedStack?.row === row && selectedStack?.col === col
            return (
              <div
                key={`${row}-${col}`}
                className="absolute"
                style={{ left: col * TILE_SIZE, top: row * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
              >
                <div
                  className={`absolute inset-1 rounded-md ${(row + col) % 2 === 0 ? 'bg-emerald-800/50' : 'bg-emerald-800/30'} ${isSelected ? 'ring-2 ring-amber-300' : ''}`}
                />
                {cell && (
                  <button
                    aria-label={`${cell.owner} stack of ${cell.height} at row ${row}, column ${col}`}
                    disabled={!interactive || cell.owner !== 'player'}
                    onClick={() => onSelectStack(row, col)}
                    className="absolute inset-2 disabled:cursor-default"
                    style={{ cursor: cell.owner === 'player' && interactive ? 'pointer' : 'default' }}
                  >
                    <StackToken stack={cell} />
                  </button>
                )}
              </div>
            )
          }),
        )}

        {moveDestinations.map((d) => (
          <button
            key={`dest-${d.row}-${d.col}`}
            aria-label={`Move to row ${d.row}, column ${d.col}`}
            onClick={() => onChooseDestination(d)}
            className="absolute rounded-md border-2 border-dashed border-amber-300/80 bg-amber-200/10 hover:bg-amber-200/30 transition-colors"
            style={{
              left: d.col * TILE_SIZE + 4,
              top: d.row * TILE_SIZE + 4,
              width: TILE_SIZE - 8,
              height: TILE_SIZE - 8,
            }}
          />
        ))}
      </div>
    </div>
  )
}
