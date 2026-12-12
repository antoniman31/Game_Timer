import { useRef } from 'react'
import Icone from './Icone.jsx'

// Choix exclusif parmi 2 ou 3 options (thème, région) : une barre découpée, l'option choisie est cochée et en couleur.
// Groupe de boutons radio : une seule option dans l'ordre de tabulation, les flèches changent le choix (comme un <input type="radio">).
export default function Segments({ nom, valeur, options, onChoisir }) {
  const refs = useRef([])
  const touche = (e, i) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!pas) return
    e.preventDefault()
    const j = (i + pas + options.length) % options.length
    onChoisir(options[j].valeur)
    refs.current[j]?.focus()
  }
  return (
    <div className="segments" role="radiogroup" aria-label={nom}>
      {options.map((o, i) => (
        <button key={o.valeur} ref={(el) => { refs.current[i] = el }} type="button" role="radio" className="segment" aria-checked={valeur === o.valeur} tabIndex={valeur === o.valeur ? 0 : -1} onClick={() => onChoisir(o.valeur)} onKeyDown={(e) => touche(e, i)}>
          {valeur === o.valeur && <Icone nom="coche" taille={20} />}{o.libelle}
        </button>
      ))}
    </div>
  )
}
