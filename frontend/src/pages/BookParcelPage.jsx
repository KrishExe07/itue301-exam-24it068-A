import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookParcel, fetchHubs } from '../services/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  // Controlled form inputs
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadHubs = async () => {
      setHubsLoading(true);
      setHubsError('');
      try {
        const { hubs: hubList } = await fetchHubs();
        if (!isMounted) return;
        setHubs(hubList);
        const firstOperational = hubList.find((h) => h.isOperational) || hubList[0];
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        if (!isMounted) return;
        setHubsError(err.message || 'Failed to load dispatch hubs.');
      } finally {
        if (isMounted) setHubsLoading(false);
      }
    };

    loadHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  // Calculate live estimated charge directly during render (no separate state)
  const parsedWeight = parseFloat(weightKg);
  const isWeightValid = !Number.isNaN(parsedWeight) && parsedWeight >= 0.1 && parsedWeight <= 30;
  const standardFare = isWeightValid ? 50 + 20 * parsedWeight : 0;
  const estimatedCharge = isWeightValid
    ? Math.round(serviceType === 'express' ? standardFare * 1.5 : standardFare)
    : 0;

  const selectedHub = hubs.find((h) => h._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const created = await bookParcel(
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        },
        token
      );
      setBookedParcel(created);
      setDestinationCity('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(err.message || 'Could not book parcel. Please check inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">New Shipment</span>
          <h1>Book a Parcel</h1>
          <p>Select an operational origin hub, enter parcel weight, and get instant fare calculation.</p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      {bookedParcel && (
        <div className="booking-success-banner" role="status">
          <div>
            <span className="success-label">Parcel Booked Successfully</span>
            <h3>
              Tracking ID: <span className="tracking-highlight">{bookedParcel.trackingId}</span>
            </h3>
            <p>
              Destination: <strong>{bookedParcel.destinationCity}</strong> &bull; Charge:{' '}
              <strong>₹{bookedParcel.charge}</strong> &bull; Service:{' '}
              <strong className="capitalize">{bookedParcel.serviceType}</strong>
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-primary">
            Track in My Parcels
          </Link>
        </div>
      )}

      <div className="booking-grid">
        <div className="card">
          <h2 className="card-title">Shipment Details</h2>

          {hubsError && (
            <div className="alert alert-error" role="alert">
              {hubsError}
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="originHubId">Origin Dispatch Hub</label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                <option value="" disabled>
                  {hubsLoading ? 'Loading hubs...' : 'Select an origin hub'}
                </option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '' : '[Non-Operational]'}
                  </option>
                ))}
              </select>
              {selectedHub && !selectedHub.isOperational && (
                <small className="field-warning">
                  Note: This hub is marked non-operational; bookings from it will be rejected by the
                  server.
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Mumbai, Vadodara, Pune"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg)</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <small className="field-hint">Allowed range: 0.1 kg to 30 kg</small>
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service Type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard (1.0×)</option>
                  <option value="express">Express (1.5×)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || hubsLoading || !originHubId}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <aside className="card summary-card">
          <h2 className="card-title">Live Fare Estimate</h2>
          <p className="card-subtitle">
            Calculated live from weight and service tier. Final charge is always verified on the
            server.
          </p>

          <div className="fare-breakdown">
            <div className="fare-row">
              <span>Base Charge</span>
              <span>₹50</span>
            </div>
            <div className="fare-row">
              <span>Weight Charge ({isWeightValid ? `${parsedWeight} kg × ₹20` : '—'})</span>
              <span>{isWeightValid ? `₹${(20 * parsedWeight).toFixed(0)}` : '—'}</span>
            </div>
            <div className="fare-row">
              <span>Service Multiplier</span>
              <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
            </div>
            <hr className="divider" />
            <div className="fare-total">
              <span>Estimated Total</span>
              <span className="fare-amount">{isWeightValid ? `₹${estimatedCharge}` : '—'}</span>
            </div>
          </div>

          <div className="formula-box">
            <strong>Pricing Formula</strong>
            <code>Standard = 50 + (20 × weightKg)</code>
            <code>Express = (50 + (20 × weightKg)) × 1.5</code>
          </div>
        </aside>
      </div>
    </section>
  );
}
