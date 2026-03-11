const XLSX = require('xlsx');
const path = require('path');
const logger = require('../utils/logger');

/**
 * Parse a CSV or XLSX buffer into an array of row objects.
 * @param {Buffer} buffer - File buffer
 * @param {string} originalname - Original file name (used to detect type)
 * @returns {{ rows: Array<Object>, headers: string[] }}
 */
const parseFile = (buffer, originalname) => {
  const ext = path.extname(originalname).toLowerCase();

  let workbook;

  if (ext === '.csv') {
    workbook = XLSX.read(buffer, { type: 'buffer', raw: false });
  } else if (ext === '.xlsx' || ext === '.xls') {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } else {
    throw Object.assign(new Error('Unsupported file type.'), { statusCode: 400 });
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw Object.assign(new Error('The file contains no sheets.'), { statusCode: 400 });
  }

  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  if (!rows || rows.length === 0) {
    throw Object.assign(new Error('The file is empty or has no parseable rows.'), {
      statusCode: 400,
    });
  }

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  logger.info('File parsed successfully', {
    filename: originalname,
    rows: rows.length,
    headers,
  });

  return { rows, headers };
};

module.exports = { parseFile };
