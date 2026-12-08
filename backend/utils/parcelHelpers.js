const crypto = require('crypto');

/**
 * Calculate parcel shipping charge in INR, rounded to nearest rupee.
 * Standard = 50 + (20 * weightKg)
 * Express  = (50 + (20 * weightKg)) * 1.5
 */
const calculateParcelCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * Number(weightKg);
  const total = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(total);
};

/**
 * Generate a unique tracking ID with the 'SP' prefix.
 */
const generateTrackingId = () => {
  const timestampPart = Date.now().toString(36).toUpperCase().slice(-5);
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SP${timestampPart}${randomPart}`;
};

module.exports = {
  calculateParcelCharge,
  generateTrackingId,
};
