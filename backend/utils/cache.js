const NodeCache = require('node-cache');

// Cache hubs for 60 seconds as required
const hubCache = new NodeCache({ stdTTL: 60, checkperiod: 15 });

const HUBS_CACHE_KEY = 'hubs:all';

module.exports = {
  hubCache,
  HUBS_CACHE_KEY,
};
