import Rangee from './Rangee.jsx'

// Agenda : les jeux regroupés par distance (cette semaine, ce mois-ci, plus tard, date vague, à annoncer). Tous les groupes restent
// ouverts (demande d'Antoni, 12/12/2026) ; les titres de groupe restent collés sous l'en-tête pendant le défilement.
export default function Agenda({ groupes, maintenant, onOuvrir }) {
  return (
    <div className="agenda">
      {groupes.map((g) => (
        <section key={g.cle} className="agenda__groupe" aria-label={g.titre}>
          <h3 className="agenda__titre">{g.titre} ({g.elements.length})</h3>
          <ul className="jeux">{g.elements.map((e) => <Rangee key={`${e.jeu.source}:${e.jeu.igdbId}`} entree={e} maintenant={maintenant} onOuvrir={onOuvrir} />)}</ul>
        </section>
      ))}
    </div>
  )
}
