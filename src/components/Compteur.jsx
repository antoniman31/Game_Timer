import { compteur, unites } from '../lib/dates.js'

// Compte à rebours à unités progressives ; la couleur dépend du palier (jetons --p-*), jamais d'une valeur écrite ici.
export function Compteur({ iso, maintenant, sansSecondes = false }) {
  const c = compteur(iso, maintenant, { sansSecondes })
  return <span className={`compteur compteur--${c.palier}`}>{c.texte}</span>
}

// Compte à rebours du héros en tuiles : un nombre et son unité, aux couleurs du palier. Les secondes n'existent que sous 24 h, comme
// l'horloge de la page. Les tuiles sont décoratives ; le compte à rebours en texte, lui, est lu par les lecteurs d'écran.
export function Tuiles({ iso, maintenant }) {
  const u = unites(iso, maintenant)
  if (!u) return null
  return (
    <span className={`tuiles tuiles--${u.palier}`}>
      <span className="cache">{compteur(iso, maintenant).texte}</span>
      <span className="tuiles__liste" aria-hidden="true">
        {u.tuiles.map((t) => <span key={t.u} className="tuile"><b>{t.n}</b><i>{t.u}</i></span>)}
      </span>
    </span>
  )
}
