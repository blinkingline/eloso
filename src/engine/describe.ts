import type { BearEvent, Coord, Destination, Owner, Stack } from '../types'

const colLabel = (col: number) => col + 1
const rowLabel = (row: number) => row + 1
const coordLabel = (c: Coord) => `(row ${rowLabel(c.row)}, col ${colLabel(c.col)})`
const ownerLabel = (owner: Owner) => (owner === 'player' ? 'player' : 'Bear')

export function describePlayerMove(stack: Stack, from: Coord, destination: Destination): string {
  const stackLabel = `${ownerLabel(stack.owner)} stack of ${stack.height} at ${coordLabel(from)}`
  switch (destination.kind) {
    case 'pass':
      return `You pass, designating the ${stackLabel} (Bear will roll ${stack.height} dice).`
    case 'sky':
      return `You move the ${stackLabel} into the Sky! (+${stack.height} to score)`
    case 'move':
      return `You move the ${stackLabel} to (row ${rowLabel(destination.row)}, col ${colLabel(destination.col)}).`
  }
}

export function describeBearEvent(event: BearEvent): string {
  switch (event.kind) {
    case 'blank':
      if (event.reason === 'six') {
        return `Die ${event.die}: rolled a 6 — always blank during the Bear's turn.`
      }
      return `Die ${event.die}: column ${event.die} has no Bear stack and the Cave is empty — no effect.`

    case 'move':
      return `Die ${event.die}: Bear stack moves from ${coordLabel(event.from)} to ${coordLabel(event.to)}${
        event.merged ? ', merging with the stack already there' : ''
      }.`

    case 'capture': {
      const remainder = event.remainingOwner
        ? `${event.remainingHeight} ${ownerLabel(event.remainingOwner)} piece(s) remain on the cell`
        : 'the cell is now empty'
      const origin = event.from ? `from ${coordLabel(event.from)} ` : ''
      return `Die ${event.die}: Bear stack ${origin}captures at ${coordLabel(event.at)} — ${event.bearLost} Bear piece(s) to the Cave, ${event.playerLost} player piece(s) to the Pit, ${remainder}.`
    }

    case 'spawn':
      return `Die ${event.die}: column ${colLabel(event.col)} had no Bear stack — spawns a new stack of ${event.fromCave} from the Cave.`

    case 'toGround':
      return `Die ${event.die}: Bear stack at ${coordLabel(event.from)} (height ${event.height}) falls off the bottom edge to the Ground.`

    case 'rainDrop': {
      if (event.col === undefined) {
        return `Rain-back roll ${event.roll}: goes straight to the Cave (rolled a 6).`
      }
      if (event.capture) {
        const remainder = event.capture.remainingOwner
          ? `${event.capture.remainingHeight} ${ownerLabel(event.capture.remainingOwner)} piece(s) remain`
          : 'the cell is now empty'
        return `Rain-back roll ${event.roll}: lands on column ${colLabel(event.col)}'s top row and captures — ${event.capture.bearLost} to Cave, ${event.capture.playerLost} to Pit, ${remainder}.`
      }
      if (event.toCave) {
        return `Rain-back roll ${event.roll}: column ${colLabel(event.col)}'s top-row stack is already at height 5 — goes to the Cave instead.`
      }
      return `Rain-back roll ${event.roll}: adds a piece to column ${colLabel(event.col)}'s top-row Bear stack.`
    }
  }
}
