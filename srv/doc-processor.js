'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Clean extracted text by removing noise artifacts.
 * - Strips lines that are only digits (page numbers)
 * - Strips lines shorter than 4 visible characters
 * - Collapses 3+ consecutive blank lines to 2
 * - Trims leading/trailing whitespace
 *
 * @param {string} text
 * @returns {string}
 */
function cleanText(text) {
  // Remove lines that are only digits (page numbers)
  text = text.replace(/^\s*\d+\s*$/gm, '');
  // Remove lines shorter than 4 visible chars
  text = text.replace(/^.{0,3}$/gm, '');
  // Collapse 3+ consecutive blank lines to 2
  text = text.replace(/(\r?\n){3,}/g, '\n\n');
  return text.trim();
}

/**
 * Extract plain text from a .pdf or .docx file.
 *
 * @param {string} filePath  Absolute path to the document file.
 * @returns {Promise<string>} Cleaned text content.
 */
async function extractText(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return cleanText(data.text);
  }

  if (ext === '.docx') {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return cleanText(result.value);
  }

  throw new Error(
    `Unsupported file extension "${ext}". Only .pdf and .docx files are supported.`
  );
}

module.exports = { extractText };
