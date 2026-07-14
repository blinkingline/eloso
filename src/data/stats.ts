import type { Stats } from '../types'

const KEY = 'eloso-stats'

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { bestScore: 0, gamesPlayed: 0 }
    const parsed = JSON.parse(raw)
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
    }
  } catch {
    return { bestScore: 0, gamesPlayed: 0 }
  }
}

export function recordGame(score: number): Stats {
  const current = loadStats()
  const updated: Stats = {
    bestScore: Math.max(current.bestScore, score),
    gamesPlayed: current.gamesPlayed + 1,
  }
  localStorage.setItem(KEY, JSON.stringify(updated))
  return updated
}
