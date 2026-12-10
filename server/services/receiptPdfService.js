import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import { formatMoney } from '../utils/money.js';

const ROBOTO = {
  normal: Buffer.from(fontVfs['Roboto-Regular.ttf'], 'base64'),
  bold: Buffer.from(fontVfs['Roboto-Medium.ttf'], 'base64'),
  italics: Buffer.from(fontVfs['Roboto-Italic.ttf'], 'base64'),
  bolditalics: Buffer.from(fontVfs['Roboto-MediumItalic.ttf'], 'base64'),
};

const printer = new PdfPrinter({ Roboto: ROBOTO });

const renderPdf = (definition) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    const doc = printer.createPdfKitDocument(definition);
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });

export const generateReceiptPdf = async ({ school, payment }) => {
  const primaryColor = school?.primaryColor || '#162A45';
  const generatedDate = new Date(payment.paidAt).toLocaleDateString('en-KE', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const content = [
    { text: school?.name || 'Payment Receipt', style: 'title', color: primaryColor },
    { text: 'OFFICIAL RECEIPT', style: 'subtitle', margin: [0, 0, 0, 20] },
    
    {
      table: {
        widths: ['40%', '*'],
        body: [
          [{ text: 'Receipt No.', style: 'label' }, { text: payment.receiptNo, style: 'valueBold' }],
          [{ text: 'Date', style: 'label' }, { text: generatedDate, style: 'value' }],
          [{ text: 'Received From', style: 'label' }, { text: payment.trainee.name, style: 'value' }],
          [{ text: 'Admission No.', style: 'label' }, { text: payment.trainee.admissionNumber, style: 'value' }],
          [{ text: 'For Course', style: 'label' }, { text: payment.course?.title || 'General Payment', style: 'value' }],
          [{ text: 'Payment Method', style: 'label' }, { text: payment.method?.name || payment.methodCode, style: 'value' }],
          [{ text: 'Reference', style: 'label' }, { text: payment.reference || 'N/A', style: 'value' }],
        ],
      },
      layout: 'noBorders',
      margin: [0, 0, 0, 20],
    },

    {
      table: {
        widths: ['*'],
        body: [
          [{ text: 'AMOUNT PAID', style: 'amountLabel' }],
          [{ text: formatMoney(payment.amountCents, payment.currency), style: 'amountValue', color: primaryColor }],
        ],
      },
      layout: {
        hLineWidth: () => 1, vLineWidth: () => 1,
        hLineColor: () => '#D8DEE8', vLineColor: () => '#D8DEE8',
      },
      margin: [0, 0, 0, 30],
    },

    { text: 'Thank you for your payment.', style: 'footerText', alignment: 'center' },
    { text: 'This is a computer-generated receipt.', style: 'footerSub', alignment: 'center', margin: [0, 5, 0, 0] },
  ];

  const definition = {
    pageSize: 'A5',
    pageMargins: [40, 40, 40, 40],
    defaultStyle: { font: 'Roboto', fontSize: 10 },
    content,
    styles: {
      title: { fontSize: 18, bold: true },
      subtitle: { fontSize: 12, bold: true, color: '#64748B' },
      label: { fontSize: 10, color: '#64748B' },
      value: { fontSize: 10, color: '#1E293B' },
      valueBold: { fontSize: 10, bold: true, color: '#1E293B' },
      amountLabel: { fontSize: 10, bold: true, color: '#64748B', alignment: 'center' },
      amountValue: { fontSize: 20, bold: true, alignment: 'center' },
      footerText: { fontSize: 10, italics: true },
      footerSub: { fontSize: 8, color: '#94A3B8' },
    },
  };

  return renderPdf(definition);
};