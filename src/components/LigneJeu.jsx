import Pastille from './Pastille.jsx'
import Icone from './Icone.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { couleurDe } from '../lib/plateformes.js'
import { aCompteARebours, compteur, jalon, texteDate } from '../lib/dates.js'

// Ligne à deux étages de « À venir » (liste, par console) et de « Sortis » : le titre et le compte à rebours, puis les
// pastilles et la date. Le titre garde sa hauteur de texte ; la zone tactile de 48 px et plus est celle de toute la carte (lien
// étiré, `.etire`). Un jeu à plusieurs dates montre la plus proche et « +N dates » ; le détail est dans la fiche, où l'on retire aussi le jeu.
// Une sortie à venir porte une languette de couleur « J-46 » (ou « JOUR J ») à la place du chevron et du compte à rebours exact, qui est dans
// le héros et la fiche : un seul repère par ligne. Une sortie passée (« Sortis ») et une date vague gardent leur ligne d'avant.
export default function LigneJeu({ jeu, ligne, plus = 0, consoleUnique = '', note = '', maintenant, onOuvrir }) {
  const exacte = ligne ? aCompteARebours(ligne) : false
  const url = jaquetteDe(jeu, 'cover_big')
  const repere = exacte ? jalon(ligne.date, maintenant) : null
  return (
    <li className="ligne-jeu etire" style={consoleUnique ? { '--console': couleurDe(consoleUnique) } : undefined}>
      <div className="jaquette jaquette--petite">{url ? <img src={url} alt="" loading="lazy" /> : null}</div>
      <div className="ligne-jeu__corps">
        <span className="ligne-jeu__t1">
          <button type="button" className="lien-etire ligne-jeu__titre" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
          {exacte && !repere && <Compteur iso={ligne.date} maintenant={maintenant} />}
        </span>
        {ligne ? (
          <span className="ligne">
            <span className="ligne__pastilles">{ligne.cles.map((c) => <Pastille key={c} cle={c} />)}</span>
            <span className="dim">{texteDate(ligne)}</span>
            {plus > 0 && <span className="dim">+{plus} date{plus > 1 ? 's' : ''}</span>}
          </span>
        ) : <span className="dim">Aucune sortie annoncée sur tes machines.</span>}
        {jeu.horsMachines && <span className="dim">Hors de tes machines</span>}
        {note && <span className="dim">{note}</span>}
      </div>
      {repere
        ? <span className={`ligne-jeu__jalon palier--${compteur(ligne.date, maintenant).palier}`} aria-hidden="true">{repere}</span>
        : <span className="ligne-jeu__chevron" aria-hidden="true"><Icone nom="chevron" taille={20} /></span>}
    </li>
  )
}
