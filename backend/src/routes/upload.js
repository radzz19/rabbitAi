const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const xss = require('xss');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const apiKeyAuth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { parseFile } = require('../services/parser');
const { generateSalesSummary } = require('../services/gemini');
const { sendSummaryEmail } = require('../services/email');
const logger = require('../utils/logger');

// Tighter rate limit for the upload endpoint
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many upload requests. Please wait 15 minutes.' },
});

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Upload a sales data file and receive an AI-generated email summary
 *     description: |
 *       Accepts a CSV or XLSX file along with a recipient email address.
 *       The backend will:
 *       1. Parse and validate the file
 *       2. Generate an executive summary via Google Gemini
 *       3. Send the formatted report to the provided email
 *
 *       **Rate limit:** 10 requests per 15 minutes per IP.
 *     tags:
 *       - Reports
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *               - email
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Sales data file (CSV or XLSX, max 5 MB)
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Recipient email for the generated report
 *     responses:
 *       200:
 *         description: Summary successfully generated and email sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 requestId:
 *                   type: string
 *                   example: "a1b2c3d4-..."
 *                 message:
 *                   type: string
 *                   example: "Summary generated and sent to user@example.com"
 *                 rowsProcessed:
 *                   type: integer
 *                   example: 6
 *       400:
 *         description: Validation error (bad file, missing email, etc.)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *       401:
 *         description: Missing API key
 *       403:
 *         description: Invalid API key
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
router.post(
  '/upload',
  uploadLimiter,
  apiKeyAuth,
  upload.single('file'),
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('A valid email address is required.'),
  ],
  async (req, res) => {
    const requestId = uuidv4();
    logger.info('Upload request received', { requestId, ip: req.ip });

    // ── Validate email ─────────────────────────────────────────────────────
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: errors.array()[0].msg,
        requestId,
      });
    }

    // ── Validate file ──────────────────────────────────────────────────────
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.', requestId });
    }

    const email = xss(req.body.email.trim());
    const filename = xss(req.file.originalname);

    try {
      // 1. Parse
      const { rows } = parseFile(req.file.buffer, filename);

      // 2. Generate summary
      const summary = await generateSalesSummary(rows, filename);

      // 3. Send email
      await sendSummaryEmail(email, summary, filename);

      logger.info('Request completed successfully', {
        requestId,
        rowsProcessed: rows.length,
        recipient: email,
      });

      return res.status(200).json({
        success: true,
        requestId,
        message: `Summary generated and sent to ${email}`,
        rowsProcessed: rows.length,
      });
    } catch (err) {
      logger.error('Upload processing failed', {
        requestId,
        error: err.message,
      });

      const status = err.statusCode || 500;
      return res.status(status).json({
        error:
          process.env.NODE_ENV === 'production'
            ? 'Processing failed. Please try again.'
            : err.message,
        requestId,
      });
    }
  }
);

module.exports = router;
