import { Link } from 'react-router-dom'
import Icon from '../Icon'
import Reveal from '../../pages/landing/Reveal'

// For Salon aur For Customer pages ke saanche. Text aur photo har page apne deta hai.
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

// Photo aur likhai aamne-saamne; har doosri line me jagah badal jaati hai.
export function SplitRows({ rows }) {
  return rows.map((row, index) => (
    <section key={row.id} id={row.id} className={index % 2 ? 'lp-section lp-section--beige au-tight' : 'lp-section au-tight'} aria-labelledby={`${row.id}-title`}>
      <div className={index % 2 ? 'lp-container au-split au-split--flip' : 'lp-container au-split'}>
        <Reveal>
          <img className="au-split__photo" src={row.image} alt={row.alt} loading="lazy" width="900" height="650" />
        </Reveal>
        <Reveal delay={100}>
          <p className="lp-eyebrow lp-eyebrow--dark">{row.eyebrow}</p>
          <h2 id={`${row.id}-title`}>{row.title}</h2>
          <p>{row.text}</p>
          <ul className="au-ticks">
            {row.points.map((point) => (
              <li key={point}>
                <Icon name="check" size={16} /> {point}
              </li>
            ))}
          </ul>
          {row.link && (
            <Link to={row.link.to} className="lp-btn lp-btn--dark">
              {row.link.label}
            </Link>
          )}
        </Reveal>
      </div>
    </section>
  ))
}

export function Steps({ id, eyebrow, title, steps }) {
  return (
    <section id={id} className="lp-section" aria-labelledby={`${id}-title`}>
      <div className="lp-container">
        <Head id={`${id}-title`} eyebrow={eyebrow} title={title} />
        <ol className="au-steps">
          {steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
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
