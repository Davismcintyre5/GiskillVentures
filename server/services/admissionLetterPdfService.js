import axios from 'axios';
import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import { PDFDocument } from 'pdf-lib';
import logger from '../utils/logger.js';

const MAX_BRAND_ASSET_BYTES = 5 * 1024 * 1024;
const ROBOTO = {
  normal: Buffer.from(fontVfs['Roboto-Regular.ttf'], 'base64'),
  bold: Buffer.from(fontVfs['Roboto-Medium.ttf'], 'base64'),
  italics: Buffer.from(fontVfs['Roboto-Italic.ttf'], 'base64'),
  bolditalics: Buffer.from(fontVfs['Roboto-MediumItalic.ttf'], 'base64'),
};

const printer = new PdfPrinter({ Roboto: ROBOTO });

const getImageFormat = (buffer) => {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
};

const getCloudinaryUrl = (value) => {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.hostname.toLowerCase() !== 'res.cloudinary.com' ||
    url.port ||
    url.username ||
    url.password
  ) {
    throw new Error('Unsupported branding asset host');
  }
  return url;
};

const convertWebpUrlToPng = (url) => {
  const uploadPath = '/upload/';
  const uploadIndex = url.pathname.indexOf(uploadPath);
  if (uploadIndex === -1) throw new Error('Unsupported Cloudinary asset URL');

  const prefix = url.pathname.slice(0, uploadIndex + uploadPath.length);
  const segments = url.pathname.slice(uploadIndex + uploadPath.length).split('/');
  const versionIndex = segments.findIndex((segment) => /^v\d+$/.test(segment));
  const transformEnd = versionIndex === -1 ? segments.length - 1 : versionIndex;
  const transforms = segments.slice(0, transformEnd);
  let formatFound = false;

  for (let index = 0; index < transforms.length; index += 1) {
    const parts = transforms[index].split(',');
    const formatIndex = parts.findIndex((part) => /^f_[a-z0-9]+$/i.test(part));
    if (formatIndex !== -1) {
      parts[formatIndex] = 'f_png';
      formatFound = true;
      transforms[index] = parts.join(',');
      break;
    }
  }

  if (!formatFound) transforms.push('f_png');
  const suffix = segments.slice(transformEnd).join('/');
  url.pathname = `${prefix}${transforms.length ? `${transforms.join('/')}/` : ''}${suffix}`;
  return url;
};

const downloadAsset = async (url) => {
  const response = await axios.get(url.href, {
    responseType: 'arraybuffer',
    timeout: 8_000,
    maxRedirects: 0,
    maxContentLength: MAX_BRAND_ASSET_BYTES,
    maxBodyLength: MAX_BRAND_ASSET_BYTES,
    headers: { Accept: 'image/png,image/jpeg,image/webp,application/pdf' },
  });
  return Buffer.from(response.data);
};

