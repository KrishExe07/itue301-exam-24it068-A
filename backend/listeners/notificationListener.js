const parcelEvents = require('../events/parcelEvents');

/**
 * Simulate a 2-second asynchronous SMS notification dispatch.
 * @param {object} payload
 * @param {string} payload.trackingId
 * @param {string} payload.destinationCity
 * @param {string} payload.customerEmail
 */
const sendBookingNotification = async ({ trackingId, destinationCity, customerEmail }) => {
  const startTime = new Date().toISOString();
  console.log(
    `[NOTIFY] start | ${startTime} | trackingId=${trackingId} | destination=${destinationCity} | email=${customerEmail}`
  );

  try {
    // Simulate external SMS gateway latency (2 seconds) without blocking HTTP response
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTime = new Date().toISOString();
    console.log(
      `[NOTIFY] done  | ${doneTime} | trackingId=${trackingId} | SMS dispatched for ${customerEmail} -> ${destinationCity}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | trackingId=${trackingId} | ${err.message}`);
  }
};

/**
 * Register listeners on the parcelEvents emitter.
 */
const registerNotificationListeners = () => {
  if (parcelEvents.listenerCount('parcel-booked') === 0) {
    parcelEvents.on('parcel-booked', (payload) => {
      Promise.resolve(sendBookingNotification(payload)).catch((err) => {
        console.error(`[NOTIFY] unhandled listener error: ${err.message}`);
      });
    });
  }
};

module.exports = {
  sendBookingNotification,
  registerNotificationListeners,
};
