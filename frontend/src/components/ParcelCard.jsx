const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
  createdAt,
  parcelId,
  isCancelling = false,
}) {
  const statusLabel = STATUS_LABELS[status] || status;
  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null;

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div className="parcel-id-group">
          <span className="tracking-label">Tracking ID</span>
          <span className="tracking-code">{trackingId}</span>
        </div>

        <div className="badge-group">
          {serviceType === 'express' && <span className="badge badge-express">EXPRESS</span>}
          <span className={`badge badge-status status-${status}`}>{statusLabel}</span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>

        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value price">₹{charge}</span>
        </div>

        {originHub && (
          <div className="detail-item detail-wide">
            <span className="detail-label">Origin Hub</span>
            <span className="detail-value">
              {originHub.name} ({originHub.city})
            </span>
          </div>
        )}
      </div>

      <div className="parcel-card-footer">
        <div className="parcel-meta">
          {formattedDate && <span className="meta-date">Booked: {formattedDate}</span>}
          {parcelId && <span className="meta-id">Ref: {parcelId}</span>}
        </div>

        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={isCancelling}
            onClick={() => onCancel(trackingId)}
          >
            {isCancelling ? 'Cancelling...' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
