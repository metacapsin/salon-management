import { Link } from 'react-router-dom'
import SiteShell from '../../components/site/SiteShell'
import { LEGAL_PAGES, LEGAL_UPDATED } from '../../data/legalContent'
import '../../styles/legal.css'

// Paanchon kanooni pages ka ek hi dhancha; text data/legalContent.js me he.
export default function LegalPage({ page }) {
  return (
    <SiteShell variant="home" solid>
      <article className="lp-container legal">
        <nav className="legal__tabs" aria-label="Legal pages">
          {LEGAL_PAGES.map((item) => (
            <Link key={item.path} to={item.path} aria-current={item.path === page.path ? 'page' : undefined}>
              {item.title}
            </Link>
          ))}
        </nav>

        <h1>{page.title}</h1>
        <p>{page.summary}</p>
        <p className="legal__date">Last updated: {LEGAL_UPDATED}</p>
        {page.path === '/complaints' && (
          <Link className="lp-btn lp-btn--dark" to="/#contact">
            Submit a complaint
          </Link>
        )}

        {page.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {section.bullets && (
              <ul>
                {section.bullets.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </SiteShell>
  )
}
