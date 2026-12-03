'use strict';
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Paragraph, TextRun, Packer, HeadingLevel } = require('docx');

const BASE_DIR = path.join(__dirname, '..', 'srv', 'mock-documents');

function createPDF(outputPath, title, lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 60, size: 'A4' });
    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);

    doc.fontSize(14).font('Helvetica-Bold').text(title, { align: 'center' });
    doc.moveDown(1);

    for (const line of lines) {
      if (line === '') {
        doc.moveDown(0.5);
      } else if (line.startsWith('##')) {
        doc.fontSize(12).font('Helvetica-Bold').text(line.replace('## ', ''));
        doc.moveDown(0.3);
      } else {
        doc.fontSize(10).font('Helvetica').text(line);
      }
    }

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

async function createDOCX(outputPath, title, lines) {
  const children = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: title, bold: true, size: 28 })]
    }),
    new Paragraph({ children: [new TextRun({ text: '' })] })
  ];

  for (const line of lines) {
    if (line.startsWith('##')) {
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: line.replace('## ', ''), bold: true, size: 24 })]
      }));
    } else {
      children.push(new Paragraph({ children: [new TextRun({ text: line })] }));
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);
}

async function main() {
  // Case 11111 - IVA declaration (incomplete case - missing NIF doc)
  const dir11111 = path.join(BASE_DIR, 'case-11111');
  fs.mkdirSync(dir11111, { recursive: true });

  await createPDF(
    path.join(dir11111, 'declaracion_iva_mod303.pdf'),
    'DECLARACIÓN-LIQUIDACIÓN DEL IVA - MODELO 303',
    [
      'PERIODO DE LIQUIDACIÓN: 3T 2024 (julio-septiembre)',
      '',
      '## DATOS DEL DECLARANTE',
      'Obligado tributario: Comercial Ibérica S.L.',
      'CIF: 87654321B',
      'Domicilio fiscal: Avda. de la Constitución 45, 41001 Sevilla',
      '',
      '## RÉGIMEN GENERAL',
      'Base imponible (tipo general 21%): 89.141,67 EUR',
      'Cuota devengada: 18.720,50 EUR',
      '',
      '## IVA DEDUCIBLE',
      'IVA soportado en operaciones interiores: 7.620,75 EUR',
      'IVA soportado en adquisiciones intracomunitarias: 2.779,00 EUR',
      'Total IVA deducible declarado: 10.399,75 EUR',
      '',
      '## RESULTADO DE LA LIQUIDACIÓN',
      'Cuota diferencial: A INGRESAR 8.320,75 EUR',
      '',
      '## FUNDAMENTO DE LA RECLAMACIÓN',
      'El contribuyente alega que el IVA soportado en operaciones intracomunitarias',
      'ha sido correctamente declarado conforme al Art. 92 y siguientes de la LIVA.',
      'Las facturas justificativas de las adquisiciones intracomunitarias están',
      'disponibles para su verificación.',
      '',
      'NOTA: No se ha podido aportar documentación acreditativa del NIF/CIF.',
      '',
      'Fecha de presentación: 20 de octubre de 2024',
      'Referencia: IVA-2024-11111-3T',
    ]
  );
  console.log('Created: case-11111/declaracion_iva_mod303.pdf');

  // Case 77777 - IS declaration (complete case)
  const dir77777 = path.join(BASE_DIR, 'case-77777');
  fs.mkdirSync(dir77777, { recursive: true });

  await createPDF(
    path.join(dir77777, 'declaracion_is_mod200.pdf'),
    'IMPUESTO SOBRE SOCIEDADES - DECLARACIÓN ANUAL - MODELO 200',
    [
      'EJERCICIO: 2023',
      '',
      '## DATOS DEL DECLARANTE',
      'Contribuyente: Rodríguez Sánchez, María',
      'NIF: 55566677C',
      'Domicilio fiscal: C/ Paseo de Gracia 88, 08008 Barcelona',
      '',
      '## CUENTA DE PÉRDIDAS Y GANANCIAS',
      'Resultado contable antes de impuestos: 284.533,33 EUR',
      '',
      '## AJUSTES AL RESULTADO CONTABLE',
      'Diferencias permanentes positivas: +28.666,67 EUR',
      'Ajuste operaciones vinculadas (Art. 18 LIS): +85.200,00 EUR',
      'Bases imponibles negativas previas aplicadas: -184.400,00 EUR',
      '',
      '## BASE IMPONIBLE AJUSTADA: 213.400,00 EUR',
      '',
      '## CÁLCULO DE LA CUOTA',
      'Tipo de gravamen aplicable: 24%',
      'Cuota íntegra: 51.204,00 EUR',
      'Deducciones aplicadas: 0,00 EUR',
      'Cuota líquida: 51.204,00 EUR',
      'Retenciones e ingresos a cuenta: -8.524,00 EUR',
      '',
      '## RESULTADO: A INGRESAR 42.680,00 EUR',
      '',
      '## OPERACIONES VINCULADAS (Art. 18 LIS)',
      'Se han realizado transacciones con filiales en Francia (Rodríguez SARL)',
      'y Alemania (Rodríguez GmbH) por importe total de 142.000 EUR.',
      'La valoración se efectúa conforme al principio de libre competencia.',
      'Ajuste propuesto por la Administración: 85.200 EUR adicionales.',
      '',
      'Fecha de presentación: 10 de enero de 2025',
      'Número de referencia: IS-2024-0012345',
    ]
  );
  console.log('Created: case-77777/declaracion_is_mod200.pdf');

  await createDOCX(
    path.join(dir77777, 'notificacion_agencia.docx'),
    'NOTIFICACIÓN DE INICIO DE PROCEDIMIENTO DE COMPROBACIÓN',
    [
      'Referencia del expediente: NOT-2024-77777-001',
      'Órgano emisor: Delegación Especial de Cataluña - AEAT',
      '',
      '## DATOS DEL INTERESADO',
      'Contribuyente: Rodríguez Sánchez, María',
      'NIF: 55566677C',
      'Domicilio fiscal: C/ Paseo de Gracia 88, 08008 Barcelona',
      '',
      '## OBJETO DEL PROCEDIMIENTO',
      'Concepto: Impuesto sobre Sociedades, ejercicio fiscal 2023',
      'Motivo de inicio: Verificación de operaciones vinculadas con filiales europeas.',
      'Las transacciones con Rodríguez SARL (Francia) y Rodríguez GmbH (Alemania)',
      'por importe de 142.000 EUR presentan discrepancias valorativas respecto',
      'a los precios de mercado aplicables según el Art. 18 de la LIS.',
      '',
      '## DOCUMENTACIÓN REQUERIDA',
      '- Contrato(s) de prestación de servicios con filiales vinculadas',
      '- Estudio de precios de transferencia (documentación específica Art. 18.3 LIS)',
      '- Facturas detalladas de operaciones intragrupo',
      '- Comparables utilizados para la valoración',
      '',
      '## PLAZO DE RESPUESTA',
      '15 días hábiles desde la recepción de esta notificación (Art. 150.1 LGT).',
      'La falta de respuesta podrá considerarse resistencia a la actuación inspectora.',
      '',
      'Inspector asignado: López Navarro, Javier',
      'Teléfono de contacto: 93 XXX XX XX - Ext. 2847',
      'Fecha de emisión: 15 de diciembre de 2024',
      '',
      'Base legal: Art. 141 y ss. LGT - Art. 18 LIS - Art. 235 LGT',
    ]
  );
  console.log('Created: case-77777/notificacion_agencia.docx');

  console.log('\nAll mock documents generated successfully.');
}

main().catch(err => {
  console.error('Error generating mock documents:', err);
  process.exit(1);
});
