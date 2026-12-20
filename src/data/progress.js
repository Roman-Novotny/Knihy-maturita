// Kde jsem skončil – uložené jen v tomto prohlížeči
const LAST = 'knihy-ctecka-posledni'
const st = (slug) => 'knihy-ctecka-stav-' + slug

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }

export function saveProgress(info) {
  try {
    localStorage.setItem(st(info.slug), JSON.stringify(info))
    localStorage.setItem(LAST, JSON.stringify(info))
  } catch { /* nic */ }
}
export const getProgress = (slug) => read(st(slug))
export const getLast = () => read(LAST)

export function ago(t) {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 2) return 'právě teď'
  if (m < 60) return `před ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `před ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'včera' : `před ${d} dny`
}
