import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import env from '../config/env.js';
import { loadBrandAsset } from './brandAssetService.js';
import { loadDirectorSignature } from './documentSignatureService.js';
import { BRAND_NAVY, getDirectorName, placeImage } from './pdfLayout.js';

const ROBOTO = {
  normal: Buffer.from(fontVfs['Roboto-Regular.ttf'], 'base64'),
  bold: Buffer.from(fontVfs['Roboto-Medium.ttf'], 'base64'),
  italics: Buffer.from(fontVfs['Roboto-Italic.ttf'], 'base64'),
  bolditalics: Buffer.from(fontVfs['Roboto-MediumItalic.ttf'], 'base64'),
};

const printer = new PdfPrinter({ Roboto: ROBOTO });
const A4_LANDSCAPE = { width: 842, height: 595 };

const renderPdf = (definition) =>
  new Promise((resolve, reject) => {
    const document = printer.createPdfKitDocument(definition);
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.end();
  });

const generateDefaultCertificatePdf = async ({ school, certificate, directorSignature, stamp }) => {
  const primaryColor =
    typeof school?.primaryColor === 'string' && /^#[0-9a-f]{6}$/i.test(school.primaryColor)
      ? school.primaryColor
      : BRAND_NAVY;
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
      ...(directorSignature || stamp?.type === 'image' ? [{
        columns: [
          directorSignature
            ? {
                stack: [
                  { image: directorSignature.dataUri, fit: [110, 42] },
                  { text: getDirectorName(school), style: 'metaValue', margin: [0, 3, 0, 0] },
                  { text: 'Director/Founder', style: 'metaLabel' },
                ],
                width: 130,
              }
            : { text: '', width: 130 },
          { text: '', width: '*' },
          stamp?.type === 'image'
            ? { image: stamp.dataUri, fit: [70, 70], width: 70, alignment: 'right' }
            : { text: '', width: 70 },
        ],
        margin: [0, 18, 0, 0],
      }] : []),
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

const createVerificationUrl = (verificationId) => {
  const url = new URL('/verify', env.APP_URL);
  url.searchParams.set('verificationId', verificationId);
  return url.toString();
};

const generateTemplatedCertificatePdf = async ({
  school,
  certificate,
  template,
  stamp,
  directorSignature,
}) => {
  const issuedDate = new Date(certificate.issuedAt || new Date()).toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const verificationUrl = createVerificationUrl(certificate.verificationId);

  return renderPdf({
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: 0,
    background: {
      image: template.dataUri,
      width: A4_LANDSCAPE.width,
      height: A4_LANDSCAPE.height,
    },
    defaultStyle: { font: 'Roboto', color: BRAND_NAVY },
    info: {
      title: `Certificate ${certificate.certificateNo}`,
      author: school?.name || 'Giskill Ventures',
      subject: `Course completion certificate for ${certificate.trainee.name}`,
    },
    content: [
      // NOTE: in pdfmake a text node's `width` is ignored, so centred text is centred
      // between `x` and the page's right edge. Using x: 0 centres on the page (421pt = 148.5mm),
      // which is the centre of the template. Do not change x on centred lines.
      {
        text: certificate.trainee.name,
        absolutePosition: { x: 0, y: 244 },
        alignment: 'center',
        fontSize: certificate.trainee.name.length > 40 ? 22 : 28,
        bold: true,
        color: BRAND_NAVY,
      },
      {
        text: certificate.course.title,
        absolutePosition: { x: 0, y: 319 },
        alignment: 'center',
        fontSize: certificate.course.title.length > 48 ? 17 : 22,
        bold: true,
        color: BRAND_NAVY,
      },
      {
        text: `Issued ${issuedDate}`,
        absolutePosition: { x: 0, y: 354 },
        alignment: 'center',
        fontSize: 11,
        color: '#475569',
      },
      // Signature slot on the template: 68 x 22 mm, centred at x = 164.4pt, line at y = 497pt.
      // Only drawn when automatic signing is allowed for certificates (see loadDirectorSignature).
      ...(directorSignature
        ? [placeImage(directorSignature, { centerX: 164.4, bottom: 493, maxWidth: 170, maxHeight: 58 })]
        : []),
      {
        text: `Certificate No. ${certificate.certificateNo}`,
        absolutePosition: { x: 0, y: 374 },
        alignment: 'center',
        fontSize: 9,
        color: '#475569',
      },
      // Stamp slot on the template: 44 x 22 mm, centred at x = 421pt, bottom 2pt above the line (y = 507pt)
      ...(stamp?.type === 'image'
        ? [placeImage(stamp, { centerX: 421, bottom: 505, maxWidth: 120, maxHeight: 62 })]
        : []),
      // QR box on the template is centred at (612pt, 486.4pt). With fit 66 the QR draws 66pt square
      // (33 modules x 2pt), so the top-left corner is centre minus 33pt.
      {
        qr: verificationUrl,
        fit: 66,
        foreground: BRAND_NAVY,
        background: '#FFFFFF',
        absolutePosition: { x: 579, y: 453.4 },
      },
      {
        text: certificate.verificationId,
        absolutePosition: { x: 662, y: 514 },
        width: 155,
        fontSize: 8,
        color: '#475569',
      },
    ],
  });
};

export const generateCertificatePdf = async ({ school, certificate }) => {
  const directorSignature = await loadDirectorSignature(school, 'certificate');
  const stamp = school?.stampUrl
    ? await loadBrandAsset(school.stampUrl, 'stamp', false, 'certificate')
    : null;

  if (!school?.certificateTemplateUrl) {
    return generateDefaultCertificatePdf({
      school,
      certificate,
      directorSignature,
      stamp: stamp?.type === 'image' ? stamp : null,
    });
  }

  const template = await loadBrandAsset(
    school.certificateTemplateUrl,
    'certificate template',
    false,
    'certificate',
  );
  if (!template || template.type !== 'image') {
    throw new Error('Configured certificate template could not be loaded');
  }
  if (school.stampUrl && (!stamp || stamp.type !== 'image')) {
    throw new Error('Configured certificate stamp could not be loaded');
  }

  return generateTemplatedCertificatePdf({ school, certificate, template, stamp, directorSignature });
};
