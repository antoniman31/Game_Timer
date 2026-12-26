import { feuille } from '../lib/dates.js'

// Feuille d'éphéméride de la sortie : bandeau du mois horizontal au-dessus du jour (couleur de la console, neutre si plusieurs ; le texte vertical se coupait sur le S26), jour du mois
// en gros, puis le jour de la semaine et, seulement si ce n'est pas l'année en cours, l'année, sur une même ligne (feuille « C3b » choisie par
// Antoni le 14/12/2026 pour baisser le billet). Décorative : la date complète est lue en texte masqué à côté (`.cache`).
export default function Ephemeride({ iso, maintenant, bandeau, texte }) {
  const f = feuille(iso, maintenant)
  if (!f) return null
  return (
    <span className="eph" style={{ '--bandeau': bandeau, ...(texte && { '--sur-console': texte }) }} aria-hidden="true">
      <b className="eph__mois">{f.mois}</b>
      <span className="eph__col">
        <span className="eph__jour">{f.jour}</span>
        <span className="eph__sa">
          <em className="eph__semaine">{f.semaine}</em>
          {f.an ? <small className="eph__an">{f.an}</small> : null}
        </span>
      </span>
    </span>
  )
}
