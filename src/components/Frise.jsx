import { ajouterJours, aujourdhuiParis, frise14 } from '../lib/dates.js'

// Frise de la fiche : une case par jour sur les 14 prochains jours, le jour de sortie cerclé de rose. Au-delà de 14 jours, la
// fiche montre du texte à la place (voir Fiche.jsx).
export default function Frise({ iso, maintenant }) {
  const cases = frise14(iso, maintenant)
  if (!cases) return null
  const aujourdhui = aujourdhuiParis(maintenant)
  return (
    <ol className="frise" aria-label="Les 14 prochains jours">
      {cases.map((c) => (
        <li key={c.decalage} className={c.sortie ? 'frise__jour frise__jour--sortie' : 'frise__jour'} aria-label={c.sortie ? 'Jour de sortie' : undefined}>
          {Number(ajouterJours(aujourdhui, c.decalage).slice(8))}
        </li>
      ))}
    </ol>
  )
}
