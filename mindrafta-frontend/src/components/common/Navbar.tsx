/*
-- The 'Signup' button has been added back to the navbar for guest users.
*/
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from './Button';
import './Navbar.css';

interface NavbarProps {
  toggleTheme: () => void;
  theme: 'light' | 'dark';
}

const Navbar: React.FC<NavbarProps> = ({ toggleTheme, theme }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="brand-text">Mindrafta</span>
        </Link>

        <div className={`navbar-menu ${isMenuOpen ? 'active' : ''}`}>
          {user ? (
            <>
              <NavLink to="/dashboard" className="navbar-link" onClick={() => setIsMenuOpen(false)}>
                Dashboard
              </NavLink>
              <NavLink to="/audio-notes" className="navbar-link" onClick={() => setIsMenuOpen(false)}>
                Audio Notes
              </NavLink>
              <NavLink to="/my-notes" className="navbar-link" onClick={() => setIsMenuOpen(false)}>
                My Notes
              </NavLink>
              <NavLink to="/ai-studio" className="navbar-link" onClick={() => setIsMenuOpen(false)}>
                AI Studio
              </NavLink>
              <div className="navbar-user">
                <span className="user-name">Hi, {user.name}</span>
                <Button onClick={handleLogout} variant="secondary" size="small">
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <div className="navbar-auth">
              <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                <Button variant="secondary" size="small">Login</Button>
              </Link>
              <Link to="/signup" onClick={() => setIsMenuOpen(false)}>
                <Button size="small">Sign Up</Button>
              </Link>
            </div>
          )}
        </div>

        <button className="navbar-toggle" onClick={toggleMenu}>
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;