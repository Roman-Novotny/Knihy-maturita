import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { getLast, ago } from '../data/progress.js'

// „Kde jsem skončil“ – poslední otevřená knížka
export default function ContinueReading({ className = '' }) {
  const last = getLast()
  if (!last?.slug) return null
  return (
    <Link to={`/knihy/${last.slug}/cist`}
      className={`flex items-center gap-4 rounded-2xl border border-fuchsia-400/30 bg-gradient-to-r from-fuchsia-500/15 to-amber-400/10 p-4 transition-colors hover:border-fuchsia-400/60 ${className}`}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-amber-400 text-black"><BookOpen className="h-5 w-5" /></div>
      <div className="min-w-0 flex-1 text-left">
        <div className="text-xs uppercase tracking-wider text-fuchsia-200/80">Kde jsi skončil · {ago(last.at)}</div>
        <div className="truncate font-semibold text-white">{last.title}</div>
        <div className="truncate text-sm text-gray-400">Str. {last.page} z {last.pages}{last.section ? ` · ${last.section}` : ''}</div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400" style={{ width: `${last.pct}%` }} /></div>
      </div>
      <span className="shrink-0 text-sm font-semibold text-white">{last.pct} %</span>
    </Link>
  )
}
