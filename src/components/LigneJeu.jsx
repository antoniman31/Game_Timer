import Pastille from './Pastille.jsx'
import Icone from './Icone.jsx'
import Achat from './Achat.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { styleConsole } from '../lib/plateformes.js'
import { aCompteARebours, compteur, dateNumerique, ilYa, jalon, libelleDate, repereVague, texteDate } from '../lib/dates.js'
import { signeReport } from '../lib/actualiser.js'

// Ligne à deux étages de « À venir » (liste, par console) et de « Sortis » : le titre et le compte à rebours, puis les
// pastilles et la date. Le titre garde sa hauteur de texte ; la zone tactile de 48 px et plus est celle de toute la carte (lien
// étiré, `.etire`). Un jeu à plusieurs dates montre la plus proche et « +N dates » ; le détail est dans la fiche, où l'on retire aussi le jeu.
// Chaque ligne porte une languette à la place du chevron, un seul repère par ligne : « J-46 » ou « JOUR J » de la couleur du palier pour une
// sortie à venir (le compte à rebours exact est dans le héros et la fiche), « SORTI » en vert pour une sortie passée, languette pointillée
// « MARS / 2027 » pour une date vague, languette hachurée « TBD » sans date. La languette est décorative (aria-hidden) : son sens est
// aussi dans le texte de la ligne, lisible par un lecteur d'écran (date écrite, « Sorti le … », ou texte masqué `.cache` pour une date vague).
export default function LigneJeu({ jeu, ligne, plus = 0, consoleUnique = '', achat = '', teinte = '', note = '', maintenant, onOuvrir }) {
  const exacte = ligne ? aCompteARebours(ligne) : false
  const url = jaquetteDe(jeu, 'cover_big')
  const repere = exacte ? jalon(ligne.date, maintenant) : null
  const passee = exacte && repere === null
  const vague = ligne && !exacte ? repereVague(ligne) : null
  const anciennete = passee ? ilYa(ligne.date, maintenant) : null
  const signe = ligne ? signeReport(jeu, ligne, maintenant) : null
  return (
    <li className="ligne-jeu etire" style={consoleUnique ? styleConsole(consoleUnique) : undefined}>
      <div className="jaquette jaquette--petite">
        {url ? <img src={url} alt="" loading="lazy" /> : null}
        {/* Dans le coin de la jaquette et non dans la ligne des pastilles : à 360 px ou à texte agrandi, un élément de plus dans la ligne faisait passer la date à la ligne (+10 px, mesuré). */}
        {achat && <Achat cle={achat} />}
      </div>
      <div className="ligne-jeu__corps">
        <span className="ligne-jeu__t1">
          <button type="button" className="lien-etire ligne-jeu__titre" onClick={() => onOuvrir(jeu)} aria-label={`Ouvrir la fiche de ${jeu.titre}`}>{jeu.titre}</button>
          {/* Précommandé : une icône après le titre, hors du bouton (qui garde son nom) pour que son propre nom soit lu. */}
          {jeu.precommande && <span className="pre-rond" style={styleConsole(teinte)} role="img" aria-label="Précommandé"><Icone nom="precommande" taille={16} /></span>}
        </span>
        {ligne ? (
          <span className="ligne">
            <span className="ligne__pastilles">{ligne.cles.map((c) => <Pastille key={c} cle={c} />)}</span>
            {passee ? <span className="dim"><span className="cache">Sorti le </span>{dateNumerique(ligne.date, maintenant)}{anciennete ? ` · ${anciennete}` : ''}</span>
              : vague ? <span className="cache">{texteDate(ligne)}</span>
              : <span className="dim">{libelleDate(ligne, maintenant)}</span>}
            {plus > 0 && <span className="dim">+{plus} date{plus > 1 ? 's' : ''}</span>}
          </span>
        ) : <span className="dim">Aucune sortie annoncée sur tes machines.</span>}
        {signe && <span className={`signe signe--${signe.sorte}`}>{signe.libelle}</span>}
        {jeu.horsMachines && <span className="dim">Hors de tes machines</span>}
        {note && <span className="dim">{note}</span>}
      </div>
      {repere ? <span className={`ligne-jeu__jalon palier--${compteur(ligne.date, maintenant).palier}`} aria-hidden="true">{repere}</span>
        : passee ? <span className="ligne-jeu__jalon palier--sorti" aria-hidden="true">SORTI</span>
        : vague ? <span className={`ligne-jeu__jalon ${vague.tbd ? 'ligne-jeu__jalon--tbd' : 'ligne-jeu__jalon--vague'}`} aria-hidden="true"><b>{vague.gros}</b>{vague.an && <small>{vague.an}</small>}</span>
        : <span className="ligne-jeu__chevron" aria-hidden="true"><Icone nom="chevron" taille={20} /></span>}
    </li>
  )
}
