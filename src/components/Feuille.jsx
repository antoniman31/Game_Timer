import { useEffect, useRef } from 'react'
import Icone from './Icone.jsx'

// Feuille du bas (recherche, filtres, formulaire) : un <dialog> natif, comme la fiche. Le focus y reste, Échap ou un tap hors de la
// feuille la ferme, et le bouton « Fermer » est toujours au bout pour qui n'a ni clavier ni geste.
// `onDemandeFermeture` : pour un formulaire, Échap et le tap hors de la feuille demandent d'abord (au parent) s'il faut abandonner
// une saisie en cours, au lieu de la jeter ; `sansFermer` retire alors le bouton « Fermer » (le formulaire a le sien).
// `pied` : une barre d'actions fixe en bas de la feuille ; le contenu défile au-dessus, les boutons restent à l'écran.
export default function Feuille({ libelle, onFermer, onDemandeFermeture, sansFermer = false, pied = null, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])
  const demander = onDemandeFermeture ?? onFermer
  return (
    <dialog ref={ref} className={`feuille${pied ? ' feuille--avec-pied' : ''}`} aria-label={libelle}
      // `stopPropagation` : React fait remonter `cancel` et `close` d'une feuille jusqu'à la feuille qui la contient (la recherche de
      // jaquettes est dans le formulaire). Sans cela, Échap sur la petite feuille déclenchait aussi la demande d'abandon du formulaire.
      onClose={(e) => { e.stopPropagation(); onFermer() }}
      onCancel={(e) => { e.stopPropagation(); if (onDemandeFermeture) { e.preventDefault(); onDemandeFermeture() } }}
      onClick={(e) => { if (e.target === ref.current) demander() }}>
      <div className="feuille__contenu">
        {children}
        {!sansFermer && <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={onFermer}><Icone nom="fermer" /> Fermer</button>}
      </div>
      {pied && <div className="feuille__pied">{pied}</div>}
    </dialog>
  )
}
