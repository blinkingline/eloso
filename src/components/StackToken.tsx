import type { Stack } from '../types'

const OWNER_COLOR: Record<Stack['owner'], string> = {
  player: 'bg-amber-500 text-amber-950 border-amber-300',
  bear: 'bg-slate-600 text-slate-50 border-slate-400',
}

export function StackToken({ stack, animate }: { stack: Stack; animate?: boolean }) {
  return (
    <div
      className={`flex h-full w-full items-center justify-center rounded-full border-2 font-bold shadow-md ${OWNER_COLOR[stack.owner]} ${animate ? 'animate-pop' : ''}`}
      style={{ fontSize: '1.1rem' }}
    >
      {stack.height}
    </div>
  )
}
