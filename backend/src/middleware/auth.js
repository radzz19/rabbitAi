const logger = require('../utils/logger');

/**
 * Middleware to validate X-API-Key header.
 * The API key is stored in process.env.API_KEY.
 */
const apiKeyAuth = (req, res, next) => {
  const clientKey = req.headers['x-api-key'];

  if (!process.env.API_KEY) {
    logger.warn('API_KEY environment variable not set — skipping auth in dev mode');
    return next();
  }

  if (!clientKey) {
    return res.status(401).json({
      error: 'Missing API key. Provide X-API-Key header.',
    });
  }

  if (clientKey !== process.env.API_KEY) {
    logger.warn('Invalid API key attempt', { ip: req.ip });
    return res.status(403).json({ error: 'Invalid API key.' });
  }

  next();
};

module.exports = apiKeyAuth;
