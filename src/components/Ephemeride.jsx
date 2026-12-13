import { feuille } from '../lib/dates.js'

// Feuille d'éphéméride de la sortie : bandeau du mois (couleur de la console, neutre si plusieurs), jour de la semaine, jour du mois, et
// l'année seulement si ce n'est pas l'année en cours. Décorative : la date complète est lue en texte masqué à côté (`.cache`).
export default function Ephemeride({ iso, maintenant, bandeau }) {
  const f = feuille(iso, maintenant)
  if (!f) return null
  return (
    <span className="eph" style={{ '--bandeau': bandeau }} aria-hidden="true">
      <b className="eph__mois">{f.mois}</b>
      <em className="eph__semaine">{f.semaine}</em>
      <span className="eph__jour">{f.jour}</span>
      {f.an ? <small className="eph__an">{f.an}</small> : null}
    </span>
  )
}
