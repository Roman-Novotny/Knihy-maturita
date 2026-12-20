import { useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, BookOpen, Brain, Layers, Quote, CheckCircle2, Circle, BookMarked, FileText, Globe, Library } from 'lucide-react'
import { READING, BORROW_NOTE } from '../data/reading.js'
import { hasText } from '../data/texts/index.js'
import { getProgress, ago } from '../data/progress.js'
import { getBookBySlug } from '../data/books/index.js'
import { useReadBooks } from '../hooks/useReadBooks.js'
import Quiz from '../components/Quiz.jsx'
import Flashcards from '../components/Flashcards.jsx'
import AddToListMenu from '../components/AddToListMenu.jsx'

function Section({ number, title, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35 }}
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-7"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500/20 to-amber-400/20 text-xs font-semibold text-fuchsia-300">
          {number}
        </span>
        <h2 className="font-medium text-white">{title}</h2>
      </div>
      <div className="space-y-3 text-sm leading-relaxed text-gray-400">{children}</div>
    </motion.section>
  )
}

function useBookmark(slug) {
  const key = 'knihy-zalozka-' + slug
  const [mark, setMark] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || { page: '', note: '' } } catch { return { page: '', note: '' } }
  })
  const update = (patch) => {
    const next = { ...mark, ...patch }
    setMark(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* nic */ }
  }
  return [mark, update]
}

function ReadTab({ book }) {
  const r = READING[book.slug]
  const [mark, setMark] = useBookmark(book.slug)
  const prog = getProgress(book.slug)
  const btn = 'flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors'
  return (
    <div className="mt-8 flex flex-col gap-5">
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-7">
        <h2 className="flex items-center gap-2 font-medium text-white"><BookMarked className="h-5 w-5 text-fuchsia-300" />Celé dílo ke čtení</h2>
        <Link to={`/knihy/${book.slug}/cist`} className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-amber-400 px-5 py-4 text-black">
          <span>
            <span className="block font-semibold">{prog ? 'Pokračovat ve čtení' : hasText(book.slug) ? 'Otevřít virtuální knížku' : 'Virtuální knížka z tvého PDF'}</span>
            <span className="text-sm opacity-80">{prog
              ? `Skončil jsi na str. ${prog.page} z ${prog.pages} (${prog.pct} %)${prog.section ? ' · ' + prog.section : ''} · ${ago(prog.at)}`
              : hasText(book.slug) ? 'Listování, záložky, podtrhávání citátů' : 'Nahraješ svoje PDF – zůstane jen v tvém zařízení'}</span>
          </span>
          <BookOpen className="h-6 w-6 shrink-0" />
        </Link>
        {prog && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400" style={{ width: `${prog.pct}%` }} /></div>
        )}
        {r ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-gray-400">
              Ověřená e-kniha zdarma od: <span className="text-gray-200">{r.source}</span>. {r.note}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {r.html && (
                <a href={r.html} target="_blank" rel="noopener noreferrer" className={`${btn} bg-gradient-to-r from-fuchsia-500 to-amber-400 text-black`}>
                  <Globe className="h-4 w-4" />Číst v prohlížeči
                </a>
              )}
              {r.pdf && (
                <a href={r.pdf} target="_blank" rel="noopener noreferrer" className={`${btn} ${r.html ? 'border border-white/15 text-gray-200 hover:border-white/30' : 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-black'}`}>
                  <FileText className="h-4 w-4" />{r.html ? 'PDF' : 'Otevřít knihu (PDF)'}
                </a>
              )}
              {r.page && (
                <a href={r.page} target="_blank" rel="noopener noreferrer" className={`${btn} bg-gradient-to-r from-fuchsia-500 to-amber-400 text-black`}>
                  <Library className="h-4 w-4" />Otevřít e-knihu v knihovně
                </a>
              )}
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-gray-400">{BORROW_NOTE}</p>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-7">
        <h2 className="font-medium text-white">Moje záložka</h2>
        <p className="mt-1 text-sm text-gray-500">Ukládá se jen u tebe v prohlížeči.</p>
        <label className="mt-4 block text-sm text-gray-400" htmlFor="bm-page">Jsem na straně</label>
        <input id="bm-page" type="number" min="0" inputMode="numeric" value={mark.page}
          onChange={(e) => setMark({ page: e.target.value })}
          className="mt-1 w-32 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white outline-none focus:border-fuchsia-400/60" />
        <label className="mt-4 block text-sm text-gray-400" htmlFor="bm-note">Poznámky při čtení</label>
        <textarea id="bm-note" rows={5} value={mark.note}
          onChange={(e) => setMark({ note: e.target.value })}
          placeholder="Postavy, citáty, co mě zaujalo…"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-fuchsia-400/60" />
      </section>
    </div>
  )
}

