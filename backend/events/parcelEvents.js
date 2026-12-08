const EventEmitter = require('events');

/**
 * Custom EventEmitter for parcel lifecycle events.
 */
class ParcelEventEmitter extends EventEmitter {}

const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
module.exports.ParcelEventEmitter = ParcelEventEmitter;
