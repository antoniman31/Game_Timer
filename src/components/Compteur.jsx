import { compteur, decomposer } from '../lib/dates.js'

// Compte à rebours à unités progressives ; la couleur dépend du palier (jetons --p-*), jamais d'une valeur écrite ici.
export function Compteur({ iso, maintenant }) {
  const c = compteur(iso, maintenant)
  return <span className={`compteur compteur--${c.palier}`}>{c.texte}</span>
}

// Tuiles du héros. Au-delà de 24 h : jours, heures, minutes ; les secondes n'apparaissent que sous 24 h, comme l'horloge unique
// de la page (une seconde seulement quand une date est à moins de 24 h).
export function Tuiles({ iso, maintenant }) {
  const d = decomposer(iso, maintenant)
  if (!d) return null
  const c = compteur(iso, maintenant)
  const unites = d.j > 0 ? [['j', 'jours'], ['h', 'heures'], ['min', 'min']] : [['h', 'heures'], ['min', 'min'], ['s', 'sec']]
  return (
    <div className={`tuiles compteur--${c.palier}`}>
      {unites.map(([cle, libelle]) => (
        <div key={cle} className="tuile"><b className="tuile__chiffre">{String(d[cle]).padStart(2, '0')}</b><span className="tuile__libelle">{libelle}</span></div>
      ))}
    </div>
  )
}