const TABS = [
  { id: 'rozbor', label: 'Rozbor', icon: BookOpen },
  { id: 'cist', label: 'Číst', icon: BookMarked },
  { id: 'kviz', label: 'Kvíz', icon: Brain },
  { id: 'karticky', label: 'Kartičky', icon: Layers },
]

export default function BookDetail() {
  const { slug } = useParams()
  const book = getBookBySlug(slug)
  const [tab, setTab] = useState('rozbor')
  const { isRead, toggleRead } = useReadBooks()

  if (!book) return <Navigate to="/knihy" replace />

  return (
    <div className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link to="/knihy" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Zpět na knihy
        </Link>

        <div className="mt-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">{book.title}</h1>
            {book.originalTitle && (
              <p className="mt-1 text-gray-500">Originál: {book.originalTitle}</p>
            )}
            <p className="mt-2 text-gray-400">
              {book.authorSlug ? (
                <Link to={`/autori/${book.authorSlug}`} className="hover:text-white hover:underline">
                  {book.author}
                </Link>
              ) : (
                book.author
              )}{' '}
              · {book.year}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => toggleRead(book.slug)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                isRead(book.slug)
                  ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/10 text-gray-400 hover:border-white/25 hover:text-gray-200'
              }`}
            >
              {isRead(book.slug) ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
              Přečteno
            </button>
            <AddToListMenu item={{ type: 'book', slug: book.slug }} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[book.basics.literaryKind, book.basics.literaryGenre].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-8 flex gap-2 border-b border-white/10">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                tab === id ? 'border-fuchsia-400 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'cist' && <ReadTab book={book} />}

        {tab === 'rozbor' && (
          <div className="mt-8 flex flex-col gap-5">
            <Section number={1} title="Základní údaje o díle">
              <p><span className="text-gray-300">Literární druh:</span> {book.basics.literaryKind}</p>
              <p><span className="text-gray-300">Literární žánr:</span> {book.basics.literaryGenre}</p>
              <p><span className="text-gray-300">Literární směr / období:</span> {book.basics.literaryPeriod}</p>
              <p className="text-gray-500">{book.basics.note}</p>
            </Section>

            <Section number={2} title="Informace o autorovi">
              <p><span className="text-gray-300">{book.author}</span> ({book.authorInfo.lifespan})</p>
              {book.authorInfo.bio.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <p className="text-gray-300">Další významná díla:</p>
              <ul className="list-inside list-disc space-y-1">
                {book.authorInfo.otherWorks.map((work) => (
                  <li key={work}>{work}</li>
                ))}
              </ul>
              <p className="text-gray-500">{book.authorInfo.context}</p>
            </Section>

            <Section number={3} title="Téma a hlavní myšlenka">
              <p>{book.theme.summary}</p>
              <p>{book.theme.mainIdea}</p>
            </Section>

            <Section number={4} title="Děj">
              <ol className="list-inside list-decimal space-y-2">
                {book.plot.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </Section>

            <Section number={5} title="Postavy">
              <div className="grid gap-4 sm:grid-cols-2">
                {book.characters.map((c) => (
                  <div key={c.name} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                    <p className="font-medium text-gray-200">{c.name}</p>
                    <p className="mt-1 text-sm text-gray-500">{c.desc}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section number={6} title="Kompozice">
              <p>{book.composition}</p>
            </Section>

            <Section number={7} title="Vypravěč a způsob vyprávění">
              <p>{book.narrator}</p>
            </Section>

            <Section number={8} title="Jazyk a styl">
              <p>{book.styleLanguage}</p>
            </Section>

            <Section number={9} title="Ukázka z textu">
              <blockquote className="border-l-2 border-fuchsia-400/50 pl-4 italic text-gray-300 whitespace-pre-line">
                <Quote className="mb-2 h-4 w-4 text-fuchsia-400" />
                {book.excerpt.quote}
              </blockquote>
              <p className="text-gray-500">{book.excerpt.source}</p>
              <p>{book.excerpt.note}</p>
            </Section>

            <Section number={10} title="Kontext">
              <ul className="list-inside list-disc space-y-2">
                {book.context.points.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            </Section>

            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-xs text-gray-500">
              <p className="mb-2 font-medium text-gray-400">Zdroje</p>
              <ul className="space-y-1">
                {book.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="hover:text-gray-300 hover:underline">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'kviz' && (
          <div className="mt-8">
            <Quiz key={book.slug} questions={book.quiz} />
          </div>
        )}

        {tab === 'karticky' && (
          <div className="mt-8">
            <Flashcards key={book.slug} cards={book.flashcards} />
          </div>
        )}
      </div>
    </div>
  )
}
