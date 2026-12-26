import { styleConsole } from '../lib/plateformes.js'

// Pastille de console : aplat de la couleur de la console, texte blanc (noir sur le jaune du PC) (contrastes mesurés dans tasks/spec.md).
export default function Pastille({ cle }) {
  return <span className="pastille" style={styleConsole(cle)}>{cle}</span>
}
