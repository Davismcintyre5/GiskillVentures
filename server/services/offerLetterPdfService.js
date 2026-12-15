import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import { PDFDocument } from 'pdf-lib';
import logger from '../utils/logger.js';
import { formatDualMoney } from '../utils/money.js';
import { loadBrandAsset } from './brandAssetService.js';
import { loadDirectorSignature } from './documentSignatureService.js';

const ROBOTO = {
  normal: Buffer.from(fontVfs['Roboto-Regular.ttf'], 'base64'),
  bold: Buffer.from(fontVfs['Roboto-Medium.ttf'], 'base64'),
  italics: Buffer.from(fontVfs['Roboto-Italic.ttf'], 'base64'),
  bolditalics: Buffer.from(fontVfs['Roboto-MediumItalic.ttf'], 'base64'),
};

const printer = new PdfPrinter({ Roboto: ROBOTO });

const hexColor = (value, fallback) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;

const safeCurrency = (value) => {
  const currency = typeof value === 'string' ? value.toUpperCase() : '';
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency });
    return currency;
  } catch {
    return 'KES';
  }
};

const renderPdf = (definition) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    const document = printer.createPdfKitDocument(definition);
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.end();
  });

const mergePdfLetterhead = async (contentBuffer, letterheadBuffer) => {
  const [contentDocument, letterheadDocument] = await Promise.all([
    PDFDocument.load(contentBuffer),
    PDFDocument.load(letterheadBuffer),
  ]);
  const output = await PDFDocument.create();
  const contentPages = contentDocument.getPages();
  const [letterheadPage] = await letterheadDocument.embedPdf(letterheadBuffer, [0]);
  const embeddedContentPages = await output.embedPdf(
    contentBuffer,
    contentPages.map((_, index) => index),
  );

  contentPages.forEach((contentPage, index) => {
    const { width, height } = contentPage.getSize();
    const page = output.addPage([width, height]);
    page.drawPage(letterheadPage, { x: 0, y: 0, width, height });
    page.drawPage(embeddedContentPages[index], { x: 0, y: 0, width, height });
  });

  return Buffer.from(await output.save());
};

