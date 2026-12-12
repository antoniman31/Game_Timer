import LignesSorties from './LignesSorties.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu } from '../lib/lignes.js'
import { couleurDe } from '../lib/plateformes.js'
import { aCompteARebours, aujourdhuiParis, progression } from '../lib/dates.js'

// Carte d'un jeu : jaquette (cadre réservé au rapport 264 × 374 d'IGDB, sans saut de mise en page), titre, une ligne par date.
// Un liseré de la couleur de la console quand le jeu n'en montre qu'une seule.
export default function CarteJeu({ jeu, machines, region, filtre, maintenant, onRetirer, onOuvrir }) {
  const lignes = lignesJeu(jeu, machines, { preferMonde: region === 'monde', filtre })
  const seule = lignes.length > 0 && new Set(lignes.flatMap((l) => l.cles)).size === 1 ? lignes[0].cles[0] : ''
  const url = jaquetteDe(jeu, 'cover_big')
  const proche = lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhuiParis(maintenant))
  const pct = proche ? Math.round(progression(proche.date, maintenant, jeu.annonce) * 100) : 0
  return (
    <li className="jeu" style={seule ? { '--console': couleurDe(seule) } : undefined} data-liseree={seule ? 'oui' : undefined}>
      <div className="jaquette jaquette--petite">{url ? <img src={url} alt="" loading="lazy" /> : null}</div>
      <div className="jeu__texte">
        <button type="button" className="jeu__titre lien-fiche" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
        {jeu.horsMachines && <span className="dim">Hors de tes machines</span>}
        <LignesSorties jeu={jeu} machines={machines} region={region} filtre={filtre} maintenant={maintenant} />
        {proche && <span className="barre" role="progressbar" aria-label="Avancement vers la sortie" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span className="barre__rempli" style={{ width: `${pct}%` }} /></span>}
      </div>
      <button type="button" className="bouton bouton--risque" onClick={() => onRetirer(jeu)} aria-label={`Retirer ${jeu.titre}`}>Retirer</button>
    </li>
  )
}
