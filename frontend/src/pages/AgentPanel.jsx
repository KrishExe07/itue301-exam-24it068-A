import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchHubs, updateHub, updateParcelStatus } from '../services/api';

const STATUS_OPTIONS = [
  { value: 'in_transit', label: 'In Transit (from Booked)' },
  { value: 'out_for_delivery', label: 'Out for Delivery (from In Transit)' },
  { value: 'delivered', label: 'Delivered (from Out for Delivery)' },
];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Parcel status transition state
  const [parcelId, setParcelId] = useState('');
  const [targetStatus, setTargetStatus] = useState('in_transit');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [updatedParcel, setUpdatedParcel] = useState(null);

  // Hub management & cache observation state
  const [hubs, setHubs] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubActionId, setHubActionId] = useState(null);
  const [hubError, setHubError] = useState('');

  const loadHubs = async () => {
    setHubsLoading(true);
    setHubError('');
    try {
      const { hubs: hubList, cacheStatus } = await fetchHubs();
      setHubs(hubList);
      setCacheHeader(cacheStatus);
    } catch (err) {
      setHubError(err.message || 'Failed to load hubs.');
    } finally {
      setHubsLoading(false);
    }
  };

  useEffect(() => {
    loadHubs();
  }, []);

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setStatusError('');
    setUpdatedParcel(null);
    setStatusLoading(true);

    try {
      const updated = await updateParcelStatus(parcelId.trim(), targetStatus, token);
      setUpdatedParcel(updated);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setStatusError(err.message || 'Failed to update parcel status.');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleToggleHub = async (hub) => {
    setHubActionId(hub._id);
    setHubError('');
    try {
      const updated = await updateHub(
        hub._id,
        { isOperational: !hub.isOperational },
        token
      );
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setCacheHeader('INVALIDATED (PATCH)');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setHubError(err.message || 'Failed to update hub.');
    } finally {
      setHubActionId(null);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Operations &amp; Dispatch</span>
          <h1>Agent Dispatch Panel</h1>
          <p>
            Advance parcel statuses sequentially and manage regional hub operational availability.
          </p>
        </div>
        <span className="badge badge-express">Lazy-Loaded Route</span>
      </div>

      <div className="agent-grid">
        <div className="card">
          <h2 className="card-title">Update Parcel Delivery Status</h2>
          <p className="card-subtitle">
            Enforces strict progression: Booked &rarr; In Transit &rarr; Out for Delivery &rarr;
            Delivered.
          </p>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}

          {updatedParcel && (
            <div className="alert alert-success" role="status">
              Parcel <strong>{updatedParcel.trackingId}</strong> updated to{' '}
              <strong className="uppercase">{updatedParcel.status.replaceAll('_', ' ')}</strong>.
            </div>
          )}

          <form onSubmit={handleStatusSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="parcelId">Parcel Object ID</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="Paste MongoDB Parcel _id"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="targetStatus">Next Sequential Status</label>
              <select
                id="targetStatus"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={statusLoading}>
              {statusLoading ? 'Updating...' : 'Advance Parcel Status'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="hub-header-row">
            <div>
              <h2 className="card-title">Hub Operations &amp; Cache Status</h2>
              <p className="card-subtitle">
                Toggling a hub invalidates the 60-second node-cache entry on the server.
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadHubs}>
              Refresh Hubs
            </button>
          </div>

          {cacheHeader && (
            <div className="cache-indicator">
              Last <code>GET /api/v1/hubs</code> header: <strong>X-Cache: {cacheHeader}</strong>
            </div>
          )}

          {hubError && (
            <div className="alert alert-error" role="alert">
              {hubError}
            </div>
          )}

          {hubsLoading ? (
            <div className="loading-state compact">
              <div className="spinner" />
              <p>Loading hubs...</p>
            </div>
          ) : (
            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-row">
                  <div>
                    <div className="hub-name">{hub.name}</div>
                    <div className="hub-meta">
                      {hub.city} &bull; PIN {hub.pincode}
                    </div>
                  </div>
                  <div className="hub-actions">
                    <span
                      className={`badge ${
                        hub.isOperational ? 'badge-operational' : 'badge-offline'
                      }`}
                    >
                      {hub.isOperational ? 'Operational' : 'Non-Operational'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={hubActionId === hub._id}
                      onClick={() => handleToggleHub(hub)}
                    >
                      {hubActionId === hub._id
                        ? 'Saving...'
                        : hub.isOperational
                        ? 'Set Offline'
                        : 'Set Operational'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
