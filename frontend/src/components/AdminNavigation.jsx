import React, { useEffect, useState } from 'react';
import { adminNavigation, groupForSection } from '../pages/adminNavigation.js';

function NavIcon({ name }) {
  const paths = {
    painel: <><rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/></>,
    inicio: <><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/></>,
    comunidade: <><circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m6.5 6.5 3.7 3.7m7.3-3.7-3.7 3.7m-7.3 7.3 3.7-3.7m7.3 3.7-3.7-3.7"/></>,
    pessoas: <><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2"/></>,
  };
  return <svg className="admin-nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function AdminNavigation({ role, section, onSelect }) {
  const groups = adminNavigation(role);
  const activeGroup = groupForSection(role, section);
  const [expanded, setExpanded] = useState(activeGroup);

  // Ações externas, como "Nova matéria", também abrem o grupo correspondente.
  useEffect(() => { setExpanded(activeGroup); }, [role, section, activeGroup]);

  return <nav className="admin-nav" aria-label="Seções administrativas">
    <button type="button" className={`admin-nav-root ${section === 'painel' ? 'is-active' : ''}`} aria-current={section === 'painel' ? 'page' : undefined} onClick={() => { setExpanded(null); onSelect('painel'); }}>
      <NavIcon name="painel"/><span>Visão geral</span>
    </button>
    {groups.map(group => {
      const isOpen = expanded === group.id;
      const controls = `admin-nav-group-${group.id}`;
      return <div className={`admin-nav-group ${activeGroup === group.id ? 'contains-active' : ''}`} key={group.id}>
        <button type="button" className="admin-nav-root admin-nav-toggle" aria-expanded={isOpen} aria-controls={controls} onClick={() => setExpanded(value => value === group.id ? null : group.id)}>
          <NavIcon name={group.id}/><span>{group.label}</span>
          <svg className="admin-nav-chevron" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M3.3 5h9.4a.9.9 0 0 1 .72 1.44L8.72 12.7a.9.9 0 0 1-1.44 0L2.58 6.44A.9.9 0 0 1 3.3 5Z"/></svg>
        </button>
        <div className="admin-nav-children" id={controls} hidden={!isOpen}>
          {group.items.map(item => <button key={item.id} type="button" className={`admin-nav-child ${section === item.id ? 'is-active' : ''}`} aria-current={section === item.id ? 'page' : undefined} onClick={() => onSelect(item.id)}>{item.label}</button>)}
        </div>
      </div>;
    })}
  </nav>;
}
