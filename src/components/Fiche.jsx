import { useEffect, useRef, useState } from 'react'
import LigneSortie from './LigneSortie.jsx'
import CartesSortie from './CartesSortie.jsx'
import Icone from './Icone.jsx'
import ImageGrande from './ImageGrande.jsx'
import { Compteur } from './Compteur.jsx'
import { jaquetteDe } from '../lib/igdb.js'
import { lignesJeu, consoleAchat } from '../lib/lignes.js'
import { consoleRetenue, styleConsole } from '../lib/plateformes.js'
import { prochainMessage, texteMessage } from '../lib/agenda.js'
import { chargerJeux } from '../lib/api.js'
import { urlTrailer } from '../lib/trailer.js'
import { detailReport, signeReport } from '../lib/actualiser.js'
import { aCompteARebours, aujourdhuiParis, libelleDate, nomRegion } from '../lib/dates.js'

const LIENS = { wikipedia: (t) => `https://fr.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}` }
const INFOS = [['developpeurs', 'Développeur'], ['editeurs', 'Éditeur'], ['modes', 'Modes de jeu']]

// Description et infos du jeu en cartes, puis `children` (le trailer), puis leur source tout en bas : le texte de Wikipédia est sous licence
// CC BY-SA, l'attribution est donc affichée. La description est coupée à 3 lignes avec « Lire la suite » : le bouton n'apparaît qu'au-delà de 140 caractères, estimation de ce
// qui dépasse trois lignes dans la fiche (pas une mesure).
const LONGUE = 140
function FicheInfos({ fiche, children }) {
  const [deplie, setDeplie] = useState(false)
  const lignes = INFOS.filter(([cle]) => fiche[cle].length).map(([cle, nom]) => [nom, fiche[cle].join(', ')])
  if (fiche.serie) lignes.push(['Série', fiche.serie])
  const s = fiche.source
  const longue = fiche.description.length > LONGUE
  return (
    <section className="fiche__infos" aria-label="Description du jeu">
      {fiche.description && <p id="fiche-description" className={`fiche__description${longue && !deplie ? ' fiche__description--coupee' : ''}`}>{fiche.description}</p>}
      {fiche.description && longue && <button type="button" className="bouton bouton--tonal" aria-expanded={deplie} aria-controls="fiche-description" onClick={() => setDeplie(!deplie)}>{deplie ? 'Réduire' : 'Lire la suite'}</button>}
      {lignes.length > 0 && <dl>{lignes.map(([nom, valeur]) => <div key={nom}><dt>{nom}</dt><dd>{valeur}</dd></div>)}</dl>}
      {children}
      {s && (
        <p className="dim">Source : {s.nom === 'wikipedia' && s.titre
          ? <a href={LIENS.wikipedia(s.titre)} target="_blank" rel="noopener noreferrer">Wikipédia, « {s.titre} »</a>
          : s.nom === 'wikipedia' ? 'Wikipédia' : 'RAWG'}{s.nom === 'wikipedia' ? ' (CC BY-SA 4.0)' : ''}</p>
      )}
    </section>
  )
}

// À propos d'abord (ordre voulu par Antoni) ; la fiche s'ouvre dessus quand le jeu a une description, sinon sur les sorties.
const ONGLETS = [['apropos', 'À propos'], ['sorties', 'Sorties'], ['gerer', 'Gérer']]

