import { moliere } from './moliere.js'
import { bedrichBridel } from './bedrichBridel.js'
import { gogol } from './gogol.js'
import { edgarAllanPoe } from './edgarAllanPoe.js'
import { guyDeMaupassant } from './guyDeMaupassant.js'
import { erben } from './erben.js'
import { karelHavlicekBorovsky } from './karelHavlicekBorovsky.js'
import { bratriMrstikove } from './bratriMrstikove.js'
import { georgeOrwell } from './georgeOrwell.js'
import { ernestHemingway } from './ernestHemingway.js'
import { romainRolland } from './romainRolland.js'
import { saintExupery } from './saintExupery.js'
import { johnSteinbeck } from './johnSteinbeck.js'
import { karelCapek } from './karelCapek.js'
import { vaclavHavel } from './vaclavHavel.js'
import { franzKafka } from './franzKafka.js'
import { bohumilHrabal } from './bohumilHrabal.js'
import { smoljakSverak } from './smoljakSverak.js'

export const AUTHORS = [
  moliere, bedrichBridel, gogol, edgarAllanPoe, guyDeMaupassant, erben, karelHavlicekBorovsky, bratriMrstikove,
  georgeOrwell, ernestHemingway, romainRolland, saintExupery, johnSteinbeck,
  karelCapek, vaclavHavel, franzKafka, bohumilHrabal, smoljakSverak,
]

export function getAuthorBySlug(slug) {
  return AUTHORS.find((author) => author.slug === slug)
}
