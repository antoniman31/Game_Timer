import { useState } from 'react'
import Icone from './Icone.jsx'
import { comparerVersions } from '../lib/miseajour.js'

// Réglages › À propos : une PWA installée reste en mémoire, donc une nouvelle version n'arrive qu'après fermeture complète.
// Ce bouton compare les fichiers hachés de la page qui tourne à ceux de la page déployée, et recharge sur demande d'Antoni.
// La requête porte un paramètre unique : le service worker la laisse passer au réseau (voir `public/sw.js`) et GitHub Pages
// ignore la requête, il renvoie `index.html`.
const MESSAGES = {
  'a-jour': 'Tu as la dernière version.',
  nouvelle: 'Une nouvelle version est disponible.',
  illisible: 'Réponse inattendue du site (portail Wi-Fi ou page d\u2019erreur ?). Réessaie sur un autre réseau.',
  erreur: 'Impossible de vérifier : vérifie ta connexion, puis réessaie.',
}

function fichiersActuels() {
  const noms = []
  for (const el of document.querySelectorAll('script[src], link[rel="stylesheet"][href]')) {
    const m = (el.getAttribute('src') || el.getAttribute('href')).match(/\/assets\/([^"'?#/]+)(?:[?#].*)?$/)
    if (m) noms.push(m[1])
  }
  return noms
}

export default function MiseAJour() {
  const [etat, setEtat] = useState('repos')

  const verifier = async () => {
    setEtat('verif')
    try {
      const rep = await fetch(`${import.meta.env.BASE_URL}?verif=${Date.now()}`, { cache: 'no-store' })
      if (!rep.ok) throw new Error(String(rep.status))
      setEtat(comparerVersions(fichiersActuels(), await rep.text()))
    } catch { setEtat('erreur') }
  }

  const recharger = async () => {
    try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update() } catch { /* sans service worker, le rechargement suffit */ }
    window.location.reload()
  }

  return (
    <div className="miseajour">
      <div className="choix">
        <button type="button" className="bouton bouton--tonal bouton--avec-icone" onClick={verifier} disabled={etat === 'verif'}>
          <Icone nom="actualiser" /> {etat === 'verif' ? 'Vérification…' : 'Vérifier les mises à jour'}
        </button>
        {etat === 'nouvelle' && <button type="button" className="bouton bouton--plein" onClick={recharger}>Recharger</button>}
      </div>
      {MESSAGES[etat] && <p role="status" className={etat === 'erreur' || etat === 'illisible' ? 'erreur' : 'dim'}>{MESSAGES[etat]}</p>}
    </div>
  )
}
