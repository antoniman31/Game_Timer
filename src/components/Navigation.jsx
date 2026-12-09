import Icone from './Icone.jsx'

// Navigation principale : barre du bas sur téléphone (le pouce l'atteint), rail à gauche dès 600 px.
// De vrais boutons dans un <nav>, avec aria-current sur la vue affichée : on change de vue dans la même page.
const VUES = [
  { cle: 'avenir', libelle: 'À venir' },
  { cle: 'sortis', libelle: 'Sortis' },
  { cle: 'reglages', libelle: 'Réglages' },
]

export default function Navigation({ actuelle, nombres, onChoisir }) {
  return (
    <nav className="nav" aria-label="Sections">
      {VUES.map((v) => (
        <button key={v.cle} type="button" className="nav__item" aria-current={actuelle === v.cle ? 'page' : undefined} onClick={() => onChoisir(v.cle)}>
          <span className="nav__icone"><Icone nom={v.cle} /></span>
          <span>{v.libelle}{nombres[v.cle] !== undefined && <span className="nav__nombre"> ({nombres[v.cle]})</span>}</span>
        </button>
      ))}
    </nav>
  )
}
