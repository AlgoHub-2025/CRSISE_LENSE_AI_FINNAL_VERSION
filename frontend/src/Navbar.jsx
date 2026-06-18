import { useState } from 'react';
import './Navbar.css';

export default function Navbar({ currentPage, navigateTo }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);

  const goTo = (page) => {
    navigateTo(page);
    setMenuOpen(false);
    setActiveDropdown(null);
  };

  const toggleDropdown = (dropdown) => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown);
  };

  return (
    <nav className="navbar">
      <div className="navbar-logo" onClick={() => goTo('home')}>
        ⚡ CrisisLens <span>AI</span>
      </div>

      <button
        className="navbar-toggle"
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
        <button
          className={`nav-link ${currentPage === 'home' ? 'active' : ''}`}
          onClick={() => goTo('home')}
        >
          Home
        </button>

        {/* ML Module Dropdown */}
        <div 
          className="nav-dropdown"
          onMouseEnter={() => setActiveDropdown('ml')}
          onMouseLeave={() => setActiveDropdown(null)}
        >
          <button className={`nav-link ${(currentPage === 'ml_text' || currentPage === 'ml_image') ? 'active' : ''}`} onClick={() => toggleDropdown('ml')}>
            Intelligence Engine ▾
          </button>
          <div className={`dropdown-content ${activeDropdown === 'ml' ? 'show' : ''}`}>
            <button onClick={() => goTo('ml_text')}>NLP Incident Triage</button>
            <button onClick={() => goTo('ml_image')}>Visual Damage Assessment</button>
          </div>
        </div>

        {/* Agent Module Dropdown */}
        <div 
          className="nav-dropdown"
          onMouseEnter={() => setActiveDropdown('agent')}
          onMouseLeave={() => setActiveDropdown(null)}
        >
          <button className={`nav-link ${(currentPage === 'agent_ai' || currentPage === 'agent_live') ? 'active' : ''}`} onClick={() => toggleDropdown('agent')}>
            Operational Agents ▾
          </button>
          <div className={`dropdown-content ${activeDropdown === 'agent' ? 'show' : ''}`}>
            <button onClick={() => goTo('agent_ai')}>Strategic AI Copilot</button>
            <button onClick={() => goTo('agent_live')}>Live Audio Telemetry</button>
          </div>
        </div>

        <button 
          className={`nav-link ${currentPage === 'map' ? 'active' : ''}`} 
          onClick={() => goTo('map')}
        >
          Live Map
        </button>

        <button 
          className={`nav-link ${currentPage === 'gov_portal' ? 'active' : ''}`} 
          onClick={() => goTo('gov_portal')}
        >
          Gov Portal
        </button>

        <button className="nav-cta" onClick={() => goTo('analytics')}>
          Analytics
        </button>
      </div>
    </nav>
  );
}
