import { useState } from 'react'
import Feuille from './Feuille.jsx'
import Icone from './Icone.jsx'
import CompleterFiche from './CompleterFiche.jsx'
import { PRECISIONS_SAISIE, ANNEE_MIN, ANNEE_MAX, ligneVide, validerEdition, brouillonModifie } from '../lib/edition.js'
import { CLES } from '../lib/plateformes.js'
import { texteDepuisListe } from '../lib/fiche.js'

// Les champs sont déclarés ICI, au niveau du module, jamais dans le corps d'`EditionJeu` : un composant recréé à chaque rendu est
// démonté et remonté à chaque frappe, le champ perd le focus et le clavier du téléphone se ferme après chaque lettre (leçon de
// game-library, où ajouter un jeu à la main était devenu impossible pour cette raison).
function Champ({ libelle, aide, erreur, children }) {
  return (
    <label className="champ">
      <span className="champ__libelle">{libelle}{aide ? ` · ${aide}` : ''}</span>
      {children}
      {erreur && <span className="champ__erreur" role="alert">{erreur}</span>}
    </label>
  )
}

function LigneDate({ ligne, indice, erreur, consoles, peutRetirer, onChange, onRetirer }) {
  const maj = (champ) => (e) => onChange(indice, { [champ]: e.target.value })
  const n = indice + 1
  return (
    <fieldset className="saisie-sortie">
      <legend>Sortie {n}{ligne.region !== 'europe' ? ` (${ligne.region})` : ''}</legend>
      <label className="champ"><span className="champ__libelle">Console</span>
        <select value={ligne.plateforme} onChange={maj('plateforme')}>{consoles.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      </label>
      <label className="champ"><span className="champ__libelle">Précision de la date</span>
        <select value={ligne.precision} onChange={maj('precision')}>{PRECISIONS_SAISIE.map(([cle, libelle]) => <option key={cle} value={cle}>{libelle}</option>)}</select>
      </label>
      {ligne.precision === 'jour' && <label className="champ"><span className="champ__libelle">Date</span><input type="date" value={ligne.jour} onChange={maj('jour')} /></label>}
      {ligne.precision === 'mois' && <label className="champ"><span className="champ__libelle">Mois</span><input type="month" value={ligne.mois} onChange={maj('mois')} /></label>}
      {ligne.precision === 'trimestre' && (
        <>
          <label className="champ"><span className="champ__libelle">Trimestre</span>
            <select value={ligne.trimestre} onChange={maj('trimestre')}>{[1, 2, 3, 4].map((t) => <option key={t} value={t}>T{t}</option>)}</select>
          </label>
          <label className="champ"><span className="champ__libelle">Année</span><input type="number" inputMode="numeric" min={ANNEE_MIN} max={ANNEE_MAX} value={ligne.annee} onChange={maj('annee')} /></label>
        </>
      )}
      {ligne.precision === 'annee' && <label className="champ"><span className="champ__libelle">Année</span><input type="number" inputMode="numeric" min={ANNEE_MIN} max={ANNEE_MAX} value={ligne.annee} onChange={maj('annee')} /></label>}
      {erreur && <p className="champ__erreur" role="alert">{erreur}</p>}
      {peutRetirer && <button type="button" className="bouton bouton--risque" onClick={() => onRetirer(indice)} aria-label={`Retirer la sortie ${n}`}>Retirer cette console</button>}
    </fieldset>
  )
}

// Formulaire d'ajout à la main et de modification d'une fiche, dans une feuille du bas. La saisie reste dans un brouillon local :
// « Annuler » retrouve vraiment l'état d'avant, et rien n'est écrit en stockage à chaque lettre. Échap, un tap hors de la feuille
// ou « Annuler » avec une saisie en cours demandent d'abord confirmation, dans la page (pas de boîte du navigateur).
// `onEnregistrer(valeurs)` rend { ok } ou { ok: false, raison }.
export default function EditionJeu({ libelle, initial, machines, cleRawg, cleSgdb, relais, aideJaquette, etiquette, onEnregistrer, onFermer }) {
  const [brouillon, setBrouillon] = useState(initial)
  const [erreurs, setErreurs] = useState({})
  const [echec, setEchec] = useState('')
  const [confirmer, setConfirmer] = useState(false)

  const modifie = brouillonModifie(brouillon, initial)
  const demanderFermeture = () => { if (modifie) setConfirmer(true); else onFermer() }
  // Un message d'erreur disparaît dès que le champ concerné change : il ne doit pas rester affiché sur une valeur déjà corrigée.
  const effacer = (...cles) => setErreurs((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !cles.includes(k))))
  const champ = (cle) => (e) => { setBrouillon((b) => ({ ...b, [cle]: e.target.value })); effacer(cle) }
  // « Compléter la fiche » : seuls les champs que la source renseigne remplacent le brouillon (une série saisie à la main n'est pas effacée
  // parce que Wikipédia n'en connaît pas). Le second argument est l'image choisie comme jaquette.
  const appliquerFiche = (fiche, image) => {
    if (image) { setBrouillon((b) => ({ ...b, jaquette: image })); effacer('jaquette'); return }
    setBrouillon((b) => ({
      ...b,
      description: fiche.description || b.description,
      developpeurs: fiche.developpeurs.length ? texteDepuisListe(fiche.developpeurs) : b.developpeurs,
      editeurs: fiche.editeurs.length ? texteDepuisListe(fiche.editeurs) : b.editeurs,
      modes: fiche.modes.length ? texteDepuisListe(fiche.modes) : b.modes,
      serie: fiche.serie || b.serie,
      ficheSource: fiche.source ?? b.ficheSource,
    }))
    effacer('description', 'developpeurs', 'editeurs', 'modes', 'serie')
  }
  const majLigne = (i, patch) => { setBrouillon((b) => ({ ...b, sorties: b.sorties.map((l, k) => (k === i ? { ...l, ...patch } : l)) })); effacer(`sortie-${i}`) }
  const ajouterLigne = () => { setBrouillon((b) => ({ ...b, sorties: [...b.sorties, ligneVide(machines.find((m) => !b.sorties.some((l) => l.plateforme === m)) ?? CLES[0])] })); effacer('sorties') }
  // Les indices changent quand une ligne part : les erreurs de lignes sont toutes effacées, la validation les recalcule à l'enregistrement.
  const retirerLigne = (i) => { setBrouillon((b) => ({ ...b, sorties: b.sorties.filter((_, k) => k !== i) })); setErreurs((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith('sortie-')))) }

  const enregistrer = (e) => {
    e.preventDefault()
    const { erreurs: err, valeurs } = validerEdition(brouillon)
    setErreurs(err)
    if (!valeurs) { setEchec(''); return }
    const r = onEnregistrer(valeurs)
    if (!r.ok) setEchec(r.raison)
  }

  // Une console de la liste qui n'est pas dans les sept connues (IGDB garde le nom qu'il renvoie) reste choisissable.
  const consoles = [...new Set([...CLES, ...brouillon.sorties.map((l) => l.plateforme)])]
  const horsMachines = brouillon.sorties.length > 0 && !brouillon.sorties.some((l) => machines.includes(l.plateforme))

  return (
    <Feuille libelle={libelle} onFermer={onFermer} onDemandeFermeture={demanderFermeture} sansFermer>
      <form className="formulaire" onSubmit={enregistrer} noValidate>
        <h2>{libelle}</h2>
        {etiquette && <p className="dim">{etiquette}</p>}
        <Champ libelle="Titre" erreur={erreurs.titre}><input type="text" value={brouillon.titre} onChange={champ('titre')} autoComplete="off" /></Champ>
        <Champ libelle="Adresse de la jaquette" aide={aideJaquette || 'facultatif, en https'} erreur={erreurs.jaquette}><input type="url" inputMode="url" value={brouillon.jaquette} onChange={champ('jaquette')} autoComplete="off" spellCheck="false" /></Champ>
        <CompleterFiche titre={brouillon.titre} cleRawg={cleRawg} cleSgdb={cleSgdb} relais={relais} onChoisir={appliquerFiche} />
        <Champ libelle="Description" aide="facultatif" erreur={erreurs.description}><textarea rows={5} value={brouillon.description} onChange={champ('description')} /></Champ>
        <Champ libelle="Développeur" aide="séparés par des virgules" erreur={erreurs.developpeurs}><input type="text" value={brouillon.developpeurs} onChange={champ('developpeurs')} autoComplete="off" /></Champ>
        <Champ libelle="Éditeur" aide="séparés par des virgules" erreur={erreurs.editeurs}><input type="text" value={brouillon.editeurs} onChange={champ('editeurs')} autoComplete="off" /></Champ>
        <Champ libelle="Modes de jeu" aide="solo, multijoueur…" erreur={erreurs.modes}><input type="text" value={brouillon.modes} onChange={champ('modes')} autoComplete="off" /></Champ>
        <Champ libelle="Série" aide="facultatif" erreur={erreurs.serie}><input type="text" value={brouillon.serie} onChange={champ('serie')} autoComplete="off" /></Champ>
        {brouillon.sorties.map((l, i) => (
          // La clé est l'indice : les lignes n'ont pas d'identité propre, et un indice stable garde le focus pendant la frappe.
          <LigneDate key={i} ligne={l} indice={i} erreur={erreurs[`sortie-${i}`]} consoles={consoles} peutRetirer={brouillon.sorties.length > 1} onChange={majLigne} onRetirer={retirerLigne} />
        ))}
        {erreurs.sorties && <p className="champ__erreur" role="alert">{erreurs.sorties}</p>}
        <button type="button" className="bouton bouton--tonal" onClick={ajouterLigne}>Ajouter une console</button>
        {horsMachines && <p className="dim">Aucune console cochée dans Réglages : jeu rangé « Hors de tes machines ».</p>}
        {echec && <p className="erreur" role="alert">{echec}</p>}
        {confirmer && (
          <div className="alerte" role="alertdialog" aria-labelledby="t-abandon">
            <p id="t-abandon"><b>Abandonner les modifications ?</b> Ce que tu as saisi sera perdu.</p>
            <div className="choix">
              <button type="button" className="bouton bouton--risque" onClick={onFermer}>Abandonner</button>
              <button type="button" className="bouton bouton--plein" onClick={() => setConfirmer(false)}>Continuer la saisie</button>
            </div>
          </div>
        )}
        <div className="choix">
          <button type="submit" className="bouton bouton--plein bouton--avec-icone"><Icone nom="enregistrer" /> Enregistrer</button>
          <button type="button" className="bouton bouton--tonal" onClick={demanderFermeture}>Annuler</button>
        </div>
      </form>
    </Feuille>
  )
}
