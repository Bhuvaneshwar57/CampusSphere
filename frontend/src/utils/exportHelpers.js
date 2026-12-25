import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportRowsToCsv(filename, columns, rows) {
  const escape = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => escape(r[c.key])).join(','));
  const csv = [header, ...body].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToPdf(filename, title, columns, rows, subtitle = '') {
  const doc = new jsPDF();
  doc.setFillColor(30, 64, 175);
  doc.rect(14, 12, 182, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('CampusSphere – Smart Student Learning Portal', 20, 22);
  doc.setFontSize(10);
  doc.text(title, 20, 30);

  if (subtitle) {
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(9.5);
    doc.text(subtitle, 14, 42);
  }

  autoTable(doc, {
    startY: subtitle ? 48 : 40,
    head: [columns.map((c) => c.label)],
    body: rows.map((r) => columns.map((c) => r[c.key] ?? '-')),
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 8.5 },
  });

  doc.save(filename);
}
