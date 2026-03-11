const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

let genAI;

const getClient = () => {
  if (!genAI) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY environment variable is not set.');
    }
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
};

/**
 * Generate an executive sales summary from parsed CSV/XLSX data.
 * @param {Array<Object>} rows - Array of row objects from the spreadsheet
 * @param {string} filename - Original filename for context
 * @returns {Promise<string>} Markdown-formatted summary
 */
const generateSalesSummary = async (rows, filename) => {
  const client = getClient();
  const model = client.getGenerativeModel({ model: 'gemini-2.5-flash' });

  // Limit rows to avoid exceeding context window
  const sampleRows = rows.slice(0, 200);
  const dataJson = JSON.stringify(sampleRows, null, 2);

  const prompt = `
You are a senior business analyst preparing a concise executive briefing for C-suite leadership.

Analyze the following sales data from the file "${filename}" and produce a professional, data-driven narrative summary.

**Your report MUST include:**
1. **Executive Summary** — 2-3 sentence high-level overview
2. **Key Performance Metrics** — Total revenue, units sold, top-performing region, best product category
3. **Trends & Highlights** — Notable patterns, growth areas, anomalies
4. **Risk Flags** — Cancelled orders, underperforming segments, concerns
5. **Strategic Recommendations** — 2-3 concise, actionable next steps

**Tone:** Professional, confident, data-backed. Avoid fluff. Use specific numbers from the data.
**Format:** Use Markdown with clear headers and bullet points where appropriate.

--- RAW SALES DATA (${rows.length} rows${rows.length > 200 ? ', showing first 200' : ''}) ---
${dataJson}
--- END DATA ---

Generate the executive briefing now:
`.trim();

  logger.info('Sending data to Gemini for summary generation', {
    rowCount: rows.length,
    filename,
  });

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();

  if (!text || text.trim().length === 0) {
    throw new Error('Gemini returned an empty response.');
  }

  logger.info('Gemini summary generated successfully', {
    summaryLength: text.length,
  });

  return text;
};

module.exports = { generateSalesSummary };
