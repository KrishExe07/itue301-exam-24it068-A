import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? '/my-parcels' : '/'} className="brand">
          <span className="brand-badge">SP</span>
          <div>
            <span className="brand-title">SwiftParcel</span>
            <span className="brand-subtitle">Courier &amp; Dispatch</span>
          </div>
        </Link>

        {token ? (
          <nav className="nav-links" aria-label="Primary Navigation">
            <Link to="/book" className={isActive('/book')}>
              Book Parcel
            </Link>
            <Link to="/my-parcels" className={isActive('/my-parcels')}>
              My Parcels
            </Link>
            {role === 'agent' && (
              <Link to="/agent" className={isActive('/agent')}>
                Agent Panel
              </Link>
            )}
          </nav>
        ) : (
          <nav className="nav-links" aria-label="Primary Navigation">
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          </nav>
        )}

        {token && customer && (
          <div className="nav-user">
            <div className="user-pill">
              <span className="user-name">{customer.name}</span>
              <span className={`role-tag role-${role}`}>{role}</span>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
