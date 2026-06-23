import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAdmin, isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();
  const profileRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setProfileOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="13" stroke="#e94560" strokeWidth="2"/>
            <path d="M7 18 L14 8 L21 18" stroke="#e94560" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="14" cy="18" r="2.5" fill="#e94560"/>
          </svg>
          <span className="logo-text">Bike<span>Auc</span></span>
        </Link>

        {/* Desktop nav */}
        <div className="navbar-links">
          <NavLink to="/auctions" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            All Auctions
          </NavLink>
          <NavLink to="/auctions?status=live" className="nav-link">
            🔴 Live
          </NavLink>
          <NavLink to="/auctions?status=upcoming" className="nav-link">
            Upcoming
          </NavLink>
          <NavLink to="/auctions?status=ended" className="nav-link">
            Past
          </NavLink>
        </div>

        {/* Right side */}
        <div className="navbar-actions">
          {isAuthenticated ? (
            <div className="profile-menu" ref={profileRef}>
              <button className="profile-trigger" onClick={() => setProfileOpen(!profileOpen)}>
                <div className="avatar">{user?.name?.charAt(0).toUpperCase()}</div>
                <span className="profile-name">{user?.name?.split(' ')[0]}</span>
                {isAdmin && <span className="admin-chip">Admin</span>}
                <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                  <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
                </svg>
              </button>

              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-header">
                    <div className="avatar-lg">{user?.name?.charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="dropdown-name">{user?.name}</div>
                      <div className="dropdown-email">{user?.email}</div>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <Link to="/profile" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                    <span>👤</span> My Profile
                  </Link>
                  <Link to="/profile?tab=watchlist" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                    <span>❤️</span> Watchlist
                  </Link>
                  {isAdmin && (
                    <>
                      <div className="dropdown-divider" />
                      <Link to="/admin" className="dropdown-item admin-link" onClick={() => setProfileOpen(false)}>
                        <span>⚙️</span> Admin Panel
                      </Link>
                    </>
                  )}
                  <div className="dropdown-divider" />
                  <button className="dropdown-item logout-item" onClick={handleLogout}>
                    <span>🚪</span> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Join Now</Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="mobile-menu">
          <NavLink to="/auctions" className="mobile-link" onClick={() => setMenuOpen(false)}>All Auctions</NavLink>
          <NavLink to="/auctions?status=live" className="mobile-link" onClick={() => setMenuOpen(false)}>🔴 Live Now</NavLink>
          <NavLink to="/auctions?status=upcoming" className="mobile-link" onClick={() => setMenuOpen(false)}>Upcoming</NavLink>
          <NavLink to="/auctions?status=ended" className="mobile-link" onClick={() => setMenuOpen(false)}>Past Auctions</NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/profile" className="mobile-link" onClick={() => setMenuOpen(false)}>My Profile</NavLink>
              {isAdmin && <NavLink to="/admin" className="mobile-link" onClick={() => setMenuOpen(false)}>Admin Panel</NavLink>}
              <button className="mobile-link logout-link" onClick={() => { handleLogout(); setMenuOpen(false); }}>Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-link" onClick={() => setMenuOpen(false)}>Sign In</Link>
              <Link to="/register" className="mobile-link" onClick={() => setMenuOpen(false)}>Join Now</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