const loadBrandAsset = async (value, assetName, allowPdf = false) => {
  if (!value) return null;

  try {
    const url = getCloudinaryUrl(value);
    let buffer = await downloadAsset(url);
    if (allowPdf && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { type: 'pdf', buffer };
    }

    let format = getImageFormat(buffer);
    if (format === 'webp') {
      buffer = await downloadAsset(convertWebpUrlToPng(url));
      format = getImageFormat(buffer);
    }
    if (format !== 'png' && format !== 'jpeg') {
      throw new Error('Unsupported branding asset format');
    }

    return {
      type: 'image',
      dataUri: `data:image/${format};base64,${buffer.toString('base64')}`,
    };
  } catch (error) {
    const details = axios.isAxiosError(error)
      ? { status: error.response?.status, code: error.code }
      : { reason: error instanceof Error ? error.message : 'Unknown asset error' };
    logger.warn({ asset: assetName, ...details }, 'Unable to load admission letter branding asset');
    return null;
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

export const generateAdmissionLetterPdf = async ({ school, applicant, branding = {} }) => {
  const schoolName = school?.name || 'Giskill Ventures';
  const primaryColor =
    typeof school?.primaryColor === 'string' && /^#[0-9a-f]{6}$/i.test(school.primaryColor)
      ? school.primaryColor
      : '#162A45';
      
  const trainee = applicant.traineeId;
  const course = applicant.courseId;
  const admissionDate = new Date(trainee?.admissionDate || new Date()).toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  
  const courseName = course?.title || applicant.courseName || 'General Admission';
  const letterheadAvailable = Boolean(branding.letterhead);

  const content = [
    // If NO letterhead, show the header text manually
    ...(!letterheadAvailable ? [
      { text: schoolName, style: 'schoolName', color: primaryColor },
      ...(school?.tagline ? [{ text: school.tagline, style: 'tagline' }] : []),
      ...((school?.email || school?.phone || school?.address) ? [
        { text: [school?.email, school?.phone, school?.address].filter(Boolean).join(' | '), style: 'contactLine' }
      ] : []),
    ] : []),

    { text: 'OFFICIAL ADMISSION LETTER', style: 'documentTitle', color: primaryColor, margin: [0, letterheadAvailable ? 0 : 30, 0, 22] },
    
    {
      columns: [
        { text: `Date: ${admissionDate}`, style: 'bodyText' },
        { text: `Reference: ${applicant.referenceNumber}`, style: 'reference', alignment: 'right' },
      ],
      margin: [0, 0, 0, 22],
    },
    
    { text: `Dear ${applicant.name},`, style: 'salutation', margin: [0, 0, 0, 14] },
    
    {
      text: `We are pleased to confirm your admission to ${schoolName}. Your admission details are listed below.`,
      style: 'bodyText',
      margin: [0, 0, 0, 18],
    },
    
    {
      table: {
        widths: ['32%', '*'],
        body: [
          [{ text: 'Admission Number', style: 'tableLabel' }, { text: trainee?.admissionNumber || 'N/A', style: 'tableValue' }],
          [{ text: 'Programme', style: 'tableLabel' }, { text: courseName, style: 'tableValue' }],
          [{ text: 'Admission Date', style: 'tableLabel' }, { text: admissionDate, style: 'tableValue' }],
          [{ text: 'Reference Number', style: 'tableLabel' }, { text: applicant.referenceNumber, style: 'tableValue' }],
        ],
      },
      layout: {
        hLineColor: () => '#D8DEE8',
        vLineColor: () => '#D8DEE8',
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        paddingLeft: () => 10,
        paddingRight: () => 10,
        paddingTop: () => 9,
        paddingBottom: () => 9,
      },
      margin: [0, 0, 0, 22],
    },
    
    {
      text: 'Please keep this letter and your admission number for your records. You will need your admission number to register for the trainee portal.',
      style: 'bodyText',
      margin: [0, 0, 0, 28],
    },
    
    {
      stack: [
        { text: 'Sincerely,', style: 'bodyText', margin: [0, 0, 0, 5] },
        { text: 'Admissions Office', style: 'signature' },
        { text: schoolName, style: 'bodyText' },
      ],
    },

  ];

  const definition = {
    pageSize: 'A4',
    pageMargins: [50, letterheadAvailable ? 190 : 50, 50, letterheadAvailable ? 80 : 50],
    defaultStyle: { font: 'Roboto', fontSize: 10, color: '#334155', lineHeight: 1.4 },
    info: {
      title: 'Admission Letter',
      author: schoolName,
      subject: `Admission for ${courseName}`,
    },
    styles: {
      schoolName: { fontSize: 20, bold: true },
      tagline: { fontSize: 9, italics: true, color: '#64748B', margin: [0, 3, 0, 3] },
      contactLine: { fontSize: 8, color: '#64748B' },
      documentTitle: { fontSize: 18, bold: true, characterSpacing: 0.8 },
      bodyText: { fontSize: 10, color: '#334155' },
      salutation: { fontSize: 11, bold: true, color: '#1E293B' },
      reference: { fontSize: 9, bold: true, color: '#475569' },
      tableLabel: { fontSize: 9, bold: true, color: '#475569' },
      tableValue: { fontSize: 9, color: '#1E293B' },
      signature: { fontSize: 10, bold: true, color: '#1E293B' },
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
      logger.warn({ err: error.message }, 'Unable to merge PDF letterhead for admission letter');
      return buffer;
    }
  }

  return buffer;
};

export const createAdmissionLetterPdf = async (school, applicant) => {
  const [letterhead] = await Promise.all([
    loadBrandAsset(school.letterheadUrl, 'letterhead', true),
  ]);

  const branding = {
    letterhead,
  };

  return await generateAdmissionLetterPdf({ school, applicant, branding });
};