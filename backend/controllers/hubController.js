const Hub = require('../models/Hub');
const { hubCache, HUBS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/hubs
 * Uses node-cache (60s TTL) and returns X-Cache: HIT or X-Cache: MISS.
 */
const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);

    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      count: hubs.length,
      data: hubs,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/hubs/:id
 * Updates a hub and invalidates the hubs cache.
 */
const updateHub = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'city', 'pincode', 'isOperational'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one hub field to update (name, city, pincode, isOperational).',
      });
    }

    const updatedHub = await Hub.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedHub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    // Invalidate cached hub list so next GET reflects fresh MongoDB state
    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub updated successfully',
      data: updatedHub,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getHubs,
  updateHub,
};
