const PDFDocument = require('pdfkit');

function toCsv(columns, rows) {
  const escapeCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCell(row[c.key])).join(','));
  return [header, ...lines].join('\n');
}

function streamPdfTable(res, { filename, title, subtitle, columns, rows, summaryLines = [] }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  // Header Banner
  doc.rect(40, 36, doc.page.width - 80, 56).fill('#1E40AF');
  doc.fillColor('#FFFFFF').fontSize(16).font('Helvetica-Bold').text('CampusSphere – Smart Student Learning Portal', 56, 48);
  doc.fontSize(10).font('Helvetica').text(title, 56, 70);

  doc.moveDown(2);
  doc.fillColor('#1E293B').fontSize(10).font('Helvetica').text(subtitle || `Generated on ${new Date().toLocaleString()}`, 40, 108);

  let y = 132;

  if (summaryLines.length > 0) {
    summaryLines.forEach((line) => {
      doc.fontSize(9.5).fillColor('#334155').text(line, 40, y);
      y += 15;
    });
    y += 8;
  }

  const usableWidth = doc.page.width - 80;
  const colWidth = usableWidth / columns.length;

  const drawTableHeader = (topY) => {
    doc.rect(40, topY, usableWidth, 22).fill('#EFF6FF');
    doc.fillColor('#1E3A8A').font('Helvetica-Bold').fontSize(8.5);
    columns.forEach((col, i) => {
      doc.text(col.label, 44 + i * colWidth, topY + 7, { width: colWidth - 8, ellipsis: true });
    });
    return topY + 24;
  };

  y = drawTableHeader(y);

  doc.font('Helvetica').fontSize(8.5);
  rows.forEach((row, idx) => {
    if (y > doc.page.height - 65) {
      doc.addPage();
      y = drawTableHeader(45);
      doc.font('Helvetica').fontSize(8.5);
    }
    if (idx % 2 === 1) {
      doc.rect(40, y - 2, usableWidth, 18).fill('#F8FAFC');
    }
    doc.fillColor('#0F172A');
    columns.forEach((col, i) => {
      const value = row[col.key] ?? '-';
      doc.text(String(value), 44 + i * colWidth, y + 2, { width: colWidth - 8, ellipsis: true });
    });
    y += 18;
  });

  if (rows.length === 0) {
    doc.fillColor('#64748B').text('No records available for the selected filters.', 44, y + 8);
  }

  doc.end();
}

module.exports = {
  toCsv,
  streamPdfTable,
};
