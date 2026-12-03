'use strict';

const MOCK_SUMMARY = `**RESUMEN EJECUTIVO (MOCK)**

Este expediente corresponde a una reclamación económico-administrativa relacionada con discrepancias en la base imponible declarada. Los documentos aportados muestran coherencia interna, aunque se detectan algunas inconsistencias que requieren revisión.

**PUNTOS CLAVE**
- Importe reclamado superior al liquidado por la Administración
- Documentación de respaldo parcialmente completa
- Plazos administrativos dentro del período legal vigente

**ARGUMENTOS LEGALES FAVORABLES**
- Art. 105 LGT: La carga de la prueba recae en quien alega el hecho
- Principio de proporcionalidad en la aplicación de sanciones
- Posible aplicación de reducción por conformidad (Art. 188 LGT)

**RECOMENDACIONES**
- Aportar justificantes adicionales de las operaciones cuestionadas
- Solicitar tasación pericial contradictoria si se mantiene la discrepancia valorativa`;

/**
 * Summarize case documents using SAP AI Core (gpt-4o via OpenAiChatClient).
 * Falls back to a fixed mock summary when AI Core is unavailable.
 *
 * @param {string} text - Concatenated text extracted from case documents
 * @returns {Promise<string>} - Structured Spanish-language analysis
 */
async function summarize(text) {
  if (!process.env.VCAP_SERVICES) {
    console.warn('[ai-service] AI Core unavailable, using mock summary');
    return MOCK_SUMMARY;
  }

  try {
    const { OpenAiChatClient } = require('@sap-ai-sdk/foundation-models');

    const client = new OpenAiChatClient({ modelName: 'gpt-4o' });
    const response = await client.run({
      messages: [
        {
          role: 'system',
          content:
            'Eres un asistente especializado en derecho tributario español. Analiza los documentos aportados en un expediente de reclamación y proporciona un análisis estructurado.'
        },
        {
          role: 'user',
          content: `Documentos del expediente:\n\n${text}\n\nProporciona:\n1) Resumen ejecutivo (3-4 frases)\n2) Puntos clave del caso\n3) Posibles argumentos legales favorables al contribuyente\n4) Documentación pendiente o recomendaciones`
        }
      ]
    });

    return response.getContent();
  } catch (err) {
    console.warn('[ai-service] AI Core unavailable, using mock summary');
    return MOCK_SUMMARY;
  }
}

module.exports = { summarize };
