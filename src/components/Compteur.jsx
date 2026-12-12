import { compteur } from '../lib/dates.js'

// Compte à rebours à unités progressives ; la couleur dépend du palier (jetons --p-*), jamais d'une valeur écrite ici.
export function Compteur({ iso, maintenant }) {
  const c = compteur(iso, maintenant)
  return <span className={`compteur compteur--${c.palier}`}>{c.texte}</span>
}
