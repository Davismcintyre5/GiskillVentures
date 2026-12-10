import axios from 'axios';
import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import { PDFDocument } from 'pdf-lib';
import Course from '../models/Course.js';
import School from '../models/School.js';
import ApiError from '../utils/apiError.js';
import logger from '../utils/logger.js';
import { formatDualMoney } from '../utils/money.js';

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
    logger.warn({ asset: assetName, ...details }, 'Unable to load public document branding asset');
    return null;
  }
};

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

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

const getCourseFee = (course, school) =>
  formatDualMoney(course.feeCents || 0, course.feeUsdCents || 0, {
    showUsd: school.showUsd,
    exchangeRateUsdToKes: school.exchangeRateUsdToKes,
    currency: safeCurrency(course.currency || school.currency || 'KES'),
  });

const getSchoolHeader = (school, branding) => {
  const contact = [school.email, school.phone, school.address].filter(Boolean).join(' | ');
  const identity = {
    stack: [
      { text: school.name || school.shortName || 'Course Information', style: 'schoolName' },
      ...(cleanText(school.tagline) ? [{ text: cleanText(school.tagline), style: 'tagline' }] : []),
      ...(contact ? [{ text: contact, style: 'contactLine' }] : []),
    ],
    width: '*',
  };

  const logo = branding.logo
    ? { image: branding.logo.dataUri, width: 58, height: 58, fit: [58, 58] }
    : null;

  return {
    columns: logo ? [logo, identity] : [identity],
    columnGap: 12,
    margin: [0, 0, 0, 24],
  };
};

const getStampSection = (school, branding, generatedDate) => {
  const issuedBy = {
    stack: [
      { text: `Issued by ${school.name || school.shortName || 'the school'}`, bold: true },
      { text: `Generated ${generatedDate}` },
      ...(school.email || school.phone
        ? [{ text: [school.email, school.phone].filter(Boolean).join(' | ') }]
        : []),
    ],
    style: 'closingText',
  };

  return {
    columns: branding.stamp
      ? [issuedBy, { image: branding.stamp.dataUri, width: 82, height: 82, fit: [82, 82], alignment: 'right' }]
      : [issuedBy],
    columnGap: 12,
    margin: [0, 22, 0, 0],
  };
};

const getCourseDetails = (course) => {
  const duration = course.durationWeeks > 0 ? `${course.durationWeeks} weeks` : '';
  const curriculum = course.curriculum && course.curriculum !== 'none' ? course.curriculum : '';
  const level = course.level || '';
  const intakes = Array.isArray(course.intakeMonths) ? course.intakeMonths.filter(Boolean).join(', ') : '';
  return [course.category, level, duration, curriculum, intakes ? `Intakes: ${intakes}` : '']
    .filter(Boolean)
    .join('  |  ');
};

