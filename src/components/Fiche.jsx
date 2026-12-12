import { useEffect, useRef } from 'react'
import LigneSortie from './LigneSortie.jsx'
import Icone from './Icone.jsx'
import Frise from './Frise.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu } from '../lib/lignes.js'
import { aCompteARebours, aujourdhuiParis, texteDate } from '../lib/dates.js'
import { prochainMessage, texteMessage } from '../lib/agenda.js'

const LIENS = { wikipedia: (t) => `https://fr.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}` }
const INFOS = [['developpeurs', 'Développeur'], ['editeurs', 'Éditeur'], ['modes', 'Modes de jeu']]

// Description et infos du jeu, avec leur source : le texte de Wikipédia est sous licence CC BY-SA, l'attribution est donc affichée.
function FicheInfos({ fiche }) {
  const lignes = INFOS.filter(([cle]) => fiche[cle].length).map(([cle, nom]) => [nom, fiche[cle].join(', ')])
  if (fiche.serie) lignes.push(['Série', fiche.serie])
  const s = fiche.source
  return (
    <section className="fiche__infos" aria-label="Description du jeu">
      {fiche.description && <p className="fiche__description">{fiche.description}</p>}
      {lignes.length > 0 && <dl>{lignes.map(([nom, valeur]) => <div key={nom}><dt>{nom}</dt><dd>{valeur}</dd></div>)}</dl>}
      {s && (
        <p className="dim">Source : {s.nom === 'wikipedia' && s.titre
          ? <a href={LIENS.wikipedia(s.titre)} target="_blank" rel="noopener noreferrer">Wikipédia, « {s.titre} »</a>
          : s.nom === 'wikipedia' ? 'Wikipédia' : 'RAWG'}{s.nom === 'wikipedia' ? ' (CC BY-SA 4.0)' : ''}</p>
      )}
    </section>
  )
}

// Fiche d'un jeu : une ligne par console avec sa date et son compteur, puis la frise des 14 prochains jours pour la sortie la
// plus proche (du texte au-delà). C'est un <dialog> natif : le focus y reste, Échap le ferme.
export default function Fiche({ jeu, machines, region, maintenant, onFermer, onRetirer, onModifier }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])

  const options = { preferMonde: region === 'monde' }
  const cles = [...new Set(lignesJeu(jeu, machines, options).flatMap((l) => l.cles))]
  const parConsole = cles.map((cle) => lignesJeu(jeu, machines, { ...options, filtre: cle })[0])
  const aujourdhui = aujourdhuiParis(maintenant)
  const proche = parConsole.filter((l) => aCompteARebours(l) && l.date >= aujourdhui).sort((a, b) => a.date.localeCompare(b.date))[0]
  const message = proche ? texteMessage(prochainMessage(proche.date, maintenant), maintenant) : ''
  const url = jaquetteDe(jeu, 'cover_big')

  return (
    <dialog ref={ref} className="fiche" aria-labelledby="t-fiche" onClose={onFermer} onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      <div className="fiche__contenu">
        <div className="fiche__tete">
          <div className="jaquette">{url ? <img src={url} alt="" /> : null}</div>
          <div>
            <h2 id="t-fiche">{jeu.titre}</h2>
            {jeu.horsMachines && <p className="dim">Hors de tes machines</p>}
            {jeu.source === 'manuel' && <p className="dim">Ajouté à la main</p>}
            {jeu.modifie && <p className="dim">Dates figées : IGDB ne les écrase plus.</p>}
          </div>
        </div>
        {jeu.fiche && <FicheInfos fiche={jeu.fiche} />}
        <ul className="sorties">
          {parConsole.map((l) => <LigneSortie key={l.cles[0]} ligne={l} maintenant={maintenant} />)}
        </ul>
        {proche && (
          <div className="fiche__frise">
            <h3>Prochaine sortie : {texteDate(proche)}</h3>
            <Frise iso={proche.date} maintenant={maintenant} />
            <p className="dim">Dans <Compteur iso={proche.date} maintenant={maintenant} /></p>
            {message && <p className="dim">Prochain message Discord : {message}</p>}
          </div>
        )}
        <div className="choix">
          <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={onFermer}><Icone nom="fermer" /> Fermer</button>
          <button type="button" className="bouton bouton--plein bouton--avec-icone" onClick={() => onModifier(jeu)}><Icone nom="modifier" /> Modifier</button>
          <button type="button" className="bouton bouton--risque bouton--avec-icone" onClick={() => { onRetirer(jeu); onFermer() }}><Icone nom="supprimer" /> Supprimer</button>
        </div>
      </div>
    </dialog>
  )
}
