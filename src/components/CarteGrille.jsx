import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu } from '../lib/lignes.js'
import { aCompteARebours, aujourdhuiParis, compteur, dateCourte, jalon, texteDate } from '../lib/dates.js'

// Carte de la grille : jaquette avec les pastilles de console en haut à gauche et, pour une sortie à venir, un bandeau plein « J-46 » + date
// courte en bas ; puis le titre et le compte à rebours exact, avec « +N consoles ». Sans bandeau (sortie passée, date vague), la date
// complète reste sous le titre. Toute la carte est UN bouton qui ouvre la fiche.
export default function CarteGrille({ jeu, machines, region, filtre, maintenant, onOuvrir }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const aujourdhui = aujourdhuiParis(maintenant)
  const proche = lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) || lignes[0]
  const cles = [...new Set(lignes.flatMap((l) => l.cles))]
  const autres = Math.max(0, cles.length - (proche?.cles.length ?? 0))
  const url = jaquetteDe(jeu, 'cover_big')
  const exacte = proche && aCompteARebours(proche)
  const repere = exacte ? jalon(proche.date, maintenant) : null
  const suite = autres > 0 ? `+${autres} console${autres > 1 ? 's' : ''}` : ''
  return (
    <li className="grille__carte">
      <button type="button" className="grille__bouton" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>
        <span className="grille__jaquette">
          {url ? <img src={url} alt="" loading="lazy" /> : null}
          <span className="grille__pastilles">{cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
          {repere && <span className={`grille__bandeau palier--${compteur(proche.date, maintenant).palier}`} aria-hidden="true"><b>{repere}</b><span>{dateCourte(proche.date, maintenant)}</span></span>}
        </span>
        <b className="grille__titre">{jeu.titre}</b>
        {proche ? (
          <span className="grille__sortie">
            {repere ? (suite && <span>{suite}</span>) : <span>{texteDate(proche)}{suite ? ` · ${suite}` : ''}</span>}
            {exacte && <Compteur iso={proche.date} maintenant={maintenant} />}
          </span>
        ) : <span className="dim">Aucune sortie sur tes machines</span>}
      </button>
    </li>
  )
}
