'use strict';

const fs = require('fs');
const path = require('path');

function cleanText(text) {
  text = text.replace(/^\s*\d+\s*$/gm, '');
  text = text.replace(/^.{0,3}$/gm, '');
  text = text.replace(/(\r?\n){3,}/g, '\n\n');
  return text.trim();
}

async function extractText(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    // Use pdfjs-dist legacy build (Node.js compatible, handles modern PDF XRef formats)
    const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');
    const data = new Uint8Array(fs.readFileSync(filePath));
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    const pageTexts = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      pageTexts.push(content.items.map(item => item.str).join(' '));
    }
    return cleanText(pageTexts.join('\n'));
  }

  if (ext === '.docx') {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return cleanText(result.value);
  }

  throw new Error(`Unsupported file extension "${ext}". Only .pdf and .docx are supported.`);
}

module.exports = { extractText };
