// Vlastní seznam 20 děl k ústní maturitě z češtiny (SPŠ Ostrov, 2026/2027)

// Světová a česká literatura do konce 18. století
import { lakomec } from './lakomec.js'
import { coBuhClovek } from './coBuhClovek.js'
// Světová a česká literatura 19. století
import { revizor } from './revizor.js'
import { jamaAKyvadlo } from './jamaAKyvadlo.js'
import { kulicka } from './kulicka.js'
import { kytice } from './kytice.js'
import { tyrolskeElegie } from './tyrolskeElegie.js'
import { marysa } from './marysa.js'
import { kralLavra } from './kralLavra.js'
// Světová literatura 20. a 21. století
import { farmaZvirat } from './farmaZvirat.js'
import { starecAMore } from './starecAMore.js'
import { petrALucie } from './petrALucie.js'
import { malyPrinc } from './malyPrinc.js'
import { oMysichALidech } from './oMysichALidech.js'
// Česká literatura 20. a 21. století
import { rur } from './rur.js'
import { matka } from './matka.js'
import { audience } from './audience.js'
import { promena } from './promena.js'
import { ostreSledovaneVlaky } from './ostreSledovaneVlaky.js'
import { vysetrovaniZtratyTridniKnihy } from './vysetrovaniZtratyTridniKnihy.js'

export const BOOKS = [
  lakomec, coBuhClovek,
  revizor, jamaAKyvadlo, kulicka, kytice, tyrolskeElegie, marysa, kralLavra,
  farmaZvirat, starecAMore, petrALucie, malyPrinc, oMysichALidech,
  rur, matka, audience, promena, ostreSledovaneVlaky, vysetrovaniZtratyTridniKnihy,
]

export function getBookBySlug(slug) {
  return BOOKS.find((book) => book.slug === slug)
}
