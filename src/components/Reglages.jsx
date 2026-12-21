import { useState } from 'react'
import Signature from './Signature.jsx'
import MiseAJour from './MiseAJour.jsx'
import Sauvegarde from './Sauvegarde.jsx'
import Segments from './Segments.jsx'
import Vignettes from './Vignettes.jsx'
import Icone from './Icone.jsx'
import Groupe from './Groupe.jsx'
import { GROUPES, NOMS, ICONES, resumerGroupes, groupeInitial, basculerGroupe, alertesReglages } from '../lib/groupes-reglages.js'
import { etatSauvegarde } from '../lib/sauvegarde.js'
import { versionTexte } from '../lib/mention.js'
import { CHOIX } from '../lib/theme.js'
import { CLES, styleConsole } from '../lib/plateformes.js'
import { ecrireRelais, ecrireCleRelais, lireCleRelais, ecrireCleRawg, ecrireCleSgdb } from '../lib/reglages.js'
import { testerCleRawg, testerCleSgdb } from '../lib/api.js'
import { genererCode, normaliserCode } from '../lib/synchro.js'

const LIBELLE = { systeme: 'Système', clair: 'Clair', sombre: 'Sombre' }

export default function Reglages({ groupeAOuvrir, choixTheme, onTheme, machines, onMachines, region, onRegion, relais, onRelais, code, onCode, synchro, onEssai, cleRawg, onCleRawg, cleSgdb, onCleSgdb, jeux, derniereSauvegarde, maintenant, preparerExport, onExporte, onAppliquerSauvegarde, abimee, onOublierAbimee }) {
  const [adresse, setAdresse] = useState(relais)
  const [cleRelais, setCleRelais] = useState(lireCleRelais)
  const [retourRelais, setRetourRelais] = useState('')
  const [cle, setCle] = useState(cleRawg)
  const [retourCle, setRetourCle] = useState('')
  const [cleJaquettes, setCleJaquettes] = useState(cleSgdb)
  const [retourSgdb, setRetourSgdb] = useState('')
  const [codeVisible, setCodeVisible] = useState(false)
  const [saisie, setSaisie] = useState('')
  const [retourCode, setRetourCode] = useState('')
  const [enCours, setEnCours] = useState(false)

  // Résumés calculés à chaque affichage ; le groupe ouvert est choisi une fois à l'arrivée (Réglages est remonté à chaque retour dans l'écran).
  const commit = typeof __COMMIT__ === 'string' ? __COMMIT__ : ''
  const version = versionTexte(commit, typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : '')
  const resumes = resumerGroupes({
    libelleTheme: LIBELLE[choixTheme], region, machines, relais, code, synchro, cleRawg, cleSgdb, nbJeux: jeux.length, derniere: derniereSauvegarde,
    avertirSauvegarde: etatSauvegarde({ derniere: derniereSauvegarde, nbJeux: jeux.length, maintenantMs: maintenant }).avertir, abimee, version,
  })
  const [ouvert, setOuvert] = useState(() => groupeInitial(groupeAOuvrir))
  const basculer = (g) => setOuvert((o) => basculerGroupe(o, g))
  // Une ligne du bandeau ouvre son groupe (jamais de bascule : un second tap ne le referme pas) et y met le focus, qui fait aussi défiler.
  const aller = (g) => { setOuvert(g); requestAnimationFrame(() => document.getElementById(`bouton-groupe-${g}`)?.focus()) }
  const alertes = alertesReglages(resumes)

  const generer = () => {
    const r = onCode(genererCode())
    setRetourCode(r.ok ? 'Code généré. Garde-le : il ouvre ta liste ailleurs.' : r.raison)
    setCodeVisible(false)
  }
  const reprendre = (e) => {
    e.preventDefault()
    const c = normaliserCode(saisie)
    if (!c) { setRetourCode('Code invalide : 26 caractères, sans I, L, O ni U.'); return }
    const r = onCode(c)
    setRetourCode(r.ok ? 'Code enregistré.' : r.raison)
    if (r.ok) setSaisie('')
  }
  const essayer = async () => {
    setEnCours(true); setRetourCode('Envoi du message TEST…')
    try { await onEssai(); setRetourCode('Message TEST envoyé dans le salon Discord.') } catch (e) { setRetourCode(e.message) }
    setEnCours(false)
  }

  const enregistrer = (e) => {
    e.preventDefault()
    // La clé d'abord : changer l'adresse relance l'envoi de la liste, qui doit déjà partir avec la bonne clé.
    const k = ecrireCleRelais(cleRelais)
    if (!k.ok) { setRetourRelais(k.raison); return }
    const r = ecrireRelais(adresse)
    if (r.ok) { onRelais(r.adresse); setAdresse(r.adresse); setRetourRelais('Relais enregistré.') } else setRetourRelais(r.raison)
  }

  const enregistrerCle = (e) => {
    e.preventDefault()
    const r = ecrireCleRawg(cle)
    if (r.ok) { onCleRawg(cle.trim()); setRetourCle(cle.trim() ? 'Clé enregistrée.' : 'Clé effacée.') } else setRetourCle(r.raison)
  }
  const tester = async () => {
    setRetourCle('Test en cours…')
    try { await testerCleRawg(cle.trim()); setRetourCle('RAWG accepte cette clé.') } catch (e) { setRetourCle(e.message) }
  }

  const enregistrerSgdb = (e) => {
    e.preventDefault()
    const r = ecrireCleSgdb(cleJaquettes)
    if (r.ok) { onCleSgdb(cleJaquettes.trim()); setRetourSgdb(cleJaquettes.trim() ? 'Clé enregistrée.' : 'Clé effacée.') } else setRetourSgdb(r.raison)
  }
  const testerSgdb = async () => {
    setRetourSgdb('Test en cours…')
    try { await testerCleSgdb(relais, cleJaquettes.trim()); setRetourSgdb('SteamGridDB accepte cette clé.') } catch (e) { setRetourSgdb(e.message) }
  }

  const groupe = (g, contenu) => <Groupe key={g} id={g} nom={NOMS[g]} icone={ICONES[g]} resume={resumes[g]} ouvert={ouvert === g} onBasculer={() => basculer(g)}>{contenu}</Groupe>
  const unique = machines.length === 1 // une machine reste toujours active : sans machine, plus aucun jeu ne serait suivi

  const contenus = {
    apparence: (
      <>
        <div className="reglage">
          <p className="reglage__nom" id="t-theme">Thème</p>
          <Vignettes nom="Thème" valeur={choixTheme} options={CHOIX.map((c) => ({ valeur: c, libelle: LIBELLE[c], apercu: c }))} onChoisir={onTheme} />
        </div>
        <div className="reglage">
          <p className="reglage__nom" id="t-region">Région prioritaire</p>
          <Segments nom="Région prioritaire" valeur={region} options={[{ valeur: 'europe', libelle: 'Europe' }, { valeur: 'monde', libelle: 'Monde' }]} onChoisir={onRegion} />
        </div>
      </>
    ),
    machines: (
      <>
        <p className="dim" id="t-machines">Consoles suivies (au moins une).</p>
        <div className="cartes-machines">
          {CLES.map((cle) => {
            const active = machines.includes(cle)
            const derniere = active && unique
            return (
              <button key={cle} type="button" role="switch" className="carte-machine" style={styleConsole(cle)} aria-checked={active} aria-disabled={derniere} aria-label={cle} onClick={() => !derniere && onMachines(active ? machines.filter((m) => m !== cle) : [...machines, cle])}>
                <span className="carte-machine__nom">{cle}</span>
                <span className="carte-machine__coche" aria-hidden="true">{active && <Icone nom="coche" />}</span>
              </button>
            )
          })}
        </div>
        {unique && <p className="dim" role="status">La dernière reste activée.</p>}
      </>
    ),
    discord: (
      <>
        <h4 id="t-relais">Relais</h4>
        <form onSubmit={enregistrer} className="relais">
          <label className="champ">
            <span className="champ__libelle">Adresse du relais (https)</span>
            <input type="url" value={adresse} onChange={(e) => setAdresse(e.target.value)} autoComplete="off" spellCheck="false" placeholder="https://game-timer-proxy.….workers.dev" />
          </label>
          <label className="champ">
            <span className="champ__libelle">Clé du relais (CLE_RELAIS du Worker)</span>
            <input type="password" value={cleRelais} onChange={(e) => setCleRelais(e.target.value)} autoComplete="off" spellCheck="false" />
          </label>
          <button type="submit" className="bouton bouton--plein">Enregistrer</button>
        </form>
        {retourRelais && <p role="status" className="dim">{retourRelais}</p>}
        <h4 id="t-code">Liste et Discord</h4>
        <p className="dim">Copie de ta liste pour le message de 5 h 30, lisible avec ton code seul.</p>
      {code ? (
        <div className="choix">
          <button type="button" className="bouton" aria-pressed={codeVisible} onClick={() => setCodeVisible(!codeVisible)}>{codeVisible ? 'Masquer le code' : 'Afficher le code'}</button>
          <button type="button" className="bouton bouton--tonal" onClick={essayer} disabled={enCours || !relais}>Message TEST</button>
        </div>
      ) : (
        <div className="choix"><button type="button" className="bouton bouton--tonal" onClick={generer}>Générer mon code</button></div>
      )}
      {code && codeVisible && <p className="code" aria-label="Ton code de liste">{code}</p>}
      {code && <p className="dim" role="status">{!relais ? 'Renseigne l\'adresse du relais pour envoyer ta liste.' : synchro === 'webhook' ? 'Webhook Discord refusé : crée-en un et remplace DISCORD_WEBHOOK_URL.' : synchro === 'echec' ? 'Liste non envoyée : vérifie ta connexion, nouvel essai au prochain changement.' : synchro === 'ok' ? 'Liste envoyée au relais.' : 'Liste pas encore envoyée.'}</p>}
      <form onSubmit={reprendre} className="relais">
        <label className="champ">
          <span className="champ__libelle">Reprendre un code existant</span>
          <input type="text" value={saisie} onChange={(e) => setSaisie(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck="false" />
        </label>
        <button type="submit" className="bouton bouton--tonal" disabled={!saisie.trim()}>Utiliser ce code</button>
      </form>
      {retourCode && <p role="status" className="dim">{retourCode}</p>}
      </>
    ),
    donnees: (
      <>
        <h4 id="t-rawg">Clé RAWG (repli, facultative)</h4>
        <form onSubmit={enregistrerCle} className="relais">
        <label className="champ">
          <span className="champ__libelle">Clé RAWG</span>
          <input type="password" value={cle} onChange={(e) => setCle(e.target.value)} autoComplete="off" spellCheck="false" />
        </label>
        <div className="choix">
          <button type="submit" className="bouton bouton--plein">Enregistrer</button>
          <button type="button" className="bouton bouton--tonal" onClick={tester} disabled={!cle.trim()}>Tester</button>
        </div>
      </form>
      {retourCle && <p role="status" className="dim">{retourCle}</p>}
        <h4 id="t-sgdb">Clé SteamGridDB (jaquettes, facultative)</h4>
        <form onSubmit={enregistrerSgdb} className="relais">
          <label className="champ">
            <span className="champ__libelle">Clé SteamGridDB</span>
            <input type="password" value={cleJaquettes} onChange={(e) => setCleJaquettes(e.target.value)} autoComplete="off" spellCheck="false" />
          </label>
          <div className="choix">
            <button type="submit" className="bouton bouton--plein">Enregistrer</button>
            <button type="button" className="bouton bouton--tonal" onClick={testerSgdb} disabled={!cleJaquettes.trim()}>Tester</button>
          </div>
        </form>
        {retourSgdb && <p role="status" className="dim">{retourSgdb}</p>}
      </>
    ),
    sauvegarde: <Sauvegarde jeux={jeux} machines={machines} derniere={derniereSauvegarde} maintenant={maintenant} preparerExport={preparerExport} onExporte={onExporte} onAppliquer={onAppliquerSauvegarde} abimee={abimee} onOublierAbimee={onOublierAbimee} />,
    apropos: <><Signature /><MiseAJour /></>,
  }

  return (
    <section className="reglages" aria-labelledby="t-reglages">
      <h2 id="t-reglages">Réglages</h2>
      {alertes.length > 0 && (
        <div className="statut" role="status">
          <p className="statut__titre"><Icone nom="avertissement" /><b>{alertes.length === 1 ? '1 point à regarder' : `${alertes.length} points à regarder`}</b></p>
          <ul className="statut__liste">
            {alertes.map((a) => <li key={a.id}><button type="button" onClick={() => aller(a.id)}><span>{a.nom} : {a.texte}</span><Icone nom="suivant" /></button></li>)}
          </ul>
        </div>
      )}
      {GROUPES.map((g) => groupe(g, contenus[g]))}
    </section>
  )
}
