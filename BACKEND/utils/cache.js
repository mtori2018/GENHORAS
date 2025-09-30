const NodeCache = require('node-cache');

// Inicializar caché con un TTL de 1 hora (3600 segundos)
const myCache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

module.exports = myCache;