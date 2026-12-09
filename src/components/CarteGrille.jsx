import Pastille from './Pastille.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu } from '../lib/lignes.js'
import { aCompteARebours, aujourdhuiParis, progression, texteDate } from '../lib/dates.js'

// Carte de la grille : jaquette avec les pastilles de console en haut à gauche, titre, sortie la plus proche avec « +N consoles »
// et une barre de progression. Toute la carte est UN bouton qui ouvre la fiche.
export default function CarteGrille({ jeu, machines, region, filtre, maintenant, onOuvrir }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const aujourdhui = aujourdhuiParis(maintenant)
  const proche = lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) || lignes[0]
  const cles = [...new Set(lignes.flatMap((l) => l.cles))]
  const autres = Math.max(0, cles.length - (proche?.cles.length ?? 0))
  const url = jaquetteDe(jeu, 'cover_big')
  const exacte = proche && aCompteARebours(proche)
  const pct = exacte ? Math.round(progression(proche.date, maintenant, jeu.annonce) * 100) : 0
  return (
    <li className="grille__carte">
      <button type="button" className="grille__bouton" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>
        <span className="grille__jaquette">
          {url ? <img src={url} alt="" loading="lazy" /> : null}
          <span className="grille__pastilles">{cles.map((cle) => <Pastille key={cle} cle={cle} />)}</span>
        </span>
        <b className="grille__titre">{jeu.titre}</b>
        {proche ? (
          <span className="grille__sortie">
            <span>{texteDate(proche)}{autres > 0 ? ` · +${autres} console${autres > 1 ? 's' : ''}` : ''}</span>
            {exacte && <Compteur iso={proche.date} maintenant={maintenant} />}
          </span>
        ) : <span className="dim">Aucune sortie sur tes machines</span>}
        {exacte && <span className="barre" role="progressbar" aria-label="Avancement vers la sortie" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span className="barre__rempli" style={{ width: `${pct}%` }} /></span>}
      </button>
    </li>
  )
}
