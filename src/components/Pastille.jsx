import { couleurDe } from '../lib/plateformes.js'

// Pastille de console : aplat de la couleur de la console, texte blanc seulement (contrastes mesurés dans tasks/spec.md).
export default function Pastille({ cle }) {
  return <span className="pastille" style={{ '--console': couleurDe(cle) }}>{cle}</span>
}
