import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, List, Settings2, Highlighter, X, Trash2 } from 'lucide-react'
import { getBookBySlug } from '../data/books/index.js'
import { hasText, loadText } from '../data/texts/index.js'

const THEMES = {
  papir: { name: 'Papír', bg: '#f6f1e7', fg: '#2a241c', mute: '#7a6f60', mark: 'rgba(255,196,0,.45)' },
  sepie: { name: 'Sépie', bg: '#efe0c4', fg: '#3b2f20', mute: '#7d6a4d', mark: 'rgba(255,170,60,.45)' },
  noc: { name: 'Noc', bg: '#14141a', fg: '#d9d6cf', mute: '#8b8a93', mark: 'rgba(217,70,239,.4)' },
}
const FONTS = {
  serif: { name: 'Patkové', css: "Georgia, 'Times New Roman', serif" },
  sans: { name: 'Bezpatkové', css: 'Inter, system-ui, sans-serif' },
}

function useStored(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init } catch { return init }
  })
  const set = useCallback((next) => {
    setV((prev) => {
      const val = typeof next === 'function' ? next(prev) : next
      try { localStorage.setItem(key, JSON.stringify(val)) } catch { /* nic */ }
      return val
    })
  }, [key])
  return [v, set]
}

// Odstavec s vyznačenými podtrženími
const SPEAKER = /^([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9][A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9 ,’'-]{1,40}?)(?=[.:]|\s\(|\s*$)/

function Para({ id, text, marks, color, drama }) {
  if (text.startsWith('## ')) return <h3 data-p={id} className="reader-sub">{text.slice(3)}</h3>
  if (text === '*') return <p data-p={id} style={{ textAlign: 'center' }}>*</p>
  const own = marks.filter((m) => m.p === id)
  const sp = drama && text.match(SPEAKER)
  if (sp && sp[1].replace(/[^A-ZÁ-Ž]/g, '').length >= 2 && !own.length) {
    return <p data-p={id}><b className="reader-speaker">{sp[1]}</b>{text.slice(sp[1].length)}</p>
  }
  if (text.startsWith('Pozn. ')) return <p data-p={id} style={{ fontSize: '.85em', opacity: .75 }}>{text}</p>
  if (!own.length) return <p data-p={id}>{text}</p>
  const parts = []
  let rest = text
  let key = 0
  own.forEach((m) => {
    const i = rest.indexOf(m.text)
    if (i < 0) return
    parts.push(rest.slice(0, i))
    parts.push(<mark key={key++} style={{ background: color, color: 'inherit', borderRadius: 3 }}>{m.text}</mark>)
    rest = rest.slice(i + m.text.length)
  })
  parts.push(rest)
  return <p data-p={id}>{parts}</p>
}

export default function Reader() {
  const { slug } = useParams()
  const book = getBookBySlug(slug)
  const [data, setData] = useState(null)
  const [settings, setSettings] = useStored('knihy-ctecka-nastaveni', { size: 19, theme: 'papir', font: 'serif' })
  const [pos, setPos] = useStored('knihy-ctecka-pozice-' + slug, 0)
  const [marks, setMarks] = useStored('knihy-ctecka-podtrzeni-' + slug, [])
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const [panel, setPanel] = useState(null) // 'toc' | 'set' | 'marks'
  const [sel, setSel] = useState(null)
  const [turn, setTurn] = useState('')
  const viewRef = useRef(null)
  const colRef = useRef(null)
  const touch = useRef(null)

  useEffect(() => { if (hasText(slug)) loadText(slug).then(setData) }, [slug])

  const th = THEMES[settings.theme] || THEMES.papir

  // přepočet stránek při změně velikosti, písma nebo okna
  const measure = useCallback(() => {
    const v = viewRef.current, c = colRef.current
    if (!v || !c) return
    const w = v.clientWidth
    const n = Math.max(1, Math.round(c.scrollWidth / w))
    setPages(n)
    setPage(Math.min(n - 1, Math.round(pos * (n - 1))))
  }, [pos])

  useLayoutEffect(() => { measure() }, [data, settings.size, settings.font, measure])
  useEffect(() => {
    const on = () => measure()
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [measure])

  const go = useCallback((n, dir) => {
    const p = Math.max(0, Math.min(pages - 1, n))
    if (p === page) return
    setTurn(dir || (p > page ? 'next' : 'prev'))
    setTimeout(() => setTurn(''), 320)
    setPage(p)
    setPos(pages > 1 ? p / (pages - 1) : 0)
    setSel(null)
  }, [page, pages, setPos])

  useEffect(() => {
    const k = (e) => {
      if (e.target.closest?.('input,textarea')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(page + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(page - 1)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [go, page])

  const jumpTo = (selector) => {
    const v = viewRef.current, el = colRef.current?.querySelector(selector)
    if (!v || !el) return
    const left = el.getBoundingClientRect().left - colRef.current.getBoundingClientRect().left
    go(Math.floor(left / v.clientWidth))
    setPanel(null)
  }

  const onUp = () => {
    const s = window.getSelection()
    const text = s?.toString().trim()
    if (!text || text.length < 2) { setSel(null); return }
    const p = s.anchorNode?.parentElement?.closest('[data-p]')?.dataset.p
    if (!p) { setSel(null); return }
    setSel({ text: text.slice(0, 600), p })
  }
  const addMark = () => {
    if (!sel) return
    setMarks((m) => [...m, { ...sel, note: '', at: Date.now() }])
    window.getSelection()?.removeAllRanges()
    setSel(null)
  }

  if (!book) return <Navigate to="/knihy" replace />
  if (!hasText(slug)) return <Navigate to={`/knihy/${slug}`} replace />

  const tapZone = (e) => {
    if (window.getSelection()?.toString()) return
    const r = viewRef.current.getBoundingClientRect()
    const x = e.clientX - r.left
    if (x < r.width * 0.3) go(page - 1)
    else if (x > r.width * 0.7) go(page + 1)
  }

  const panelBox = 'absolute inset-x-3 top-14 z-30 max-h-[70vh] overflow-auto rounded-2xl border p-4 shadow-2xl sm:left-auto sm:right-3 sm:w-96'
  const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full transition-opacity hover:opacity-70'

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: th.bg, color: th.fg }}>
      <div className="flex items-center gap-1 px-3 py-2" style={{ borderBottom: `1px solid ${th.mute}33` }}>
        <Link to={`/knihy/${slug}`} className={iconBtn} aria-label="Zpět na rozbor"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 flex-1 px-1">
          <div className="truncate text-sm font-semibold">{book.title}</div>
          <div className="truncate text-xs" style={{ color: th.mute }}>{book.author}</div>
        </div>
        <button className={iconBtn} onClick={() => setPanel(panel === 'toc' ? null : 'toc')} aria-label="Obsah"><List className="h-5 w-5" /></button>
        <button className={iconBtn} onClick={() => setPanel(panel === 'marks' ? null : 'marks')} aria-label="Podtržené a poznámky"><Highlighter className="h-5 w-5" /></button>
        <button className={iconBtn} onClick={() => setPanel(panel === 'set' ? null : 'set')} aria-label="Nastavení čtení"><Settings2 className="h-5 w-5" /></button>
      </div>

      {panel && (
        <div className={panelBox} style={{ background: th.bg, borderColor: `${th.mute}44`, color: th.fg }}>
          <div className="mb-3 flex items-center justify-between">
            <b className="text-sm">{panel === 'toc' ? 'Obsah' : panel === 'set' ? 'Čtení' : 'Podtržené a poznámky'}</b>
            <button onClick={() => setPanel(null)} aria-label="Zavřít" className={iconBtn}><X className="h-4 w-4" /></button>
          </div>
          {panel === 'toc' && data && (
            <ul className="space-y-1">
              {data.sections.map((s, i) => (
                <li key={i}><button className="w-full rounded-lg px-2 py-2 text-left text-sm hover:opacity-70" onClick={() => jumpTo(`[data-s="${i}"]`)}>{s.title}</button></li>
              ))}
            </ul>
          )}
          {panel === 'set' && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">Velikost písma
                <span className="flex items-center gap-2">
                  <button className="h-9 w-9 rounded-full border" style={{ borderColor: `${th.mute}66` }} onClick={() => setSettings((s) => ({ ...s, size: Math.max(14, s.size - 1) }))} aria-label="Menší písmo">A−</button>
                  <span className="w-8 text-center">{settings.size}</span>
                  <button className="h-9 w-9 rounded-full border" style={{ borderColor: `${th.mute}66` }} onClick={() => setSettings((s) => ({ ...s, size: Math.min(30, s.size + 1) }))} aria-label="Větší písmo">A+</button>
                </span>
              </div>
              <div>Barvy
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {Object.entries(THEMES).map(([k, t]) => (
                    <button key={k} onClick={() => setSettings((s) => ({ ...s, theme: k }))} className="rounded-xl border py-3 text-xs font-semibold"
                      style={{ background: t.bg, color: t.fg, borderColor: settings.theme === k ? '#d946ef' : `${t.mute}55`, borderWidth: settings.theme === k ? 2 : 1 }}>{t.name}</button>
                  ))}
                </div>
              </div>
              <div>Písmo
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {Object.entries(FONTS).map(([k, f]) => (
                    <button key={k} onClick={() => setSettings((s) => ({ ...s, font: k }))} className="rounded-xl border py-3 text-sm"
                      style={{ fontFamily: f.css, borderColor: settings.font === k ? '#d946ef' : `${th.mute}55`, borderWidth: settings.font === k ? 2 : 1 }}>{f.name}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {panel === 'marks' && (
            marks.length === 0 ? (
              <p className="text-sm" style={{ color: th.mute }}>Zatím nic. Označ v textu kus věty a klepni na „Podtrhnout“. Hodí se na citáty k ústní maturitě.</p>
            ) : (
              <ul className="space-y-3">
                {marks.map((m, i) => (
                  <li key={m.at} className="rounded-xl border p-3" style={{ borderColor: `${th.mute}44` }}>
                    <button className="text-left text-sm italic" onClick={() => jumpTo(`[data-p="${m.p}"]`)}>„{m.text.length > 160 ? m.text.slice(0, 160) + '…' : m.text}“</button>
                    <textarea rows={2} value={m.note} placeholder="Poznámka…" aria-label="Poznámka k podtržení"
                      onChange={(e) => setMarks((all) => all.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                      className="mt-2 w-full rounded-lg border bg-transparent px-2 py-1 text-sm outline-none" style={{ borderColor: `${th.mute}44` }} />
                    <button className="mt-1 flex items-center gap-1 text-xs" style={{ color: th.mute }} onClick={() => setMarks((all) => all.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" />Smazat</button>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}

      <div
        ref={viewRef}
        className="relative flex-1 overflow-hidden"
        onClick={tapZone}
        onMouseUp={onUp}
        onTouchEnd={(e) => {
          onUp()
          const t = touch.current; touch.current = null
          if (!t || window.getSelection()?.toString()) return
          const dx = e.changedTouches[0].clientX - t.x
          if (Math.abs(dx) > 50) go(page + (dx < 0 ? 1 : -1))
        }}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX } }}
      >
        {!data ? (
          <div className="flex h-full items-center justify-center text-sm" style={{ color: th.mute }}>Načítám knihu…</div>
        ) : (
          <div
            ref={colRef}
            className={`reader-cols h-full ${turn === 'next' ? 'reader-turn-next' : turn === 'prev' ? 'reader-turn-prev' : ''}`}
            style={{
              columnWidth: viewRef.current ? viewRef.current.clientWidth : 600,
              columnGap: 0,
              columnFill: 'auto',
              transform: `translateX(-${page * 100}%)`,
              fontFamily: FONTS[settings.font].css,
              fontSize: settings.size,
              lineHeight: 1.65,
            }}
          >
            <div className="reader-inner" style={{ padding: '28px max(22px, calc((100vw - 640px) / 2))' }}>
              <h1 style={{ fontSize: '1.7em', lineHeight: 1.2, margin: '0 0 .3em', fontWeight: 700 }}>{book.title}</h1>
              <div style={{ color: th.mute, marginBottom: '2em' }}>{book.author}</div>
              {data.sections.map((s, i) => (
                <section key={i} data-s={i}>
                  {s.title && <h2 style={{ fontSize: '1.15em', fontWeight: 700, margin: '1.6em 0 .8em', breakAfter: 'avoid' }}>{s.title}</h2>}
                  {s.paras.map((t, j) => (
                    <Para key={j} id={`${i}-${j}`} text={t} marks={marks} color={th.mark} drama={data.drama} />
                  ))}
                </section>
              ))}
              <p style={{ color: th.mute, fontSize: '.8em', marginTop: '3em' }}>{data.source}</p>
            </div>
          </div>
        )}

        {sel && (
          <button onClick={(e) => { e.stopPropagation(); addMark() }}
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-black shadow-xl"
            style={{ background: 'linear-gradient(90deg,#d946ef,#fbbf24)' }}>
            <Highlighter className="h-4 w-4" />Podtrhnout
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 px-3 py-2 text-xs" style={{ borderTop: `1px solid ${th.mute}33`, color: th.mute }}>
        <button className={iconBtn} onClick={() => go(page - 1)} aria-label="Předchozí strana" disabled={page === 0}><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="h-1 overflow-hidden rounded-full" style={{ background: `${th.mute}33` }}>
            <div className="h-full rounded-full" style={{ width: `${pages > 1 ? (page / (pages - 1)) * 100 : 100}%`, background: '#d946ef', transition: 'width .3s' }} />
          </div>
          <div className="mt-1 text-center">Strana {page + 1} z {pages}</div>
        </div>
        <button className={iconBtn} onClick={() => go(page + 1)} aria-label="Další strana" disabled={page >= pages - 1}><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  )
}
