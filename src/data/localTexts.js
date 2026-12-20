// Vlastní knihy: PDF, které si nahraješ ty, se převede na text přímo v prohlížeči
// a uloží jen do tohoto zařízení (IndexedDB). Nic se nikam neodesílá.

const DB = 'knihy-vlastni'
const STORE = 'texty'

function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function tx(mode, fn) {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => res(req?.result)
    t.onerror = () => rej(t.error)
  })
}

export const getLocal = (slug) => tx('readonly', (s) => s.get(slug)).catch(() => null)
export const saveLocal = (slug, data) => tx('readwrite', (s) => s.put(data, slug))
export const deleteLocal = (slug) => tx('readwrite', (s) => s.delete(slug))
export const listLocal = () => tx('readonly', (s) => s.getAllKeys()).catch(() => [])

// ---------- převod PDF → kapitoly a odstavce ----------

const FIX = { 'ţ': 'ž', 'Ţ': 'Ž', '―': '“', '\u00ad': '' }
// některá PDF mají češtinu v kódování CP1250 chybně čtenou jako MacRoman („obeöel“ → „obešel“)
const MAC = "\u00c4\u20ac\u00c5\ufffd\u00c7\u201a\u00c9\ufffd\u00d1\u201e\u00d6\u2026\u00dc\u2020\u00e1\u2021\u00e0\ufffd\u00e2\u2030\u00e4\u0160\u00e3\u2039\u00e5\u015a\u00e7\u0164\u00e9\u017d\u00e8\u0179\u00ea\ufffd\u00eb\u2018\u00ed\u2019\u00ec\u201c\u00ee\u201d\u00ef\u2022\u00f1\u2013\u00f3\u2014\u00f2\ufffd\u00f4\u2122\u00f6\u0161\u00f5\u203a\u00fa\u015b\u00f9\u0165\u00fb\u017e\u00fc\u017a\u2020\u00a0\u00b0\u02c7\u00a2\u02d8\u00a3\u0141\u00a7\u00a4\u2022\u0104\u00b6\u00a6\u00df\u00a7\u00ae\u00a8\u00a9\u00a9\u2122\u015e\u00b4\u00ab\u00a8\u00ac\u2260\u00ad\u00c6\u00ae\u00d8\u017b\u221e\u00b0\u00b1\u00b1\u2264\u02db\u2265\u0142\u00a5\u00b4\u00b5\u00b5\u2202\u00b6\u2211\u00b7\u220f\u00b8\u03c0\u0105\u222b\u015f\u00aa\u00bb\u00ba\u013d\u03a9\u02dd\u00e6\u013e\u00f8\u017c\u00bf\u0154\u00a1\u00c1\u00ac\u00c2\u221a\u0102\u0192\u00c4\u2248\u0139\u2206\u0106\u00ab\u00c7\u00bb\u010c\u2026\u00c9\u00a0\u0118\u00c0\u00cb\u00c3\u011a\u00d5\u00cd\u0152\u00ce\u0153\u010e\u2013\u0110\u2014\u0143\u201c\u0147\u201d\u00d3\u2018\u00d4\u2019\u0150\u00f7\u00d6\u25ca\u00d7\u00ff\u0158\u0178\u016e\u2044\u00da\u20ac\u0170\u2039\u00dc\u203a\u00dd\ufb01\u0162\ufb02\u00df\u2021\u0155\u00b7\u00e1\u201a\u00e2\u201e\u0103\u2030\u00e4\u00c2\u013a\u00ca\u0107\u00c1\u00e7\u00cb\u010d\u00c8\u00e9\u00cd\u0119\u00ce\u00eb\u00cf\u011b\u00cc\u00ed\u00d3\u00ee\u00d4\u010f\uf8ff\u0111\u00d2\u0144\u00da\u0148\u00db\u00f3\u00d9\u00f4\u0131\u0151\u02c6\u00f6\u02dc\u00f7\u00af\u0159\u02d8\u016f\u02d9\u00fa\u02da\u0171\u00b8\u00fc\u02dd\u00fd\u02db\u0163\u02c7\u02d9"
const MACMAP = {}
for (let i = 0; i < MAC.length; i += 2) if (MAC[i + 1] !== '\ufffd') MACMAP[MAC[i]] = MAC[i + 1]
const MOJI = /[·ÌËÏ¯˝öûÚÈ‡Ô]/
const PROPER = /[áíčěřýšžůéúňťďÁÍČĚŘÝŠŽ]/
const demac = (t) => (MOJI.test(t) && !PROPER.test(t) ? [...t].map((c) => MACMAP[c] || c).join('') : t)
const fix = (t) => demac(t).replace(/[ţŢ―\u00ad]/g, (c) => FIX[c])
const SPEAKER = /^([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9 .,’'-]{1,40}?(\s*\([^)]*\)?)?\s*[.:]|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+( [A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]?[a-záčďéěíňóřšťúůýž]+)?:)/
const FRONT = /(Citační záznam|Vydala Městská knihovna|není vázán autorskými|Creative Commons|Znění tohoto textu vychází|ISBN)/

function median(a) {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

export async function pdfToBook(file, onProgress) {
  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise

  // 1) řádky ze všech stran
  const pages = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const tc = await page.getTextContent()
    const rows = []
    for (const it of tc.items) {
      if (!it.str) continue
      const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height
      const font = tc.styles[it.fontName]?.fontFamily || ''
      const bold = /bold/i.test(it.fontName) || /bold/i.test(font)
      let r = rows.find((q) => Math.abs(q.y - y) < h * 0.45)
      if (!r) { r = { y, x, x1: x + it.width, size: h, parts: [], bold: true }; rows.push(r) }
      r.parts.push({ x, x1: x + it.width, h, s: it.str })
      r.x = Math.min(r.x, x); r.x1 = Math.max(r.x1, x + it.width); r.size = Math.max(r.size, h)
      if (it.str.trim() && !bold) r.bold = false
    }
    rows.sort((a, b) => b.y - a.y)
    const join = (parts, H) => {
      let out = '', end = null
      for (const q of parts.sort((a, b) => a.x - b.x)) {
        if (/^\d{1,3}$/.test(q.s.trim()) && q.h < H * 0.8) continue // číslo poznámky pod čarou
        if (end !== null && q.x - end > H * 0.18 && !/\s$/.test(out) && !/^\s/.test(q.s)) out += ' '
        out += q.s; end = q.x1
      }
      return out
    }
    const lines = rows.map((r) => ({ ...r, p: n, t: fix(join(r.parts, r.size)).replace(/[\r\n]+/g, ' ').replace(/(\S{2,})\u00a0/g, '$1 ').replace(/\s+$/, '') }))
      .filter((l) => l.t.trim() && !/^\s*[–-]?\s*\d{1,3}\s*[–-]?\s*$/.test(l.t))
    const all = lines.map((l) => l.t).join(' ')
    // úvodní a závěrečné strany knihovny vynecháme
    if (FRONT.test(all) && all.length < 2500) continue
    pages.push(lines)
    onProgress?.(n / pdf.numPages)
  }
  // opakující se záhlaví/zápatí (např. „Audience: 1. díl…“) a tečky z obsahu pryč
  const norm = (t) => t.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase()
  const cnt = {}
  pages.forEach((ls) => new Set(ls.map((l) => norm(l.t))).forEach((k) => { cnt[k] = (cnt[k] || 0) + 1 }))
  const rep = (t) => pages.length > 5 && cnt[norm(t)] > pages.length * 0.3
  const L0 = pages.flat().filter((l) => !rep(l.t) && !/\.{5,}\s*\d*\s*$/.test(l.t))
  const body0 = median(L0.map((l) => Math.round(l.size)))
  // poznámky pod čarou a slovníčky („hromada = a pile…“) pryč
  const L = L0.filter((l) => l.size >= body0 * 0.85 && !/^\S.{0,60}\s=\s/.test(l.t.trim()) && !/^(\d+\s+)?Gr:/.test(l.t.trim()))
  if (!L.length) throw new Error('V PDF jsem nenašel text (možná je to jen sken).')

  const body = median(L.map((l) => Math.round(l.size)))
  const left = median(L.map((l) => Math.round(l.x)))
  const right = [...L.map((l) => l.x1)].sort((a, b) => a - b)[Math.floor(L.length * 0.9)]
  const widths = L.filter((l) => l.size <= body + 0.5).map((l) => l.x1 - l.x)
  const ends = L.filter((l) => /[.!?“"…:)—–-]\s*$/.test(l.t)).length / L.length
  const verse = median(widths) < (right - left) * 0.5 && ends < 0.35
  const gaps = []
  for (let i = 1; i < L.length; i++) if (L[i].p === L[i - 1].p) gaps.push(L[i - 1].y - L[i].y)
  const lh = median(gaps) || body * 1.25
  const drama = !verse && L.filter((l) => SPEAKER.test(l.t.trim()) && Math.abs(l.x - left) < 6).length > L.length * 0.08

  // 2) kapitoly a odstavce
  const sections = []
  let cur = null, para = null, prev = null
  const flush = () => { if (para && para.trim()) cur.paras.push(para.trim()); para = null }
  const newSec = (title) => { flush(); cur = { title, paras: [] }; sections.push(cur) }
  for (const l of L) {
    const s = l.t.trim()
    const pl0 = prev && typeof prev === 'object' ? prev : null
    const bigGap = !pl0 || pl0.p !== l.p || pl0.y - l.y > lh * 1.9
    const caps = s.length >= 3 && s.length < 60 && s === s.toUpperCase() && /[A-ZÁ-Ž]{3}/.test(s) && !/[.,:;]$/.test(s)
    const roman = /^[IVX]{1,5}\.?$/.test(s) && bigGap
    const isHead = roman || (l.size >= body * 1.25 || (caps && (l.bold || (!drama && bigGap)))) && s.length < 80
    if (isHead) {
      if (cur && !cur.paras.length && !para && prev === 'h' && (cur.title + s).length < 50) cur.title += ' ' + s
      else newSec(s)
      prev = 'h'; continue
    }
    if (l.bold && /^(Výstup|Scéna|Kapitola)\b/i.test(s) && s.length < 40) {
      if (!cur) newSec('')
      flush(); cur.paras.push('## ' + s); prev = 'h'; continue
    }
    if (!cur) newSec('')
    const pl = prev && typeof prev === 'object' ? prev : null
    const gap = pl && pl.p === l.p ? pl.y - l.y : 0
    if (verse) {
      if (para && gap > lh * 1.45) flush()
      para = para ? para + '\n' + s : s
    } else {
      const atMargin = l.x < left + 6
      const starts = atMargin && SPEAKER.test(s)
      const prevShort = pl && pl.x1 < right - 28 && !(pl.p !== l.p && /^[a-zá-ž]/.test(s))
      if (!para) para = s
      else if (/^[^\s:]{1,25}( [^\s:]{1,20})?:$/.test(para.trim()) && !starts) para = para + ' ' + s
      else if (starts || gap > lh * 1.35 || prevShort) { flush(); para = s }
      else if (/[A-Za-zÀ-ž]-$/.test(para)) para = para + s
      else para = para + ' ' + s
    }
    prev = l
  }
  flush()
  // anglické poznámky ze studijních vydání pryč
  const EN = /^(the|of|is|and|to|in|a|it|that|this|for|with|as|are|be|on|by|literally|form|used|would)$/i
  for (const sec of sections) {
    sec.paras = sec.paras.filter((t) => {
      const w = t.toLowerCase().match(/[a-zá-ž]+/g) || []
      if (w.length < 4) return true
      const en = w.filter((x) => EN.test(x)).length / w.length
      const cz = (t.match(/[áčďéěíňóřšťúůýž]/gi) || []).length / t.length
      return !(en > 0.12 && cz < 0.03)
    })
  }
  return {
    source: `Tvůj vlastní soubor „${file.name}“ – uložený jen v tomto zařízení, nikam se neposílá.`,
    drama, verse, local: true, name: file.name, at: Date.now(),
    sections: sections.filter((x) => x.paras.length),
  }
}
