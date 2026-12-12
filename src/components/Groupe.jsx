import Icone from './Icone.jsx'

// Un groupe de Réglages : l'en-tête est un vrai bouton (état + résumé + chevron), le contenu se replie. Le point d'état est décoratif :
// l'état est dit en texte (« Alerte : ») pour un lecteur d'écran, et le résumé nomme lui-même le problème.
export default function Groupe({ id, nom, resume, ouvert, onBasculer, children }) {
  return (
    <section className="groupe" data-etat={resume.etat}>
      <h3 className="groupe__titre">
        <button type="button" className="groupe__bouton" aria-expanded={ouvert} aria-controls={`groupe-${id}`} onClick={onBasculer}>
          <span className="groupe__point" aria-hidden="true" />
          <span className="groupe__texte">
            <span className="groupe__nom">{nom}</span>
            <span className="groupe__resume">{resume.etat === 'alerte' && <span className="cache">Alerte : </span>}{resume.texte}</span>
          </span>
          <span className="groupe__chevron" aria-hidden="true"><Icone nom="chevron" /></span>
        </button>
      </h3>
      <div id={`groupe-${id}`} className="groupe__corps" hidden={!ouvert}>{children}</div>
    </section>
  )
}
