import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';

const ROBOTO = {
  normal: Buffer.from(fontVfs['Roboto-Regular.ttf'], 'base64'),
  bold: Buffer.from(fontVfs['Roboto-Medium.ttf'], 'base64'),
  italics: Buffer.from(fontVfs['Roboto-Italic.ttf'], 'base64'),
  bolditalics: Buffer.from(fontVfs['Roboto-MediumItalic.ttf'], 'base64'),
};

const printer = new PdfPrinter({ Roboto: ROBOTO });

const renderPdf = (definition) =>
  new Promise((resolve, reject) => {
    const document = printer.createPdfKitDocument(definition);
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.end();
  });

export const generateCertificatePdf = async ({ school, certificate }) => {
  const primaryColor =
    typeof school?.primaryColor === 'string' && /^#[0-9a-f]{6}$/i.test(school.primaryColor)
      ? school.primaryColor
      : '#162A45';
  const schoolName = school?.name || 'Giskill Ventures';
  const issuedDate = new Date(certificate.issuedAt || new Date()).toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return renderPdf({
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [60, 42, 60, 38],
    defaultStyle: { font: 'Roboto', color: '#334155' },
    info: {
      title: `Certificate ${certificate.certificateNo}`,
      author: schoolName,
      subject: `Course completion certificate for ${certificate.trainee.name}`,
    },
    content: [
      { text: schoolName, alignment: 'center', style: 'schoolName', color: primaryColor },
      ...(school?.tagline ? [{ text: school.tagline, alignment: 'center', style: 'tagline' }] : []),
      {
        canvas: [{ type: 'line', x1: 100, y1: 0, x2: 612, y2: 0, lineWidth: 1.5, lineColor: primaryColor }],
        margin: [0, 18, 0, 28],
      },
      { text: 'CERTIFICATE OF COMPLETION', alignment: 'center', style: 'title', color: primaryColor },
      { text: 'This certificate is proudly presented to', alignment: 'center', style: 'intro', margin: [0, 16, 0, 8] },
      { text: certificate.trainee.name, alignment: 'center', style: 'recipient', color: primaryColor },
      { text: `Admission Number: ${certificate.trainee.admissionNumber}`, alignment: 'center', style: 'admissionNumber', margin: [0, 5, 0, 20] },
      { text: 'for successfully completing the course', alignment: 'center', style: 'intro' },
      { text: certificate.course.title, alignment: 'center', style: 'courseName', color: primaryColor, margin: [0, 10, 0, 22] },
      { text: `Issued on ${issuedDate}`, alignment: 'center', style: 'issuedDate' },
      {
        columns: [
          {
            stack: [
              { text: certificate.certificateNo, style: 'metaValue' },
              { text: 'CERTIFICATE NUMBER', style: 'metaLabel' },
            ],
            alignment: 'left',
          },
          {
            stack: [
              { text: certificate.verificationId, style: 'metaValue' },
              { text: 'VERIFICATION ID', style: 'metaLabel' },
            ],
            alignment: 'right',
          },
        ],
        margin: [0, 30, 0, 0],
      },
    ],
    styles: {
      schoolName: { fontSize: 15, bold: true, characterSpacing: 1.2 },
      tagline: { fontSize: 9, color: '#64748B', margin: [0, 4, 0, 0] },
      title: { fontSize: 24, bold: true, characterSpacing: 1.4 },
      intro: { fontSize: 12, color: '#64748B' },
      recipient: { fontSize: 29, bold: true },
      admissionNumber: { fontSize: 9, color: '#64748B' },
      courseName: { fontSize: 20, bold: true },
      issuedDate: { fontSize: 10, color: '#475569' },
      metaValue: { fontSize: 10, bold: true, color: '#1E293B' },
      metaLabel: { fontSize: 7, color: '#64748B', margin: [0, 3, 0, 0], characterSpacing: 0.6 },
    },
  });
};