const getDocumentContent = (type, school, courses, branding, generatedDate, primaryColor) => {
  const content = [
    ...(branding.letterhead ? [] : [getSchoolHeader(school, branding)]),
    {
      text: type === 'brochure' ? 'Course Brochure' : 'Course Fee Structure',
      style: 'documentTitle',
    },
    {
      text:
        type === 'brochure'
          ? cleanText(school.description) || 'Explore our currently available courses and their tuition fees.'
          : `Current tuition fees for ${school.name || 'our'} published courses.`,
      style: 'introduction',
      margin: [0, 4, 0, 18],
    },
  ];

  if (type === 'brochure') {
    courses.forEach((course, index) => {
      const description = cleanText(course.shortDescription || course.description);
      const details = getCourseDetails(course);
      const courseContent = [
        {
          columns: [
            { text: course.title, style: 'courseTitle', width: '*' },
            { text: getCourseFee(course, school), style: 'courseFee', alignment: 'right', width: 'auto' },
          ],
          columnGap: 10,
        },
        ...(details ? [{ text: details, style: 'courseDetails', margin: [0, 3, 0, 5] }] : []),
        ...(description ? [{ text: description, style: 'bodyText', margin: [0, 0, 0, 5] }] : []),
        ...(cleanText(course.installmentPlan)
          ? [{ text: `Payment plan: ${cleanText(course.installmentPlan)}`, style: 'paymentPlan' }]
          : []),
        ...(Array.isArray(course.requirements) && course.requirements.length
          ? [
              { text: 'Entry requirements', style: 'listHeading' },
              { ul: course.requirements.filter(Boolean), style: 'listText', margin: [0, 0, 0, 5] },
            ]
          : []),
        ...(Array.isArray(course.outcomes) && course.outcomes.length
          ? [
              { text: 'What you will learn', style: 'listHeading' },
              { ul: course.outcomes.filter(Boolean), style: 'listText' },
            ]
          : []),
      ];

      content.push({
        table: { widths: ['*'], body: [[{ stack: courseContent, margin: [12, 10, 12, 10] }]] },
        layout: {
          hLineWidth: () => 0,
          vLineWidth: () => 0,
          fillColor: () => (index % 2 === 0 ? '#F3F6FA' : '#F8F9FB'),
        },
        margin: [0, 0, 0, 10],
      });
    });
  } else {
    content.push({
      table: {
        headerRows: 1,
        widths: ['*', 72, 112, 145],
        dontBreakRows: true,
        body: [
          [
            { text: 'Course', style: 'tableHeader' },
            { text: 'Duration', style: 'tableHeader' },
            { text: 'Tuition fee', style: 'tableHeader' },
            { text: 'Payment plan', style: 'tableHeader' },
          ],
          ...courses.map((course) => [
            { text: course.title, style: 'tableCourse' },
            { text: course.durationWeeks > 0 ? `${course.durationWeeks} weeks` : 'Not specified', style: 'tableText' },
            { text: getCourseFee(course, school), style: 'tableFee' },
            { text: cleanText(course.installmentPlan) || 'Not specified', style: 'tableText' },
          ]),
        ],
      },
      layout: {
        fillColor: (rowIndex) => (rowIndex === 0 ? primaryColor : rowIndex % 2 === 0 ? '#F3F6FA' : null),
        hLineColor: () => '#D8DEE8',
        vLineColor: () => '#D8DEE8',
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        paddingLeft: () => 8,
        paddingRight: () => 8,
        paddingTop: () => 8,
        paddingBottom: () => 8,
      },
    });
  }

  content.push(getStampSection(school, branding, generatedDate));
  return content;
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

export const generateCoursePdfBuffer = async ({ type, school, courses, branding = {} }) => {
  if (type !== 'brochure' && type !== 'fees') throw new Error('Unsupported course document type');
  if (!courses.length) throw new Error('At least one published course is required');

  const primaryColor = hexColor(school.primaryColor, '#162A45');
  const secondaryColor = hexColor(school.secondaryColor, '#2B4C7E');
  const generatedDate = new Date().toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const letterheadAvailable = Boolean(branding.letterhead);
  const definition = {
    pageSize: 'A4',
    pageMargins: [44, letterheadAvailable ? 190 : 42, 44, letterheadAvailable ? 86 : 56],
    defaultStyle: { font: 'Roboto', fontSize: 9, color: '#243247', lineHeight: 1.25 },
    info: {
      title: type === 'brochure' ? 'Course Brochure' : 'Course Fee Structure',
      author: school.name || school.shortName || 'School',
      subject: 'Current published courses and tuition fees',
    },
    styles: {
      schoolName: { fontSize: 16, bold: true, color: primaryColor },
      tagline: { fontSize: 9, italics: true, color: secondaryColor, margin: [0, 3, 0, 3] },
      contactLine: { fontSize: 8, color: '#596579' },
      documentTitle: { fontSize: 24, bold: true, color: primaryColor, margin: [0, 0, 0, 4] },
      introduction: { fontSize: 10, color: '#596579' },
      courseTitle: { fontSize: 13, bold: true, color: primaryColor },
      courseFee: { fontSize: 10, bold: true, color: secondaryColor },
      courseDetails: { fontSize: 8, color: '#596579' },
      bodyText: { fontSize: 9, color: '#243247' },
      paymentPlan: { fontSize: 8, bold: true, color: secondaryColor },
      listHeading: { fontSize: 8, bold: true, color: primaryColor, margin: [0, 5, 0, 2] },
      listText: { fontSize: 8, color: '#38465A' },
      tableHeader: { fontSize: 8, bold: true, color: '#FFFFFF' },
      tableCourse: { fontSize: 8, bold: true, color: primaryColor },
      tableText: { fontSize: 8, color: '#38465A' },
      tableFee: { fontSize: 8, bold: true, color: primaryColor },
      closingText: { fontSize: 8, color: '#596579' },
      footer: { fontSize: 7, color: '#6B7280' },
    },
    content: getDocumentContent(type, school, courses, branding, generatedDate, primaryColor),
    footer: (currentPage, pageCount) => ({
      columns: [
        { text: school.name || school.shortName || 'Course information' },
        { text: `${currentPage} / ${pageCount}`, alignment: 'right' },
      ],
      style: 'footer',
      margin: [44, 0, 44, 20],
    }),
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
  if (branding.letterhead?.type !== 'pdf') return buffer;

  try {
    return await mergePdfLetterhead(buffer, branding.letterhead.buffer);
  } catch (error) {
    logger.warn(
      { err: error instanceof Error ? error.message : 'Unknown PDF merge error' },
      'Unable to apply PDF letterhead to public course document',
    );
    return buffer;
  }
};

export const createPublicCoursePdf = async (type) => {
  const [school, courses] = await Promise.all([
    School.findOne()
      .select(
        'name shortName tagline description logoUrl logoLightUrl logoDarkUrl stampUrl letterheadUrl primaryColor secondaryColor email phone address currency showUsd exchangeRateUsdToKes',
      )
      .lean(),
    Course.find({ isPublished: true, isArchived: false })
      .select(
        'title shortDescription description durationWeeks feeCents feeUsdCents installmentPlan currency curriculum intakeMonths category level requirements outcomes',
      )
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  if (!school) throw ApiError.notFound('School profile is unavailable');
  if (!courses.length) throw ApiError.notFound('No published courses are available');

  const [logo, stamp, letterhead] = await Promise.all([
    loadBrandAsset(school.logoUrl || school.logoLightUrl || school.logoDarkUrl, 'logo'),
    loadBrandAsset(school.stampUrl, 'stamp'),
    loadBrandAsset(school.letterheadUrl, 'letterhead', true),
  ]);
  const branding = {
    logo: logo?.type === 'image' ? logo : null,
    stamp: stamp?.type === 'image' ? stamp : null,
    letterhead,
  };
  const buffer = await generateCoursePdfBuffer({ type, school, courses, branding });
  return {
    buffer,
    filename: type === 'brochure' ? 'course-brochure.pdf' : 'course-fee-structure.pdf',
  };
};
