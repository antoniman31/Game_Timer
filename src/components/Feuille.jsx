import { useEffect, useRef } from 'react'

// Feuille du bas (recherche, filtres) : un <dialog> natif, comme la fiche. Le focus y reste, Échap ou un tap hors de la feuille
// la ferme, et le bouton « Fermer » est toujours au bout pour qui n'a ni clavier ni geste.
export default function Feuille({ libelle, onFermer, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])
  return (
    <dialog ref={ref} className="feuille" aria-label={libelle} onClose={onFermer} onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      <div className="feuille__contenu">
        {children}
        <button type="button" className="bouton" onClick={onFermer}>Fermer</button>
      </div>
    </dialog>
  )
}