// Fiche d'un jeu en trois onglets (À propos, Sorties, Gérer) sous un en-tête fixe : jaquette (un bouton qui l'ouvre en grand), titre et
// compte à rebours de la sortie la plus proche. Sorties : une ligne par console avec sa date et son
// compteur (chaque carte est aussi le choix « ma console »), puis le prochain message Discord. C'est un <dialog> natif : le focus y reste, Échap le ferme.
// Jeu dont les dates ont été corrigées à la main : IGDB ne les écrase plus. La fiche relit IGDB pour montrer ce qu'il annonce
// aujourd'hui, et propose de reprendre ses dates (le jeu est alors relu de nouveau chaque jour).
function DatesFigees({ jeu, relais, maintenant, onReprendre }) {
  const [igdb, setIgdb] = useState(relais ? 'chargement' : null) // null, 'chargement', { sorties } ou { erreur } ; la fiche se remonte à chaque ouverture
  const [echec, setEchec] = useState('')
  useEffect(() => {
    if (!relais) return undefined
    const ctrl = new AbortController()
    chargerJeux(relais, [jeu.igdbId], { signal: ctrl.signal }).then(
      (liste) => setIgdb(liste[0]?.sorties?.length ? liste[0] : { erreur: "IGDB n'a aucune date : garde les tiennes." }),
      (e) => { if (e?.name !== 'AbortError') setIgdb({ erreur: e?.message ?? "IGDB injoignable : vérifie ta connexion et l'adresse du relais dans Réglages." }) },
    )
    return () => ctrl.abort()
  }, [jeu.igdbId, relais])
  const reprendre = () => { const r = onReprendre(jeu, igdb); setEchec(r.ok ? '' : r.raison) }
  return (
    <section className="fiche__igdb" aria-label="Dates figées">
      <h3>Dates figées</h3>
      {!relais && <p className="dim">Pas de relais : ajoute son adresse dans Réglages.</p>}
      {igdb === 'chargement' && <p className="dim" role="status">Lecture des dates d'IGDB…</p>}
      {igdb?.erreur && <p className="erreur" role="alert">{igdb.erreur}</p>}
      {igdb?.sorties && (
        <>
          <p>IGDB annonce :</p>
          <ul className="sorties">
            {[...igdb.sorties].sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9')).map((s) => <li key={`${s.plateforme}|${s.region}`}>{s.plateforme}{nomRegion(s.region) ? ` (${nomRegion(s.region)})` : ''} : {libelleDate(s, maintenant)}</li>)}
          </ul>
          <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={reprendre}><Icone nom="actualiser" /> Reprendre les dates d'IGDB</button>
          {echec && <p className="erreur" role="alert">{echec}</p>}
        </>
      )}
    </section>
  )
}

export default function Fiche({ jeu, relais, machines, region, maintenant, onFermer, onRetirer, onModifier, onReprendre, onConsolePrevue, onPrecommande }) {
  const ref = useRef(null)
  const refsOnglets = useRef([])
  const [onglet, setOnglet] = useState(jeu.fiche ? 'apropos' : 'sorties') // sans description, « À propos » n'aurait qu'un message d'aide : on ouvre sur la date
  const [zoom, setZoom] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])

  // La fiche montre les dates de TOUTES les consoles (`toutes`) ; les cartes, seulement celle de la console prévue. Le compte à rebours
  // de l'en-tête suit la console prévue quand il y en a une.
  const options = { preferMonde: region === 'monde', toutes: true }
  const cles = [...new Set(lignesJeu(jeu, machines, options).flatMap((l) => l.cles))]
  const parConsole = cles.map((cle) => lignesJeu(jeu, machines, { ...options, filtre: cle })[0])
  const prevue = consoleRetenue(jeu, cles)
  const aujourdhui = aujourdhuiParis(maintenant)
  const candidates = parConsole.filter((l) => aCompteARebours(l) && l.date >= aujourdhui && (!prevue || l.cles[0] === prevue))
  const proche = candidates.sort((a, b) => a.date.localeCompare(b.date))[0]
  const message = proche ? texteMessage(prochainMessage(proche.date, maintenant), maintenant) : ''
  const report = detailReport(jeu, maintenant)
  const signeDe = (l) => signeReport(jeu, l, maintenant, { duree: Infinity })
  const lien = urlTrailer(jeu.titre)
  const trailer = lien && (
    <a className="bouton bouton--tonal bouton--avec-icone bouton--lien" href={lien} target="_blank" rel="noopener noreferrer">
      <Icone nom="lecture" />Voir le trailer<span className="cache"> (nouvel onglet, YouTube)</span>
    </a>
  )
  // `cover_big_2x` (528 px de large, mesuré) et non `cover_big` (264 px) : la jaquette de l'en-tête s'affiche à 128 px CSS, soit 380 px et plus
  // sur un écran dense, où la petite taille serait floue. Le zoom garde la taille 1080p.
  const url = jaquetteDe(jeu, 'cover_big_2x')
  // IGDB propose une taille « 1080p » (1920 × 1080, doc « Images ») : la jaquette y est rendue à 1080 px de haut. Les autres sources n'ont qu'une image.
  const urlGrande = jaquetteDe(jeu, '1080p')

  // Onglets : flèches gauche et droite, début et fin ; seul l'onglet actif est dans l'ordre de tabulation.
  const touche = (e, i) => {
    const j = { ArrowRight: (i + 1) % ONGLETS.length, ArrowLeft: (i - 1 + ONGLETS.length) % ONGLETS.length, Home: 0, End: ONGLETS.length - 1 }[e.key]
    if (j === undefined) return
    e.preventDefault()
    setOnglet(ONGLETS[j][0])
    refsOnglets.current[j]?.focus()
  }

  return (
    <dialog ref={ref} className="fiche" aria-labelledby="t-fiche" onClose={onFermer} onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      <div className="fiche__contenu">
        <div className={`fiche__tete${url ? ' fiche__tete--affiche' : ''}`}>
          {/* Fond de l'affiche : la même image, floutée par le CSS. Une <img> et non un `url()` dans une variable CSS : l'adresse vient du
              stockage ou du réseau, elle ne doit jamais être recopiée dans du CSS. Masquée tant que la mise en page compacte s'applique. */}
          {url && <img className="fiche__fond" src={url} alt="" aria-hidden="true" />}
          {url ? (
            <button type="button" className="jaquette jaquette--bouton" aria-label="Agrandir la jaquette" onClick={() => setZoom(true)}><img src={url} alt="" /></button>
          ) : <div className="jaquette" />}
          <div className="fiche__titre">
            <h2 id="t-fiche">{jeu.titre}</h2>
            {proche && <p className="fiche__compte">{libelleDate(proche, maintenant)} · <Compteur iso={proche.date} maintenant={maintenant} /></p>}
            {jeu.precommande && <p><span className="pre-rond" style={styleConsole(consoleAchat(jeu, machines))} role="img" aria-label="Précommandé"><Icone nom="precommande" taille={16} /></span></p>}
            {report && <div className={`bandeau-report bandeau-report--${report.sorte}`}><b>{report.titre}</b><span>{report.detail}</span></div>}
            {jeu.horsMachines && <p className="dim">Hors de tes machines</p>}
            {jeu.source === 'manuel' && <p className="dim">Ajouté à la main</p>}
            {jeu.modifie && <p className="dim">Dates figées : IGDB ne les écrase plus.</p>}
          </div>
          <button type="button" className="bouton bouton--tonal bouton--icone" aria-label="Fermer" onClick={onFermer}><Icone nom="fermer" /></button>
          {/* Une pastille par console avec sa date, visible quel que soit l'onglet (doublon voulu avec « Sorties », demande d'Antoni du 14/12/2026) ; après le bouton Fermer pour qu'il reste en haut à droite du titre ;
              la console prévue est entourée (anneau de la couleur du texte : il se voit en clair comme en sombre) et annoncée aux lecteurs d'écran. */}
          {parConsole.length > 0 && (
            <ul className="fiche__consoles" aria-label="Sorties par console">
              {parConsole.map((l) => (
                <li key={l.cles[0]} className={`pastille${l.cles[0] === prevue ? ' pastille--prevue' : ''}`} style={styleConsole(l.cles[0])}>
                  <span>{l.cles[0]}</span> <b>{libelleDate(l, maintenant)}</b>{l.cles[0] === prevue && <span className="cache"> (console prévue)</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="onglets" role="tablist" aria-label="Sections de la fiche">
          {ONGLETS.map(([cle, nom], i) => (
            <button key={cle} ref={(el) => { refsOnglets.current[i] = el }} type="button" role="tab" id={`onglet-${cle}`} className="onglet" aria-selected={onglet === cle} aria-controls={`panneau-${cle}`} tabIndex={onglet === cle ? 0 : -1} onClick={() => setOnglet(cle)} onKeyDown={(e) => touche(e, i)}>{nom}</button>
          ))}
        </div>
        <div role="tabpanel" id="panneau-apropos" aria-labelledby="onglet-apropos" className="fiche__panneau" hidden={onglet !== 'apropos'}>
          {jeu.fiche ? <FicheInfos fiche={jeu.fiche}>{trailer}</FicheInfos> : <><p className="dim">Pas de description. Ajoute-en une : Gérer › Modifier › Compléter la fiche.</p>{trailer}</>}
        </div>
        <div role="tabpanel" id="panneau-sorties" aria-labelledby="onglet-sorties" className="fiche__panneau" hidden={onglet !== 'sorties'}>
          {cles.length > 1 ? (
            <div className="fiche__prevue">
              <CartesSortie lignes={parConsole} prevue={prevue} maintenant={maintenant} signeDe={signeDe} onChoisir={(v) => onConsolePrevue(jeu, v)} />
              <p className="dim">{prevue ? 'Les cartes montrent seulement la date de cette console.' : "Console d'achat : les cartes n'affichent que sa date."}</p>
            </div>
          ) : (
            <ul className="sorties">
              {parConsole.map((l) => <LigneSortie key={l.cles[0]} ligne={l} maintenant={maintenant} signe={signeDe(l)} />)}
            </ul>
          )}
          {/* Précommandé : une carte à cocher sous les dates (même gabarit que les consoles de Réglages) ; cochée, la puce apparaît dans l'en-tête,
              la carte du jeu et le héros. Un réglage par jeu, pas par console. */}
          <div className="fiche__pre">
            <button type="button" role="switch" className="carte-machine" style={styleConsole(consoleAchat(jeu, machines))} aria-checked={jeu.precommande === true} onClick={() => onPrecommande(jeu, jeu.precommande !== true)}>
              <span className="carte-machine__nom carte-machine__nom--icone"><Icone nom="precommande" taille={22} />Précommandé</span>
              <span className="carte-machine__coche" aria-hidden="true">{jeu.precommande && <Icone nom="coche" />}</span>
            </button>
            <p className="dim">Se voit sur la carte du jeu et dans le héros.</p>
          </div>
          {message && <p className="dim">Prochain message Discord : {message}</p>}
          {jeu.modifie && jeu.source === 'igdb' && <DatesFigees jeu={jeu} relais={relais} maintenant={maintenant} onReprendre={onReprendre} />}
        </div>
        <div role="tabpanel" id="panneau-gerer" aria-labelledby="onglet-gerer" className="fiche__panneau" hidden={onglet !== 'gerer'}>
          <button type="button" className="bouton bouton--plein bouton--avec-icone" onClick={() => onModifier(jeu)}><Icone nom="modifier" /> Modifier</button>
          {/* Supprimer seul dans un cadre : jamais au même niveau que Modifier, pour qu'on ne le touche pas par erreur. */}
          <section className="fiche__danger" aria-labelledby="t-danger">
            <h3 id="t-danger">Zone dangereuse</h3>
            <button type="button" className="bouton bouton--risque bouton--avec-icone" onClick={() => { onRetirer(jeu); onFermer() }}><Icone nom="supprimer" /> Supprimer ce jeu</button>
            <p className="dim">5 secondes pour annuler.</p>
          </section>
        </div>
      </div>
      {zoom && urlGrande && <ImageGrande url={urlGrande} titre={jeu.titre} onFermer={() => setZoom(false)} />}
    </dialog>
  )
}