export const generateOfferLetterBuffer = async ({ school, applicant, course, branding = {} }) => {
  const primaryColor = hexColor(school.primaryColor, '#162A45');
  const secondaryColor = hexColor(school.secondaryColor, '#2B4C7E');
  const generatedDate = new Date().toLocaleDateString('en-KE', {
    day: '2-digit', month: 'long', year: 'numeric',
  });

  const letterheadAvailable = Boolean(branding.letterhead);
  
  const contactLine = [school.email, school.phone, school.address].filter(Boolean).join(' | ');
  const logo = branding.logo ? { image: branding.logo.dataUri, width: 60, height: 60, fit: [60, 60] } : null;

  const courseTitle = course ? course.title : 'General Admission';
  const duration = course ? `${course.durationWeeks} weeks` : 'TBD';
  
  const feeFormatted = course 
    ? formatDualMoney(course.feeCents || 0, course.feeUsdCents || 0, {
        showUsd: school.showUsd,
        exchangeRateUsdToKes: school.exchangeRateUsdToKes,
        currency: safeCurrency(course.currency || school.currency || 'KES'),
      })
    : 'To be discussed';
    
  const paymentPlan = course ? (course.installmentPlan || 'Full payment upon acceptance') : 'To be discussed';

  const content = [
    ...(letterheadAvailable ? [] : [{
      columns: logo 
        ? [logo, { stack: [
            { text: school.name, style: 'schoolName' },
            ...(school.tagline ? [{ text: school.tagline, style: 'tagline' }] : []),
            { text: contactLine, style: 'contactLine' }
          ], width: '*', margin: [10, 0, 0, 0] }]
        : [{ stack: [
            { text: school.name, style: 'schoolName' },
            ...(school.tagline ? [{ text: school.tagline, style: 'tagline' }] : []),
            { text: contactLine, style: 'contactLine' }
          ], width: '*' }],
      margin: [0, 0, 0, 30],
    }]),
    
    { text: 'LETTER OF OFFER', style: 'documentTitle', margin: [0, 0, 0, 20] },

    {
      columns: [
        { text: `Date: ${generatedDate}`, style: 'bodyText' },
        { text: `Ref: ${applicant.referenceNumber}`, style: 'refNumber', alignment: 'right' },
      ],
      margin: [0, 0, 0, 20],
    },

    { text: `Dear ${applicant.name},`, style: 'salutation', margin: [0, 0, 0, 12] },

    { 
      text: `Following your application to ${school.name}, we are pleased to offer you provisional admission to the ${courseTitle} program.`, 
      style: 'bodyText', 
      margin: [0, 0, 0, 10] 
    },
    { 
      text: `This offer is subject to the verification of your academic documents and payment of the required fees. The details of your program are as follows:`, 
      style: 'bodyText', 
      margin: [0, 0, 0, 15] 
    },

    {
      table: {
        widths: ['30%', '*'],
        body: [
          [{ text: 'Program', style: 'tableLabel' }, { text: courseTitle, style: 'tableValue' }],
          [{ text: 'Duration', style: 'tableLabel' }, { text: duration, style: 'tableValue' }],
          [{ text: 'Tuition Fee', style: 'tableLabel' }, { text: feeFormatted, style: 'tableValue' }],
          [{ text: 'Payment Plan', style: 'tableLabel' }, { text: paymentPlan, style: 'tableValue' }],
        ],
      },
      layout: {
        hLineColor: () => '#D8DEE8',
        vLineColor: () => '#D8DEE8',
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        paddingLeft: () => 10,
        paddingRight: () => 10,
        paddingTop: () => 8,
        paddingBottom: () => 8,
      },
      margin: [0, 0, 0, 20],
    },

    { text: 'Next Steps:', style: 'listHeading', margin: [0, 0, 0, 5] },
    { 
      ul: [
        'Review the course details and fee structure above.',
        'If you accept this offer, reply to this email or contact our admissions office.',
        'Upon acceptance, you will be issued an official Admission Number and trainee portal access.'
      ], 
      style: 'listText',
      margin: [0, 0, 0, 20]
    },

    { 
      text: `We look forward to welcoming you to ${school.shortName || school.name}.`, 
      style: 'bodyText', 
      margin: [0, 0, 0, 30] 
    },

    {
      columns: [
        {
          stack: [
            { text: 'Sincerely,', style: 'bodyText', margin: [0, 0, 0, 5] },
            { text: 'Admissions Office', style: 'boldText' },
            { text: school.name, style: 'bodyText' },
          ],
          width: '*',
        },
        ...(branding.directorSignature
          ? [{
              stack: [
                { image: branding.directorSignature.dataUri, fit: [100, 35], alignment: 'center' },
                { text: 'Director', style: 'boldText', alignment: 'center' },
              ],
              width: 120,
            }]
          : []),
      ],
      margin: [0, 0, 0, 20]
    },

  ];

  const definition = {
    pageSize: 'A4',
    pageMargins: [50, letterheadAvailable ? 190 : 50, 50, letterheadAvailable ? 80 : 50],
    defaultStyle: { font: 'Roboto', fontSize: 10, color: '#1E293B', lineHeight: 1.4 },
    info: {
      title: 'Letter of Offer',
      author: school.name,
      subject: `Offer for ${courseTitle}`,
    },
    styles: {
      schoolName: { fontSize: 18, bold: true, color: primaryColor },
      tagline: { fontSize: 9, italics: true, color: secondaryColor, margin: [0, 2, 0, 2] },
      contactLine: { fontSize: 8, color: '#64748B' },
      documentTitle: { fontSize: 20, bold: true, color: primaryColor, letterSpacing: 1 },
      salutation: { fontSize: 11, bold: true, color: '#1E293B' },
      refNumber: { fontSize: 10, bold: true, color: secondaryColor },
      bodyText: { fontSize: 10, color: '#334155' },
      boldText: { fontSize: 10, bold: true, color: '#1E293B' },
      tableLabel: { fontSize: 9, bold: true, color: '#475569' },
      tableValue: { fontSize: 9, color: '#1E293B' },
      listHeading: { fontSize: 10, bold: true, color: primaryColor },
      listText: { fontSize: 10, color: '#334155' },
    },
    content,
  };

  if (branding.letterhead?.type === 'image') {
    definition.background = (_currentPage, pageSize) => ({
      image: branding.letterhead.dataUri,
      width: pageSize.width,
      height: pageSize.height,
      absolutePosition: { x: 0, y: 0 },
    });
  }

  const buffer = await renderPdf(definition);
  
  if (branding.letterhead?.type === 'pdf') {
    try {
      return await mergePdfLetterhead(buffer, branding.letterhead.buffer);
    } catch (error) {
      logger.warn({ err: error.message }, 'Unable to merge PDF letterhead');
      return buffer;
    }
  }

  return buffer;
};

export const createOfferLetterPdf = async (school, applicant, course) => {
  const [logo, letterhead, directorSignature] = await Promise.all([
    loadBrandAsset(school.logoUrl || school.logoLightUrl || school.logoDarkUrl, 'logo', false, 'offer letter'),
    loadBrandAsset(school.letterheadUrl, 'letterhead', true, 'offer letter'),
    loadDirectorSignature(school, 'offerLetter'),
  ]);

  const branding = {
    logo: logo?.type === 'image' ? logo : null,
    letterhead,
    directorSignature,
  };

  return await generateOfferLetterBuffer({ school, applicant, course, branding });
};