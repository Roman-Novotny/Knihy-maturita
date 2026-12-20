// Kde si přečíst celé dílo – jen legální zdroje.
// mkp = e-kniha Městské knihovny v Praze (zdarma, legálně, formáty PDF / HTML / EPUB …)
const MKP = (path, withHtml = false) => ({
  pdf: `https://web2.mlp.cz/koweb/${path}.pdf`,
  html: withHtml ? `https://web2.mlp.cz/koweb/${path}.html` : undefined,
  source: 'Městská knihovna v Praze',
})

export const READING = {
  lakomec: { ...MKP('00/03/66/08/78/lakomec', true), note: 'Překlad Jaroslav Vrchlický – volné dílo. Ve škole můžeš mít jiný překlad.' },
  'co-buh-clovek': { page: 'https://search.mlp.cz/cz/titul/co-buh-clovek/3640765/', source: 'Městská knihovna v Praze', note: 'Volné dílo. Na stránce knihovny klikni na „Získat“ a vyber formát.' },
  revizor: { ...MKP('00/04/70/20/60/revizor'), note: 'Starší překlad (vydání 1947) – volné dílo.' },
  kytice: { ...MKP('00/03/37/00/42/kytice', true), note: 'Volné dílo.' },
  'tyrolske-elegie': { ...MKP('00/03/37/06/67/tyrolske_elegie'), note: 'Volné dílo.' },
  marysa: { ...MKP('00/03/37/00/62/marysa'), note: 'Volné dílo.' },
  'kral-lavra': { ...MKP('00/03/37/00/36/kral_lavra'), note: 'Volné dílo.' },
  'petr-a-lucie': { ...MKP('00/04/40/96/17/petr_a_lucie', true), note: 'Překlad Jaroslav Zaorálek. Text je chráněný, ale knihovna ho smí legálně nabízet zdarma.' },
  'r-u-r': { ...MKP('00/03/34/75/81/rur'), note: 'Volné dílo.' },
  matka: { ...MKP('00/04/34/55/21/matka'), note: 'Volné dílo.' },
  'ostre-sledovane-vlaky': { ...MKP('00/04/47/98/41/ostre_sledovane_vlaky'), note: 'Text je chráněný, ale knihovna ho smí legálně nabízet zdarma.' },
}

// Díla, která zdarma legálně online nejsou (chráněný text nebo překlad)
export const BORROW_NOTE =
  'Tohle dílo (nebo jeho český překlad) je chráněné autorským právem, takže legálně zdarma online není. Půjč si ho ve školní nebo městské knihovně (často i jako e-knihu), nebo si ho kup.'
