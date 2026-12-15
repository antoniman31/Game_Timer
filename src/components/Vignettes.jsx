import { useRef } from 'react'

// Choix du thème en trois vignettes : un aperçu des couleurs au-dessus du nom. C'est un groupe de boutons radio, comme `Segments` : une
// seule vignette dans l'ordre de tabulation, les flèches changent le choix. L'aperçu est décoratif (aria-hidden) : le nom accessible est
// le libellé. `apercu` dit quelle paire de couleurs montrer : « clair », « sombre » ou « systeme » (moitié clair, moitié sombre).
export default function Vignettes({ nom, valeur, options, onChoisir }) {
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
    <div className="vignettes" role="radiogroup" aria-label={nom}>
      {options.map((o, i) => (
        <button key={o.valeur} ref={(el) => { refs.current[i] = el }} type="button" role="radio" className="vignette" aria-checked={valeur === o.valeur} tabIndex={valeur === o.valeur ? 0 : -1} onClick={() => onChoisir(o.valeur)} onKeyDown={(e) => touche(e, i)}>
          <span className={`vignette__apercu vignette__apercu--${o.apercu}`} aria-hidden="true"><i /><i /></span>
          <span className="vignette__nom">{o.libelle}</span>
        </button>
      ))}
    </div>
  )
}
