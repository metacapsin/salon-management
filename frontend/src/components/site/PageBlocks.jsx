import Reveal from '../../pages/landing/Reveal'

// For Salon aur For Customer pages ka saajha FAQ. Sawaal har page apne deta hai.
function Head({ id, eyebrow, title, text }) {
  return (
    <Reveal>
      <div className="lp-section-head lp-section-head--center">
        <p className="lp-eyebrow lp-eyebrow--dark">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
        {text && <p>{text}</p>}
      </div>
    </Reveal>
  )
}

export function Faq({ items }) {
  return (
    <section id="faq" className="lp-section lp-section--beige" aria-labelledby="au-faq-title">
      <div className="lp-container au-faq">
        <Head id="au-faq-title" eyebrow="FAQ" title="Frequently asked questions" />
        {items.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
