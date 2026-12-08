const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const { calculateParcelCharge, generateTrackingId } = require('../utils/parcelHelpers');

const NEXT_PARCEL_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

/**
 * POST /api/v1/parcels
 * Books a parcel, computes charge server-side, generates SP trackingId,
 * emits 'parcel-booked' asynchronously, and returns 201 immediately.
 */
const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Origin hub not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: `Origin hub '${hub.name}' is currently non-operational.`,
      });
    }

    const customer = await Customer.findById(req.user.id).select('email');
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated customer account not found.',
      });
    }

    // Always calculate charge on backend; ignore any client-submitted charge
    const parsedWeight = Number(weightKg);
    const charge = calculateParcelCharge(parsedWeight, serviceType);

    let trackingId = generateTrackingId();
    // Ensure uniqueness in the rare case of a collision
    while (await Parcel.exists({ trackingId })) {
      trackingId = generateTrackingId();
    }

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: parsedWeight,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city');

    // Fire-and-forget asynchronous notification event
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer.email,
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully',
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/parcels/my
 * Returns authenticated customer's parcels sorted newest first,
 * with originHubId populated (name and city).
 */
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name city')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Cancels a parcel only if its status is 'booked'.
 */
const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id && req.user.role === 'customer') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this parcel.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel with status '${parcel.status}'. Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully',
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent/Admin endpoint enforcing sequential status progression:
 * booked -> in-transit -> out-for-delivery -> delivered
 */
const updateParcelStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const expectedNext = NEXT_PARCEL_STATUS[parcel.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Parcel with status '${parcel.status}' cannot transition further.`,
      });
    }

    if (status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${status}'. Expected next status: '${expectedNext}'.`,
      });
    }

    parcel.status = expectedNext;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to '${expectedNext}'`,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
