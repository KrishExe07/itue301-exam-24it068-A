import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import { cancelParcel, fetchMyParcels } from '../services/api';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'booked', label: 'Booked' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancellingTrackingId, setCancellingTrackingId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadParcels = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await fetchMyParcels(token);
        if (!isMounted) return;
        setParcels(data);
      } catch (err) {
        if (!isMounted) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Failed to load parcels. Please try again.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadParcels();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setCancellingTrackingId(trackingId);
    setActionMessage('');
    setError('');

    try {
      const updated = await cancelParcel(target._id, token);
      // Update local state in place without refetching GET /api/v1/parcels/my
      setParcels((prev) =>
        prev.map((parcel) => (parcel._id === updated._id ? updated : parcel))
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || `Failed to cancel parcel ${trackingId}.`);
    } finally {
      setCancellingTrackingId(null);
    }
  };

  const filteredParcels =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Shipment History</span>
          <h1>My Parcels</h1>
          <p>Track active bookings, filter by delivery status, or cancel booked parcels.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {STATUS_FILTERS.map((filter) => {
          const count =
            filter.value === 'all'
              ? parcels.length
              : parcels.filter((p) => p.status === filter.value).length;
          return (
            <button
              key={filter.value}
              type="button"
              className={
                statusFilter === filter.value ? 'filter-pill active' : 'filter-pill'
              }
              onClick={() => setStatusFilter(filter.value)}
            >
              {filter.label}
              <span className="filter-count">{count}</span>
            </button>
          );
        })}
      </div>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          <div className="spinner" />
          <p>Loading your parcels...</p>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="empty-state card">
          <h3>No parcels found</h3>
          <p>
            {statusFilter === 'all'
              ? "You haven't booked any parcels yet."
              : `No parcels match the '${statusFilter.replaceAll('_', ' ')}' filter.`}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book Your First Parcel
          </Link>
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              parcelId={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHub={parcel.originHubId}
              createdAt={parcel.createdAt}
              isCancelling={cancellingTrackingId === parcel.trackingId}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
