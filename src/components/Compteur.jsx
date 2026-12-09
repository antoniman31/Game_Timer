import { compteur, decomposer } from '../lib/dates.js'

// Compte à rebours à unités progressives ; la couleur dépend du palier (jetons --p-*), jamais d'une valeur écrite ici.
export function Compteur({ iso, maintenant }) {
  const c = compteur(iso, maintenant)
  return <span className={`compteur compteur--${c.palier}`}>{c.texte}</span>
}

// Tuiles de la sortie la plus proche : jours, heures, minutes, secondes.
export function Tuiles({ iso, maintenant }) {
  const d = decomposer(iso, maintenant)
  if (!d) return null
  const c = compteur(iso, maintenant)
  return (
    <div className={`tuiles compteur--${c.palier}`}>
      {[['j', 'jours'], ['h', 'heures'], ['min', 'min'], ['s', 'sec']].map(([cle, libelle]) => (
        <div key={cle} className="tuile"><b className="tuile__chiffre">{String(d[cle]).padStart(2, '0')}</b><span className="tuile__libelle">{libelle}</span></div>
      ))}
    </div>
  )
}
