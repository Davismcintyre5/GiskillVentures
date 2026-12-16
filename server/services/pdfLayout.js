// Shared layout constants and helpers for every generated Giskill PDF.
// Positions here match the files in giskill-certificate-kit (A4, 72 points = 1 inch).

export const BRAND_NAVY = '#162A47';
export const BRAND_GOLD = '#C8832B';
export const BODY_TEXT = '#334155';

// Printed under every signature. A school can override it with `school.directorName`.
export const DEFAULT_DIRECTOR_NAME = 'Francis Guto Arama';
export const getDirectorName = (school) =>
  (typeof school?.directorName === 'string' && school.directorName.trim()) || DEFAULT_DIRECTOR_NAME;

// Giskill letterhead (A4 portrait, 595 x 842 pt): the header ends at 170 pt and the
// footer band starts at 808 pt, so the clear writing area is x 57-538, y 193-743.
export const LETTERHEAD_MARGINS = [57, 193, 57, 99];
export const PLAIN_MARGINS = [50, 50, 50, 50];
// The page-number footer must sit above the footer band, not inside it.
export const LETTERHEAD_FOOTER_BOTTOM = 58;

// Largest size that fits inside maxWidth x maxHeight, keeping the image's shape.
export const fitImage = (asset, maxWidth, maxHeight) => {
  const width = Number(asset?.width);
  const height = Number(asset?.height);
  if (!(width > 0 && height > 0)) return null;
  const scale = Math.min(maxWidth / width, maxHeight / height);
  return { width: width * scale, height: height * scale };
};

// Image centred on centerX, with its bottom edge at `bottom` (both in points).
// Use this for the signature and stamp spots, which are drawn on the template.
export const placeImage = (asset, { centerX, bottom, maxWidth, maxHeight }) => {
  const size = fitImage(asset, maxWidth, maxHeight);
  if (!size) {
    return {
      image: asset.dataUri,
      fit: [maxWidth, maxHeight],
      absolutePosition: { x: centerX - maxWidth / 2, y: bottom - maxHeight },
    };
  }
  return {
    image: asset.dataUri,
    width: size.width,
    height: size.height,
    absolutePosition: { x: centerX - size.width / 2, y: bottom - size.height },
  };
};

// Shrinks a font so `text` fits one line of `maxWidth` points (Roboto averages about
// 0.52 em per character, 0.58 em when bold). Never goes below minSize.
export const fitFontSize = (text, maxWidth, baseSize, { minSize = 8, bold = false } = {}) => {
  const length = String(text ?? '').length || 1;
  const factor = bold ? 0.58 : 0.52;
  return Math.max(minSize, Math.min(baseSize, maxWidth / (length * factor)));
};

// One line of text in a fixed-width box at an exact spot on a template.
// (pdfmake ignores `width` on a plain text node, so the text sits in a one-column row.)
export const textInBox = (text, { x, y, width, alignment = 'left', fontSize = 11, bold = false, color = BRAND_NAVY }) => ({
  absolutePosition: { x, y },
  columns: [{ width, text: String(text ?? ''), alignment, fontSize, bold, color, noWrap: true }],
});

// Closing block for letters: signature (only when signing is allowed and enabled) and the
// school stamp. Kept together so it never splits across two pages.
export const buildSignOff = ({ salutation = 'Sincerely,', office = 'Admissions Office', directorName = DEFAULT_DIRECTOR_NAME, schoolName, signature, stamp }) => {
  const left = [{ text: salutation, fontSize: 10, color: BODY_TEXT, margin: [0, 0, 0, 5] }];
  if (signature) {
    left.push({ image: signature.dataUri, fit: [120, 40], margin: [0, 0, 0, 3] });
    left.push({ text: directorName, fontSize: 10, bold: true, color: '#1E293B' });
    left.push({ text: 'Director/Founder', fontSize: 10, color: BODY_TEXT });
  } else {
    left.push({ text: office, fontSize: 10, bold: true, color: '#1E293B' });
  }
  left.push({ text: schoolName, fontSize: 10, color: BODY_TEXT });

  return {
    unbreakable: true,
    columns: [
      { width: '*', stack: left },
      stamp
        ? { width: 100, image: stamp.dataUri, fit: [90, 90], alignment: 'right' }
        : { width: 100, text: '' },
    ],
  };
};
