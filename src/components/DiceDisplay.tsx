export function DiceDisplay({ dice, activeIndex }: { dice: number[]; activeIndex: number }) {
  if (dice.length === 0) return null
  return (
    <div className="flex items-center justify-center gap-2">
      {dice.map((die, i) => (
        <div
          key={i}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border-2 font-bold text-lg ${
            i === activeIndex
              ? 'border-red-400 bg-red-500/30 text-red-100 animate-roll'
              : i < activeIndex
                ? 'border-slate-500 bg-slate-700/60 text-slate-300'
                : 'border-slate-600 bg-slate-800/40 text-slate-500'
          }`}
        >
          {die === 6 ? '·' : die}
        </div>
      ))}
    </div>
  )
}
