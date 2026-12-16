import PdfPrinter from 'pdfmake';
import fontVfs from 'pdfmake/build/vfs_fonts.js';
import Payment from '../models/Payment.js';
import { PAYMENT_STATUS } from '../utils/constants.js';
import { formatMoney } from '../utils/money.js';
import { loadBrandAsset } from './brandAssetService.js';
import { loadDirectorSignature } from './documentSignatureService.js';
import { BRAND_NAVY, fitFontSize, placeImage, textInBox } from './pdfLayout.js';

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

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion'];
const CURRENCY_NAMES = {
  KES: 'Kenya Shillings',
  USD: 'US Dollars',
  GBP: 'Pounds',
  EUR: 'Euros',
};

const wordsBelowThousand = (value) => {
  const words = [];
  if (value >= 100) {
    words.push(ONES[Math.floor(value / 100)], 'hundred');
    value %= 100;
    if (value) words.push('and');
  }
  if (value >= 20) {
    const tens = TENS[Math.floor(value / 10)];
    const units = value % 10;
    words.push(units ? `${tens}-${ONES[units]}` : tens);
  } else if (value > 0) {
    words.push(ONES[value]);
  }
  return words.join(' ');
};

const integerToWords = (value) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('Receipt amount must be a non-negative safe integer');
  }
  if (value === 0) return ONES[0];

  const groups = [];
  let scale = 0;
  while (value > 0) {
    const group = value % 1000;
    if (group) {
      if (scale >= SCALES.length) throw new RangeError('Receipt amount is too large to spell out');
      groups.unshift(`${wordsBelowThousand(group)}${SCALES[scale] ? ` ${SCALES[scale]}` : ''}`);
    }
    value = Math.floor(value / 1000);
    scale += 1;
  }
  return groups.join(', ');
};

