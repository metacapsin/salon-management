import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { roleCan } from '../auth/permissions'
import useIsFreelancer from '../auth/useIsFreelancer'
import Icon from '../components/Icon'
import { ADMIN_NAV, MAIN_NAV } from './navItems'

// Left side ka menu. Props: isOpen (mobile par khula hai?), onNavigate (link dabane par menu band karne ke liye).
export default function Sidebar({ isOpen, onNavigate, onToggle, collapsed }) {
  const { role } = useAuth()
  const freelancer = useIsFreelancer()

  // Sirf wahi links jo is role ko allowed hain
  const visible = (items) => items.filter((item) => (!item.capability || roleCan(role, item.capability)) && (item.freelancer === undefined || item.freelancer === freelancer))

  function renderLink(item) {
    return (
      <li key={item.to}>
        {/* NavLink apne aap "active" class laga deta hai jis page par hum hain */}
        <NavLink to={item.to} className="gl-nav__link" onClick={onNavigate} title={item.label}>
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      </li>
    )
  }

  return (
    <aside id="gl-sidebar" className={isOpen ? 'gl-sidebar gl-sidebar--open' : 'gl-sidebar'} aria-label="Sidebar">
      <div className="gl-brand">
        <img className="gl-brand__mark gl-brand__mark--logo" src="/brand/glamora-symbol.svg" alt="" aria-hidden="true" />
        <span className="gl-brand__name">GLAMAURA</span>
        <span className="gl-brand__sub">{freelancer ? 'FREELANCE MAKEUP ARTIST' : 'SALON & BEAUTY PARLOUR'}</span>
        {/* Desktop par sidebar hide/show ka button (mobile par header wala hamburger chalta hai) */}
        <button type="button" className="gl-sidebar__toggle" onClick={onToggle} aria-label={collapsed ? 'Show menu' : 'Hide menu'} aria-expanded={!collapsed} title={collapsed ? 'Show menu' : 'Hide menu'}>
          <Icon name="menu" size={20} />
        </button>
      </div>

      <nav className="gl-nav" aria-label="Main">
        <ul>{visible(MAIN_NAV).map(renderLink)}</ul>
        {/* Team & roles aur Audit history: sirf unko dikhte hain jinke paas permission hai */}
        {visible(ADMIN_NAV).length > 0 ? (
          <>
            <p className="gl-nav__heading">Admin</p>
            <ul>{visible(ADMIN_NAV).map(renderLink)}</ul>
          </>
        ) : null}
      </nav>
    </aside>
  )
}
