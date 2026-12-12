import { feuille } from '../lib/dates.js'

// Feuille d'éphéméride de la sortie : bandeau du mois (couleur de la console, neutre si plusieurs), jour de la semaine, jour du mois, et
// l'année seulement si ce n'est pas l'année en cours. Décorative : la date complète est lue en texte masqué à côté (`.cache`).
// Le coin du bas à droite est déchiré : `.eph__coupe` dessine le bord irrégulier (le coin du papier manque, on voit le fond de la carte).
// Bords déchirés, du bord droit au bord bas : trois tracés irréguliers, un par carte du carrousel (1/3, 2/3, 3/3), pour que deux
// feuilles voisines ne se ressemblent pas. La position de la carte choisit le tracé, donc rien n'est tiré au hasard à chaque affichage.
const DECHIRURES = [
  'M18 3 L15.6 5.8 L14.3 5.1 L11.6 8.7 L10.4 8.1 L7.4 12.2 L6 11.5 L2.9 15.4 L1.5 14.9',
  'M18 5.2 L16.3 6.2 L15.5 8.5 L13.2 9 L12.1 11.3 L9.5 11.7 L8.4 14.1 L5.3 14.4 L3.9 16.7 L1.2 16.9',
  'M18 2.4 L16.5 4.4 L15.9 6.5 L14 7.8 L12.6 7.7 L10.7 9.9 L8.9 10.7 L7.8 13.1 L5.5 13.6 L3.7 15 L2.1 16.5',
]

export default function Ephemeride({ iso, maintenant, bandeau, variante = 0 }) {
  const f = feuille(iso, maintenant)
  if (!f) return null
  const dechirure = DECHIRURES[variante % DECHIRURES.length]
  return (
    <span className="eph" style={{ '--bandeau': bandeau }} aria-hidden="true">
      <b className="eph__mois">{f.mois}</b>
      <em className="eph__semaine">{f.semaine}</em>
      <span className="eph__jour">{f.jour}</span>
      {f.an ? <small className="eph__an">{f.an}</small> : null}
      <svg className="eph__coupe" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <path className="eph__coupe-fond" d={dechirure + ' L0 18 L18 18 Z'} />
        <path className="eph__coupe-trait" d={dechirure + ' L0 18'} />
      </svg>
    </span>
  )
}