const amountInWords = (amountCents, currency) => {
  const roundedCents = Math.round(amountCents);
  const majorUnits = Math.floor(roundedCents / 100);
  const minorUnits = roundedCents % 100;
  const currencyName = CURRENCY_NAMES[currency] || currency;
  const minorName = minorUnits === 1 ? 'cent' : 'cents';
  const words = `${currencyName} ${integerToWords(majorUnits)}${
    minorUnits ? ` and ${integerToWords(minorUnits)} ${minorName}` : ''
  } only`;
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const getReceiptTotals = async (payment) => {
  const enrollmentFee = Number(payment.enrollment?.feeAtEnrollmentCents);
  const courseFee = Number(payment.course?.feeCents);
  const totalFeesCents = Number.isFinite(enrollmentFee) && enrollmentFee > 0
    ? enrollmentFee
    : Number.isFinite(courseFee) && courseFee > 0
      ? courseFee
      : 0;
  const traineeId = payment.trainee?._id || payment.trainee;
  const courseId = payment.course?._id || payment.course;
  const paidAt = payment.paidAt || payment.createdAt;

  if (!traineeId || !courseId) {
    return {
      totalFeesCents,
      amountPaidCents: payment.amountCents,
      balanceCents: Math.max(0, totalFeesCents - payment.amountCents),
    };
  }

  const match = {
    trainee: traineeId,
    course: courseId,
    status: PAYMENT_STATUS.COMPLETED,
  };
  if (paidAt) {
    match.$or = [
      { paidAt: { $lte: paidAt } },
      { paidAt: null, createdAt: { $lte: paidAt } },
    ];
  }
  const [paidTotals] = await Payment.aggregate([
    { $match: match },
    { $group: { _id: null, amountPaidCents: { $sum: '$amountCents' } } },
  ]);
  const amountPaidToDate = paidTotals?.amountPaidCents ?? payment.amountCents;

  return {
    totalFeesCents,
    amountPaidCents: payment.amountCents,
    balanceCents: Math.max(0, totalFeesCents - amountPaidToDate),
  };
};

// Where each value goes on giskill-receipt-template.png (A4 portrait, 595 x 842 pt).
// `line` is the y of the underline a value sits on; boxes are the three amount boxes.
const RECEIPT_LINES = {
  receiptNo: { x: 56.7, width: 221.1, line: 292.0 },
  date: { x: 317.5, width: 221.1, line: 292.0 },
  receivedFrom: { x: 56.7, width: 481.9, line: 340.1 },
  admissionNo: { x: 56.7, width: 221.1, line: 388.3 },
  paymentMethod: { x: 317.5, width: 221.1, line: 388.3 },
  course: { x: 56.7, width: 481.9, line: 436.5 },
  paymentFor: { x: 56.7, width: 221.1, line: 484.7 },
  reference: { x: 317.5, width: 221.1, line: 484.7 },
  amountWords: { x: 56.7, width: 481.9, line: 617.9 },
};
const RECEIPT_BOXES = {
  totalFees: { x: 57.4, width: 145.9, middle: 542.2 },
  amountPaid: { x: 225.4, width: 144.4, middle: 542.9 },
  balance: { x: 391.9, width: 145.9, middle: 542.2 },
};
// Signature spot on the template (62 x 22 mm, line at y = 708.6 pt). Receipts are signed only:
// there is no stamp on a receipt.
const RECEIPT_SIGNATURE = { centerX: 144.6, bottom: 706, maxWidth: 170, maxHeight: 58 };

const formatReceiptDate = (payment) =>
  new Date(payment.paidAt || payment.createdAt || new Date()).toLocaleDateString('en-KE', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

const lineValue = (text, key, { bold = false, size = 11 } = {}) => {
  const box = RECEIPT_LINES[key];
  const value = String(text ?? '');
  const fontSize = fitFontSize(value, box.width - 4, size, { minSize: 7.5, bold });
  // 11 pt text has a 12.9 pt line box; leave about 2.6 pt above the underline.
  return textInBox(value, {
    x: box.x + 2,
    y: box.line - fontSize * 1.17 - 2.6,
    width: box.width - 4,
    fontSize,
    bold,
  });
};

const boxValue = (text, key) => {
  const box = RECEIPT_BOXES[key];
  const value = String(text ?? '');
  const fontSize = fitFontSize(value, box.width - 12, 14, { minSize: 9, bold: true });
  return textInBox(value, {
    x: box.x + 6,
    y: box.middle - (fontSize * 1.17) / 2,
    width: box.width - 12,
    alignment: 'center',
    fontSize,
    bold: true,
  });
};

const generateTemplatedReceiptPdf = async ({ payment, template, directorSignature, currency, totals }) => {
  const { totalFeesCents, amountPaidCents, balanceCents } = totals;
  return renderPdf({
    pageSize: 'A4',
    pageMargins: 0,
    background: { image: template.dataUri, width: 595, height: 842 },
    defaultStyle: { font: 'Roboto', color: BRAND_NAVY },
    info: {
      title: `Receipt ${payment.receiptNo}`,
      author: 'Giskill Ventures',
      subject: `Payment receipt for ${payment.trainee?.name || 'trainee'}`,
    },
    content: [
      lineValue(payment.receiptNo, 'receiptNo', { bold: true }),
      lineValue(formatReceiptDate(payment), 'date'),
      lineValue(payment.trainee?.name, 'receivedFrom', { bold: true }),
      lineValue(payment.trainee?.admissionNumber, 'admissionNo'),
      lineValue(payment.method?.name || payment.methodCode, 'paymentMethod'),
      lineValue(payment.course?.title || 'General Payment', 'course', { bold: true }),
      lineValue(payment.description || payment.purpose || 'Tuition fee', 'paymentFor'),
      lineValue(payment.reference || 'N/A', 'reference'),
      lineValue(amountInWords(amountPaidCents, currency), 'amountWords', { size: 10.5 }),
      boxValue(formatMoney(totalFeesCents, currency), 'totalFees'),
      boxValue(formatMoney(amountPaidCents, currency), 'amountPaid'),
      boxValue(formatMoney(balanceCents, currency), 'balance'),
      // Signature only when automatic signing is allowed for receipts (see loadDirectorSignature).
      ...(directorSignature ? [placeImage(directorSignature, RECEIPT_SIGNATURE)] : []),
    ],
  });
};

export const generateReceiptPdf = async ({ school, payment }) => {
  const primaryColor = school?.primaryColor || BRAND_NAVY;
  const currency = payment.currency || school?.currency || 'KES';
  const totals = await getReceiptTotals(payment);
  const { totalFeesCents, amountPaidCents, balanceCents } = totals;
  const generatedDate = formatReceiptDate(payment);
  let template = null;
  if (school?.receiptTemplateUrl) {
    template = await loadBrandAsset(school.receiptTemplateUrl, 'receipt template', false, 'receipt');
    if (!template || template.type !== 'image') {
      throw new Error('Configured receipt template could not be loaded');
    }
  }
  const directorSignature = await loadDirectorSignature(school, 'receipt');

  if (template) {
    return generateTemplatedReceiptPdf({ payment, template, directorSignature, currency, totals });
  }

  // No template configured: plain A5 receipt (signature only, no stamp).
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
        widths: ['*', '*', '*'],
        body: [
          [
            { text: 'TOTAL FEES', style: 'amountLabel' },
            { text: 'AMOUNT PAID', style: 'amountLabel' },
            { text: 'BALANCE', style: 'amountLabel' },
          ],
          [
            { text: formatMoney(totalFeesCents, currency), style: 'amountValue', color: primaryColor },
            { text: formatMoney(amountPaidCents, currency), style: 'amountValue', color: primaryColor },
            { text: formatMoney(balanceCents, currency), style: 'amountValue', color: primaryColor },
          ],
        ],
      },
      layout: {
        hLineWidth: () => 1, vLineWidth: () => 1,
        hLineColor: () => '#D8DEE8', vLineColor: () => '#D8DEE8',
      },
      margin: [0, 0, 0, 12],
    },

    {
      text: [
        { text: 'Amount in Words (Paid Amount): ', bold: true },
        { text: amountInWords(amountPaidCents, currency) },
      ],
      fontSize: 9,
      margin: [0, 0, 0, 18],
    },

    ...(directorSignature ? [{
      columns: [
        { width: '*', text: '' },
        {
          width: 120,
          stack: [
            { image: directorSignature.dataUri, fit: [110, 38], alignment: 'center' },
            { text: 'Director/Founder', fontSize: 8, alignment: 'center', color: '#64748B' },
          ],
        },
      ],
      margin: [0, 0, 0, 12],
    }] : []),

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
      amountValue: { fontSize: 11, bold: true, alignment: 'center' },
      footerText: { fontSize: 10, italics: true },
      footerSub: { fontSize: 8, color: '#94A3B8' },
    },
  };

  return renderPdf(definition);
};