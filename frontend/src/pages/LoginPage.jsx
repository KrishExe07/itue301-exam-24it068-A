import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginCustomer, registerCustomer } from '../services/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
    }
  }, [token, role, navigate]);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await loginCustomer({ email, password })
          : await registerCustomer({ name, email, password, phone });

      login(result.token, result.customer);
      navigate(result.customer.role === 'agent' ? '/agent' : '/my-parcels', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-hero">
        <span className="eyebrow">CHARUSAT Logistics Portal</span>
        <h1>Fast, reliable courier booking and live parcel tracking.</h1>
        <p>
          Book standard or express shipments across Gujarat dispatch hubs, calculate instant
          pricing, and track every stage from booking to doorstep delivery.
        </p>

        <div className="feature-list">
          <div className="feature-chip">
            <strong>Standard Delivery</strong>
            <span>₹50 base + ₹20/kg</span>
          </div>
          <div className="feature-chip">
            <strong>Express Priority</strong>
            <span>1.5× priority dispatch</span>
          </div>
          <div className="feature-chip">
            <strong>Unique SP Tracking</strong>
            <span>Instant booking ID &amp; SMS alert</span>
          </div>
        </div>
      </div>

      <div className="card auth-card">
        <div className="tab-switch" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => handleModeSwitch('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => handleModeSwitch('register')}
          >
            Create Account
          </button>
        </div>

        <h2 className="card-title">
          {mode === 'login' ? 'Sign in to SwiftParcel' : 'Register Customer Account'}
        </h2>
        <p className="card-subtitle">
          {mode === 'login'
            ? 'Enter your email and password to manage your shipments.'
            : 'New registrations are always created with a customer account.'}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Krish Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="krish@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Customer Account'}
          </button>
        </form>
      </div>
    </section>
  );
}
