const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sales Insight Automator API',
      version: '1.0.0',
      description: `
## Sales Insight Automator

A secure API that accepts CSV/Excel sales data, generates an AI-powered summary using Google Gemini, and delivers the report to a specified email address.

### Security
- Rate limiting (100 requests / 15 min globally; 10 uploads / 15 min per IP)
- API Key authentication on the upload endpoint
- Input validation & sanitization
- File type & size restrictions (CSV/XLSX, max 5 MB)
- Helmet security headers

### Flow
1. \`POST /api/upload\` — Upload file + email → AI summary generated → Email sent
2. \`GET /api/health\` — Liveness probe
      `,
      contact: {
        name: 'Rabbitt AI Engineering',
      },
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:3001',
        description: 'Active server',
      },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API key for authenticated endpoints. Set via X-API-Key header.',
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
