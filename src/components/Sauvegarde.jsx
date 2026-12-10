import { useEffect, useRef, useState } from 'react'
import Icone from './Icone.jsx'
import { lireSauvegarde, fusionner, etatSauvegarde, LIMITE_OCTETS } from '../lib/sauvegarde.js'

const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`
const ILLISIBLE = 'Fichier illisible : choisis un fichier .json exporté par Game Timer.'

// Carte « Sauvegarde » de Réglages : exporter la liste et les réglages en fichier, restaurer par fusion avec un aperçu avant d'écrire.
export default function Sauvegarde({ jeux, machines, derniere, maintenant, preparerExport, onExporte, onAppliquer }) {
  const champ = useRef(null)
  const apercuRef = useRef(null)
  const urlExport = useRef('')
  const [retour, setRetour] = useState('')
  const [apercu, setApercu] = useState(null) // { lecture, fusion, avecReglages } entre le choix du fichier et « Appliquer »
  const etat = etatSauvegarde({ derniere, nbJeux: jeux.length, maintenantMs: maintenant })

  // L'adresse temporaire du dernier fichier n'est libérée qu'au prochain export ou à la fermeture : la révoquer tout de suite
  // peut couper le téléchargement sur certains navigateurs mobiles.
  useEffect(() => () => { if (urlExport.current) URL.revokeObjectURL(urlExport.current) }, [])
  // Le focus suit l'aperçu quand il apparaît : sans ça, un lecteur d'écran ou le clavier resteraient sur le bouton « Restaurer ».
  useEffect(() => { if (apercu) apercuRef.current?.focus() }, [apercu])

  const exporter = () => {
    const { texte, nom, jour } = preparerExport()
    if (urlExport.current) URL.revokeObjectURL(urlExport.current)
    urlExport.current = URL.createObjectURL(new Blob([texte], { type: 'application/json' }))
    const lien = document.createElement('a')
    lien.href = urlExport.current
    lien.download = nom
    document.body.appendChild(lien)
    lien.click()
    lien.remove()
    const r = onExporte(jour)
    // Le navigateur ne dit pas si le téléchargement a abouti : on annonce qu'il est lancé, pas qu'il est réussi.
    setRetour(r.ok ? `Téléchargement lancé : retrouve « ${nom} » dans tes Téléchargements.` : `Fichier exporté, mais la date n'est pas mémorisée : ${r.raison}`)
  }

  const choisir = async (e) => {
    const fichier = e.target.files?.[0]
    e.target.value = '' // permet de rechoisir le même fichier après une correction
    if (!fichier) return
    setApercu(null)
    if (fichier.size > LIMITE_OCTETS) { setRetour('Fichier trop gros : choisis une sauvegarde Game Timer.'); return }
    let texte
    try { texte = await fichier.text() } catch { setRetour(ILLISIBLE); return }
    const lecture = lireSauvegarde(texte)
    if (!lecture.ok) { setRetour(lecture.raison); return }
    setRetour('')
    setApercu({ lecture, fusion: fusionner(jeux, lecture.jeux, machines), avecReglages: jeux.length === 0 && !!lecture.reglages })
  }

  const appliquer = () => {
    const r = onAppliquer(apercu.lecture, apercu.avecReglages)
    setApercu(null)
    if (!r.ok) { setRetour(r.raison); return }
    const reprise = r.reglages ? ', réglages repris' : ''
    setRetour(r.ajoutes > 0 ? `${pluriel(r.ajoutes, 'jeu ajouté', 'jeux ajoutés')}${reprise}.` : r.reglages ? 'Réglages repris : tous les jeux du fichier étaient déjà dans ta liste.' : 'Rien à ajouter : tous les jeux du fichier sont déjà dans ta liste.')
  }

  const { fusion, lecture } = apercu ?? {}
  const rienAFaire = apercu && fusion.ajoutes === 0 && !apercu.avecReglages

  return (
    <section className="carte">
      <h3 id="t-sauvegarde">Sauvegarde</h3>
      <p className={etat.avertir ? 'alerte' : 'dim'} role="status">{etat.texte}</p>
      <div className="choix">
        <button type="button" className="bouton bouton--avec-icone" onClick={exporter} disabled={jeux.length === 0}><Icone nom="telecharger" taille={20} />Exporter</button>
        <button type="button" className="bouton bouton--avec-icone" onClick={() => champ.current?.click()}><Icone nom="televerser" taille={20} />Restaurer…</button>
        <input ref={champ} type="file" accept="application/json,.json" hidden onChange={choisir} />
      </div>
      <p className="dim">Le fichier contient ta liste, tes fiches et tes réglages, jamais ta clé RAWG ni ton code. Restaurer ajoute les jeux qui manquent et ne remplace rien.</p>
      {apercu && (
        <div className="apercu" role="group" aria-label="Aperçu de la restauration" ref={apercuRef} tabIndex={-1}>
          <p><strong>{pluriel(fusion.ajoutes, 'jeu à ajouter', 'jeux à ajouter')}</strong> · {pluriel(fusion.presents, 'déjà présent (gardé tel quel)', 'déjà présents (gardés tels quels)')}{lecture.ignores > 0 && ` · ${pluriel(lecture.ignores, 'ignoré (illisible)', 'ignorés (illisibles)')}`}</p>
          {lecture.reglages && <button type="button" className="bouton" aria-pressed={apercu.avecReglages} onClick={() => setApercu({ ...apercu, avecReglages: !apercu.avecReglages })}>Reprendre aussi mes réglages</button>}
          {jeux.length > 0 && <button type="button" className="bouton bouton--avec-icone" onClick={exporter}><Icone nom="telecharger" taille={20} />Sauvegarder l'état actuel d'abord</button>}
          <div className="choix">
            <button type="button" className="bouton" onClick={appliquer} disabled={rienAFaire}>Appliquer</button>
            <button type="button" className="bouton" onClick={() => setApercu(null)}>Annuler</button>
          </div>
          {rienAFaire && <p className="dim">Tous les jeux du fichier sont déjà dans ta liste : rien à appliquer.</p>}
        </div>
      )}
      {retour && <p role="status" className="dim">{retour}</p>}
    </section>
  )
}
