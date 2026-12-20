// Plné texty volných děl pro virtuální knížku (načítají se až při otevření čtečky).
// Každý soubor <slug>.json: { source, sections: [{ title, paras: [text] }] }
const files = import.meta.glob('./*.json')

export const hasText = (slug) => `./${slug}.json` in files
export const loadText = (slug) => files[`./${slug}.json`]().then((m) => m.default)
