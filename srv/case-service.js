'use strict';
const cds = require('@sap/cds');
const path = require('path');
const fs = require('fs');
const { extractText } = require('./doc-processor');
const { summarize } = require('./ai-service');

module.exports = class CaseService extends cds.ApplicationService {
  async init() {
    this.on('analyzeCase', this._analyzeCase.bind(this));
    return super.init();
  }

  async _analyzeCase(req) {
    const { caseId } = req.data;
    if (!caseId) return req.error(400, 'caseId es obligatorio');

    const { Cases, CaseDocuments, AnalysisHistory } = this.entities;

    // 1. Fetch case
    const caseData = await SELECT.one.from(Cases).where({ caseId });
    if (!caseData) return req.error(404, `Expediente ${caseId} no encontrado`);

    // 2. Deadline check — ISO string comparison works for YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    const isFueraPlazo = caseData.deadlineDate < today;

    if (isFueraPlazo) {
      const analysisId = cds.utils.uuid();
      await INSERT.into(AnalysisHistory).entries({
        analysisId,
        caseId,
        analysisDate: new Date().toISOString(),
        status: 'fuera_plazo',
        summary: '',
        documentsProcessed: 0,
        missingDocuments: '[]',
        taxpayerName: caseData.taxpayerName
      });
      return { status: 'fuera_plazo', plazo: 'fuera_plazo', summary: '', missing: [], analysisId };
    }

    // 3. Fetch document metadata
    const docs = await SELECT.from(CaseDocuments).where({ caseId });
    const missing = docs
      .filter(d => d.requiredField && !d.present)
      .map(d => d.docType);

    // 4. Extract text from present documents in mock-documents folder
    const mockDir = path.join(__dirname, 'mock-documents', `case-${caseId}`);
    const texts = [];
    if (fs.existsSync(mockDir)) {
      const files = fs.readdirSync(mockDir).filter(f => /\.(pdf|docx)$/i.test(f));
      for (const file of files) {
        try {
          const text = await extractText(path.join(mockDir, file));
          if (text.trim()) texts.push(`--- ${file} ---\n${text}`);
        } catch (e) {
          cds.log('case-service').warn(`Could not extract text from ${file}: ${e.message}`);
        }
      }
    }

    // 5. Summarize via AI Core
    const combinedText = texts.join('\n\n') || 'No hay documentos disponibles para analizar.';
    const summary = await summarize(combinedText);

    // 6. Persist history
    const analysisId = cds.utils.uuid();
    const status = missing.length > 0 ? 'incompleto' : 'completado';
    await INSERT.into(AnalysisHistory).entries({
      analysisId,
      caseId,
      analysisDate: new Date().toISOString(),
      status,
      summary,
      documentsProcessed: texts.length,
      missingDocuments: JSON.stringify(missing),
      taxpayerName: caseData.taxpayerName
    });

    return { status, plazo: 'en_plazo', summary, missing, analysisId };
  }
};
