const mongoose = require('mongoose');

const PARCEL_STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub reference is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [30, 'Weight cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      required: [true, 'Service type is required'],
      enum: {
        values: ['standard', 'express'],
        message: 'Service type must be either standard or express',
      },
    },
    charge: {
      type: Number,
      required: [true, 'Charge is required'],
      min: [0, 'Charge cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: PARCEL_STATUSES,
        message: `Status must be one of: ${PARCEL_STATUSES.join(', ')}`,
      },
      default: 'booked',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to speed up fetching a customer's parcels sorted newest first
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
module.exports.PARCEL_STATUSES = PARCEL_STATUSES;
