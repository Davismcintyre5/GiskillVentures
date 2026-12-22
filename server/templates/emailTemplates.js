const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const stripHtml = (html = '') =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const fontStack = `'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif`;

const renderShell = ({
  brand,
  title,
  preheader = '',
  bodyHtml,
  ctaLabel,
  ctaUrl,
  infoBox = '',
  footNote = '',
}) => {
  const primary = brand.primaryColor || '#162A45';
  const secondary = brand.secondaryColor || '#2B4C7E';
  const accent = brand.accentColor || '#D97706';
  const logo = brand.logoUrl || '';
  const brandName = brand.name || '';
  const contactEmail = brand.email || brand.fromEmail || '';
  const contactPhone = brand.phone || '';
  const domain = brand.domain || '';
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light only" />
    <title>${escapeHtml(title)}</title>
    <style>
      @media (max-width: 620px) {
        .container { width: 100% !important; }
        .px { padding-left: 20px !important; padding-right: 20px !important; }
        .h1 { font-size: 20px !important; line-height: 1.3 !important; }
        .btn a { display: block !important; width: 100% !important; text-align: center !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#eef2f7;font-family:${fontStack};color:#0f172a;-webkit-font-smoothing:antialiased;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
      ${escapeHtml(preheader)}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef2f7;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(15,23,42,0.08);">
            <tr>
              <td style="background:${primary};padding:22px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" valign="middle">
                      ${
                        logo
                          ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(brandName)}" height="36" style="display:block;height:36px;border:0;outline:none;text-decoration:none;" />`
                          : `<span style="display:inline-block;font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">${escapeHtml(brandName)}</span>`
                      }
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:${accent};">${escapeHtml(brand.shortName || '')}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:32px 28px 8px 28px;">
                <h1 class="h1" style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:${primary};">
                  ${escapeHtml(title)}
                </h1>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:8px 28px 8px 28px;font-size:15px;line-height:1.65;color:#1e293b;">
                ${bodyHtml}
              </td>
            </tr>
            ${
              infoBox
                ? `<tr>
                    <td class="px" style="padding:8px 28px 8px 28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border-left:4px solid ${accent};border-radius:6px;">
                        <tr>
                          <td style="padding:14px 16px;font-size:14px;line-height:1.6;color:#334155;">
                            ${infoBox}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>`
                : ''
            }
            ${
              ctaLabel && ctaUrl
                ? `<tr>
                    <td class="px btn" style="padding:18px 28px 28px 28px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td align="center" style="background:${accent};border-radius:8px;">
                            <a href="${escapeHtml(ctaUrl)}" target="_blank"
                               style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                              ${escapeHtml(ctaLabel)}
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>`
                : '<tr><td style="padding:0 0 24px 0;"></td></tr>'
            }
            ${footNote ? `<tr><td class="px" style="padding:0 28px 24px 28px;font-size:13px;line-height:1.6;color:#64748b;">${footNote}</td></tr>` : ''}
            <tr>
              <td style="background:${secondary};padding:22px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="font-size:14px;font-weight:600;color:#ffffff;padding-bottom:6px;">
                      ${escapeHtml(brandName)}
                    </td>
                  </tr>
                  <tr>
                    <td style="font-size:13px;line-height:1.6;color:#cbd5e1;">
                      ${contactEmail ? `<a href="mailto:${escapeHtml(contactEmail)}" style="color:#cbd5e1;text-decoration:none;">${escapeHtml(contactEmail)}</a>` : ''}
                      ${contactEmail && contactPhone ? ' &nbsp;·&nbsp; ' : ''}
                      ${contactPhone ? `<a href="tel:${escapeHtml(contactPhone.replace(/\s+/g, ''))}" style="color:#cbd5e1;text-decoration:none;">${escapeHtml(contactPhone)}</a>` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td style="font-size:12px;line-height:1.6;color:#94a3b8;padding-top:8px;">
                      © ${year} ${escapeHtml(brandName)}${domain ? ` · <a href="https://${escapeHtml(domain)}" style="color:#94a3b8;text-decoration:none;">${escapeHtml(domain)}</a>` : ''}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

const build = ({ brand, title, preheader, bodyHtml, ctaLabel, ctaUrl, infoBox, footNote }) => ({
  subject: title,
  htmlBody: renderShell({ brand, title, preheader, bodyHtml, ctaLabel, ctaUrl, infoBox, footNote }),
  textBody: stripHtml(`${title}. ${bodyHtml} ${infoBox || ''} ${footNote || ''}`),
});

const p = (text, style = '') => `<p style="margin:0 0 14px 0;${style}">${text}</p>`;
const strong = (t) => `<strong style="color:#0f172a;">${escapeHtml(t)}</strong>`;
const kv = (label, value) => `<div style="margin:0 0 6px 0;"><span style="color:#64748b;">${escapeHtml(label)}:</span> <strong style="color:#0f172a;">${escapeHtml(value)}</strong></div>`;
const formattedText = (value) => escapeHtml(value).replace(/\r?\n/g, '<br />');
const fileLinks = (files = []) => files
  .map(({ url, filename }) => `<div style="margin:0 0 8px 0;"><a href="${escapeHtml(url)}">${escapeHtml(filename)}</a></div>`)
  .join('');
const linkedFileList = (files = []) => (files.length ? p(fileLinks(files)) : '');
const appLink = (brand, path = '') =>
  `${(brand.appUrl || `https://${brand.domain}`).replace(/\/+$/, '')}${path}`;

/* ─── APPLICANT / ADMISSION (7) ─────────────────────────────────── */

export const applicationReceived = ({ brand, name, courseName }) =>
  build({
    brand,
    title: 'Application received',
    preheader: 'We received your application.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`We received your application${courseName ? ` for ${strong(courseName)}` : ''}. Our team will review it and get back to you shortly.`) +
      p(`You don't need to do anything right now.`),
    ctaLabel: 'Visit our website',
    ctaUrl: appLink(brand),
  });

export const adminApplicationSubmitted = ({ brand, name, email, phone, courseName, message }) =>
  build({
    brand,
    title: 'New online application',
    preheader: `${name} submitted an online application.`,
    bodyHtml: p('A new application was submitted through the website.'),
    infoBox:
    kv('Applicant', name) +
    kv('Email', email) +
    kv('Phone', phone) +
    (courseName ? kv('Course', courseName) : '') +
    (message ? kv('Message', String(message).slice(0, 1000)) : ''),
  });

export const applicationAccepted = ({ brand, name, courseName }) =>
  build({
    brand,
    title: 'Application accepted',
    preheader: 'Good news about your application.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Great news — your application${courseName ? ` for ${strong(courseName)}` : ''} was accepted.`) +
      p(`Check your email for admission details and next steps.`),
  });

export const applicationRejected = ({ brand, name }) =>
  build({
    brand,
    title: 'Application update',
    preheader: 'An update on your application.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Thank you for applying to ${strong(brand.name)}. Unfortunately, we're unable to offer you a place at this time.`) +
      p(`We wish you the best in your next steps.`),
  });

export const offerLetter = ({ brand, name, courseName, referenceNumber, downloadUrl, admitUrl }) =>
  build({
    brand,
    title: 'Letter of Offer',
    preheader: `Your offer for ${courseName} is ready.`,
    bodyHtml:
      p(`Dear ${escapeHtml(name)},`) +
      p(`Following your application, we are pleased to offer you provisional admission to ${strong(courseName)}.`) +
      p(`Your official Letter of Offer is now available for download. You will need the Reference Number below to access it.`) +
      p(`To secure your spot, you can pay the required deposit online by clicking the "Admit Online" button below.`),
    infoBox: kv('Reference Number', referenceNumber),
    ctaLabel: 'Admit Online Now', // Changed primary CTA to Admit
    ctaUrl: admitUrl,
    footNote: `Need to download the offer letter first? <a href="${escapeHtml(downloadUrl)}" style="color:#D97706;text-decoration:underline;">Click here to download the PDF</a>.`,
  });

export const admissionLetter = ({ brand, name, admissionNumber, courseName, admissionLetterUrl }) =>
  build({
    brand,
    title: 'Your admission letter',
    preheader: `Your admission number is ${admissionNumber}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`You have been admitted to ${strong(courseName)}.`) +
      p(`Your admission letter is ready. Open the app to download it.`) +
      p(`Keep your admission number safe — you'll need it to register on the trainee portal.`),
    infoBox: kv('Admission number', admissionNumber),
    ctaLabel: 'Open admission letter',
    ctaUrl: admissionLetterUrl,
  });

export const portalRegistrationReminder = ({ brand, name, admissionNumber, registerUrl }) =>
  build({
    brand,
    title: 'Complete your portal registration',
    preheader: 'Use your admission number to create your portal account.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your admission number is ready. Use it to create your trainee portal account and start learning.`),
    infoBox: kv('Admission number', admissionNumber),
    ctaLabel: 'Register now',
    ctaUrl: registerUrl,
  });

export const welcomeToPortal = ({ brand, name, loginUrl }) =>
  build({
    brand,
    title: 'Welcome to the portal',
    preheader: 'Your portal account is ready.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your trainee portal account is ready. Log in to view your courses and start learning.`),
    ctaLabel: 'Log in',
    ctaUrl: loginUrl,
  });

/* ─── PAYMENT (6) ───────────────────────────────────────────────── */

export const paymentReceipt = ({ brand, name, amountFormatted, receiptNo }) =>
  build({
    brand,
    title: 'Payment receipt',
    preheader: `Payment of ${amountFormatted} received.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`We received your payment of ${strong(amountFormatted)}. Thank you.`) +
      p(`Log in to the trainee app to view and download your receipt.`),
    infoBox:
      kv('Receipt Number', receiptNo) +
      kv('Amount Paid', amountFormatted),
    ctaLabel: 'Open payments',
    ctaUrl: appLink(brand, '/trainee/payments'),
  });

export const serviceRequestPaymentReceived = ({ brand, name, serviceName, reference, amountFormatted, statusUrl }) =>
  build({
    brand,
    title: 'Service request received',
    preheader: `Payment for ${serviceName} is confirmed.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your payment for ${strong(serviceName)} is confirmed. Our team will review and assign your request.`),
    infoBox: kv('Request reference', reference) + kv('Amount paid', amountFormatted),
    ctaLabel: 'Track your request',
    ctaUrl: statusUrl,
  });

export const serviceRequestDelivered = ({
  brand,
  name,
  serviceName,
  reference,
  statusUrl,
  message = '',
  deliverableUrl = '',
  attachments = [],
}) =>
  build({
    brand,
    title: 'Your service is ready',
    preheader: `${serviceName} is complete.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your ${strong(serviceName)} request has been reviewed and completed.`) +
      (message ? p(formattedText(message)) : '') +
      (deliverableUrl ? p(`<a href="${escapeHtml(deliverableUrl)}">Open deliverable link</a>`) : '') +
      linkedFileList(attachments) +
      p('Open your request status page to view the delivered work.'),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'View completed service',
    ctaUrl: statusUrl,
  });

export const adminServiceRequestReceived = ({
  brand,
  name,
  email,
  phone,
  country,
  serviceName,
  reference,
  amountFormatted,
  requestUrl,
  adminUrl,
  details,
  attachments = [],
}) =>
  build({
    brand,
    title: 'New service request',
    preheader: `${serviceName} is ready for admin review.`,
    bodyHtml:
      p('A new service request is waiting for assignment. Payment will be requested after assignment.') +
      p(`Requester: ${strong(name)} (${escapeHtml(email)})`) +
      p(`Phone: ${escapeHtml(phone || 'Not provided')} · Country: ${escapeHtml(country)}`) +
      p(`Service: ${strong(serviceName)}`) +
      p(formattedText(details)) +
      (requestUrl ? p(`<a href="${escapeHtml(requestUrl)}">Open requester’s reference link</a>`) : '') +
      linkedFileList(attachments),
    infoBox: kv('Request reference', reference) + kv('Amount due', amountFormatted),
    ctaLabel: 'Review service requests',
    ctaUrl: adminUrl,
  });

export const serviceRequestPaymentRequested = ({
  brand,
  name,
  serviceName,
  reference,
  amountFormatted,
  statusUrl,
  assignedName = '',
  assignedEmail = '',
  assignedPhone = '',
}) =>
  build({
    brand,
    title: 'Payment required for your service request',
    preheader: `${serviceName} has been assigned and payment is now required.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your ${strong(serviceName)} request has been assigned. Work can begin, but payment is required before the completed work can be delivered.`) +
      (assignedName
        ? p(`Assigned assistant: ${strong(assignedName)} · ${escapeHtml(assignedEmail)} · ${escapeHtml(assignedPhone || 'Phone not provided')}`)
        : '') +
      p('Open the request tracking page to pay securely.'),
    infoBox: kv('Request reference', reference) + kv('Amount due', amountFormatted),
    ctaLabel: 'Pay for this request',
    ctaUrl: statusUrl,
  });

export const serviceRequestAssigned = ({
  brand,
  name,
  serviceName,
  reference,
  amountFormatted,
  pricingType,
  hourlyRateFormatted,
  estimatedHours,
  requesterName,
  requesterEmail,
  requesterPhone,
  requesterCountry,
  details,
  requestUrl,
  requestAttachments = [],
  workUrl,
}) =>
  build({
    brand,
    title: 'Service request assigned to you',
    preheader: `${serviceName} is ready for you to work on.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`A service request for ${strong(serviceName)} has been assigned to you.`) +
      p(`Requester: ${strong(requesterName)} (${escapeHtml(requesterEmail)})`) +
      p(`Phone: ${escapeHtml(requesterPhone || 'Not provided')} · Country: ${escapeHtml(requesterCountry)}`) +
      p(formattedText(details)) +
      (requestUrl ? p(`<a href="${escapeHtml(requestUrl)}">Open requester’s reference link</a>`) : '') +
      linkedFileList(requestAttachments),
    infoBox:
      kv('Request reference', reference) +
      kv('Amount due', amountFormatted) +
      (pricingType === 'hourly'
        ? kv('Hourly estimate', `${hourlyRateFormatted} × ${estimatedHours} hours`)
        : ''),
    ctaLabel: 'Open assigned requests',
    ctaUrl: workUrl,
  });

export const serviceRequestMeetingRequested = ({
  brand,
  name,
  serviceName,
  reference,
  requestLabel,
  customerName,
  customerEmail,
  customerPhone,
  customerCountry,
  details,
  workUrl,
}) =>
  build({
    brand,
    title: `${requestLabel === 'live session' ? 'Live session' : 'Physical meetup'} requested`,
    preheader: `${customerName} requested a ${requestLabel} for ${serviceName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`${strong(customerName)} requested a ${escapeHtml(requestLabel)} for ${strong(serviceName)}.`) +
      p(`Customer: ${escapeHtml(customerEmail)} · ${escapeHtml(customerPhone || 'Phone not provided')} · ${escapeHtml(customerCountry)}`) +
      p(formattedText(details)),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'Open assigned work',
    ctaUrl: workUrl,
  });

export const adminServiceRequestMeetingRequested = ({
  brand,
  serviceName,
  reference,
  requestLabel,
  customerName,
  customerEmail,
  customerPhone,
  customerCountry,
  workerName,
  workerEmail,
  workerPhone,
  adminUrl,
}) =>
  build({
    brand,
    title: `${requestLabel === 'live session' ? 'Live session' : 'Physical meetup'} requested`,
    preheader: `${customerName} requested a ${requestLabel} for ${serviceName}.`,
    bodyHtml:
      p(`Customer ${strong(customerName)} requested a ${escapeHtml(requestLabel)}.`) +
      p(`Customer contact: ${escapeHtml(customerEmail)} · ${escapeHtml(customerPhone || 'Phone not provided')} · ${escapeHtml(customerCountry)}`) +
      p(`Assigned person: ${strong(workerName)} · ${escapeHtml(workerEmail)} · ${escapeHtml(workerPhone || 'Phone not provided')}`),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'Review service request',
    ctaUrl: adminUrl,
  });

export const adminServiceWorkSubmitted = ({
  brand,
  serviceName,
  reference,
  amountFormatted,
  requesterName,
  requesterEmail,
  details,
  requestUrl,
  requestAttachments = [],
  requesterMessage,
  deliverableUrl,
  deliverableAttachments = [],
  reviewUrl,
}) =>
  build({
    brand,
    title: 'Service work awaiting review',
    preheader: `Work for ${serviceName} has been submitted.`,
    bodyHtml:
      p(`Assigned staff submitted work for ${strong(serviceName)}. Review it and approve delivery or request revisions.`) +
      p(`Requester: ${strong(requesterName)} (${escapeHtml(requesterEmail)})`) +
      p(escapeHtml(details)) +
      (requestUrl ? p(`<a href="${escapeHtml(requestUrl)}">Open requester’s reference link</a>`) : '') +
      linkedFileList(requestAttachments) +
      (requesterMessage ? p(formattedText(requesterMessage)) : '') +
      (deliverableUrl ? p(`<a href="${escapeHtml(deliverableUrl)}">Open submitted deliverable link</a>`) : '') +
      linkedFileList(deliverableAttachments),
    infoBox: kv('Request reference', reference) + kv('Amount paid', amountFormatted),
    ctaLabel: 'Review submitted work',
    ctaUrl: reviewUrl,
  });

export const adminServiceRequestFeedback = ({
  brand,
  serviceName,
  reference,
  feedbackType,
  message,
  attachments = [],
  reviewUrl,
}) =>
  build({
    brand,
    title: 'Customer feedback needs review',
    preheader: `${feedbackType} received for ${serviceName}.`,
    bodyHtml:
      p(`The customer submitted a ${strong(feedbackType)} for ${strong(serviceName)}.`) +
      p(formattedText(message)) +
      linkedFileList(attachments),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'Review customer feedback',
    ctaUrl: reviewUrl,
  });

export const serviceRequestRedoAssigned = ({ brand, name, serviceName, reference, feedbackMessage, workUrl }) =>
  build({
    brand,
    title: 'Service redo assigned to you',
    preheader: `A redo for ${serviceName} is ready for work.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The admin approved a redo for ${strong(serviceName)}.`) +
      p(formattedText(feedbackMessage)),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'Open assigned requests',
    ctaUrl: workUrl,
  });

export const serviceRequestRevisionRequested = ({ brand, name, serviceName, reference, message, workUrl }) =>
  build({
    brand,
    title: 'Changes requested on service work',
    preheader: `Admin requested changes to ${serviceName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Admin reviewed your submission for ${strong(serviceName)} and requested changes.`) +
      p(formattedText(message)),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'Open assigned requests',
    ctaUrl: workUrl,
  });

export const serviceRequestFeedbackReviewed = ({
  brand,
  name,
  serviceName,
  reference,
  feedbackType,
  status,
  adminResponse,
  statusUrl,
}) =>
  build({
    brand,
    title: 'Update on your service feedback',
    preheader: `Your ${feedbackType} for ${serviceName} has been reviewed.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Our team reviewed your ${escapeHtml(feedbackType)} for ${strong(serviceName)}.`) +
      p(`Status: ${strong(status.replaceAll('_', ' '))}`) +
      (adminResponse ? p(formattedText(adminResponse)) : ''),
    infoBox: kv('Request reference', reference),
    ctaLabel: 'View request update',
    ctaUrl: statusUrl,
  });

export const adminOnlineAdmissionCompleted = ({
  brand,
  name,
  email,
  phone,
  admissionNumber,
  courseName,
  amountFormatted,
  receiptNo,
  mpesaReceiptNo,
}) =>
  build({
    brand,
    title: 'Online admission payment received',
    preheader: `${name} paid the admission deposit and was admitted online.`,
    bodyHtml: p('An applicant paid the admission deposit and was admitted online.'),
    infoBox:
      kv('Trainee', name) +
      kv('Email', email) +
      kv('Phone', phone) +
      kv('Admission Number', admissionNumber) +
      kv('Course', courseName) +
      kv('Amount Paid', amountFormatted) +
      kv('Receipt Number', receiptNo) +
      (mpesaReceiptNo ? kv('M-Pesa Receipt', mpesaReceiptNo) : ''),
  });

export const adminPaymentRecorded = ({
  brand,
  traineeName,
  admissionNumber,
  courseName,
  amountFormatted,
  receiptNo,
  paymentMethod,
  reference,
}) =>
  build({
    brand,
    title: 'Payment recorded',
    preheader: `A payment of ${amountFormatted} was recorded for ${traineeName}.`,
    bodyHtml: p('A trainee payment has been recorded.'),
    infoBox:
    kv('Trainee', traineeName) +
    (admissionNumber ? kv('Admission Number', admissionNumber) : '') +
    kv('Course', courseName) +
    kv('Amount Paid', amountFormatted) +
    kv('Receipt Number', receiptNo) +
    kv('Payment Method', paymentMethod) +
    (reference ? kv('Reference', reference) : ''),
  });

export const sponsorshipSubmitted = ({
  brand,
  name,
  packageTitle,
  reference,
  amountFormatted,
  paymentProvider,
}) =>
  build({
    brand,
    title: 'Sponsorship submitted',
    preheader: `Thank you for choosing ${packageTitle}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Thank you for submitting a sponsorship for ${strong(packageTitle)}.`) +
      p('Complete the selected payment process, or keep the reference below for your records.'),
    infoBox:
      kv('Sponsorship reference', reference) +
      kv('Amount', amountFormatted) +
      kv('Payment method', paymentProvider),
  });

export const adminSponsorshipSubmitted = ({
  brand,
  name,
  email,
  phone,
  country,
  packageTitle,
  reference,
  amountFormatted,
  paymentProvider,
  notes,
  adminUrl,
}) =>
  build({
    brand,
    title: 'New sponsorship submission',
    preheader: `${name} submitted a scholarship sponsorship.`,
    bodyHtml: p('A public sponsorship submission has been received.'),
    infoBox:
      kv('Sponsor', name) +
      kv('Email', email) +
      (phone ? kv('Phone', phone) : '') +
      kv('Country', country) +
      kv('Package', packageTitle) +
      kv('Amount', amountFormatted) +
      kv('Payment method', paymentProvider) +
      kv('Reference', reference) +
      (notes ? kv('Notes', notes) : ''),
    ctaLabel: 'View sponsorship',
    ctaUrl: adminUrl,
  });

export const sponsorshipPaymentReceived = ({
  brand,
  name,
  packageTitle,
  reference,
  amountFormatted,
  receipt,
}) =>
  build({
    brand,
    title: 'Sponsorship payment confirmed',
    preheader: `Your sponsorship payment of ${amountFormatted} was confirmed.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`We have confirmed your payment for ${strong(packageTitle)}. Thank you for supporting a learner.`) +
      p('Our team will review the allocation and share updates on learner support.'),
    infoBox:
      kv('Sponsorship reference', reference) +
      kv('Amount paid', amountFormatted) +
      (receipt ? kv('Payment receipt', receipt) : ''),
  });

export const adminSponsorshipPaymentReceived = ({
  brand,
  name,
  email,
  phone,
  country,
  packageTitle,
  reference,
  amountFormatted,
  paymentProvider,
  receipt,
  notes,
  adminUrl,
}) =>
  build({
    brand,
    title: 'Sponsorship payment received',
    preheader: `${name} paid ${amountFormatted} for ${packageTitle}.`,
    bodyHtml: p('A public sponsorship payment has been confirmed.'),
    infoBox:
      kv('Sponsor', name) +
      kv('Email', email) +
      (phone ? kv('Phone', phone) : '') +
      kv('Country', country) +
      kv('Package', packageTitle) +
      kv('Amount paid', amountFormatted) +
      kv('Payment method', paymentProvider) +
      kv('Reference', reference) +
      (receipt ? kv('Payment receipt', receipt) : '') +
      (notes ? kv('Notes', notes) : ''),
    ctaLabel: 'View sponsorship',
    ctaUrl: adminUrl,
  });

export const paymentOverdue = ({ brand, name, balanceFormatted, dueDateFormatted }) =>
  build({
    brand,
    title: 'Payment overdue',
    preheader: `Your balance of ${balanceFormatted} is overdue.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your balance of ${strong(balanceFormatted)} was due on ${strong(dueDateFormatted)}.`) +
      p(`Please settle it to avoid interruption to your learning.`),
    infoBox: kv('Amount due', balanceFormatted) + kv('Due date', dueDateFormatted),
  });

export const instalmentDueSoon = ({ brand, name, amountFormatted, dueDateFormatted }) =>
  build({
    brand,
    title: 'Instalment due soon',
    preheader: `Instalment of ${amountFormatted} due on ${dueDateFormatted}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your next instalment is due soon.`),
    infoBox: kv('Amount', amountFormatted) + kv('Due date', dueDateFormatted),
  });

export const paymentVoided = ({ brand, name, amountFormatted, receiptNo, reason }) =>
  build({
    brand,
    title: 'Payment voided',
    preheader: `Receipt ${receiptNo} has been voided.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Payment ${strong(receiptNo)} (${strong(amountFormatted)}) has been voided.`) +
      (reason ? p(`Reason: ${escapeHtml(reason)}`) : ''),
  });

export const feeStructureUpdated = ({ brand, name, pdfUrl }) =>
  build({
    brand,
    title: 'Fee structure updated',
    preheader: 'The latest fee structure is available.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The fee structure has been updated. Download the latest version below.`),
    ctaLabel: 'Download fee structure',
    ctaUrl: pdfUrl,
  });

export const balanceCleared = ({ brand, name }) =>
  build({
    brand,
    title: 'Balance cleared',
    preheader: 'Your account balance is now fully cleared.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your account balance is now fully cleared. Thank you for staying current!`),
  });

/* ─── ACADEMIC (5) ──────────────────────────────────────────────── */

export const enrollmentConfirmed = ({ brand, name, courseName, loginUrl }) =>
  build({
    brand,
    title: 'Enrollment confirmed',
    preheader: `You are now enrolled in ${courseName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`You are now enrolled in ${strong(courseName)}.`) +
      p(`Log in to start learning.`),
    ctaLabel: 'Go to course',
    ctaUrl: loginUrl,
  });

export const assessmentResult = ({ brand, name, courseName, score, maxScore, passed, feedback }) =>
  build({
    brand,
    title: 'Assessment result',
    preheader: `Your assessment for ${courseName} is complete.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your assessment for ${strong(courseName)} is complete.`) +
      p(`Score: ${strong(`${score} / ${maxScore}`)} — ${strong(passed ? 'Passed' : 'Not yet competent')}`),
    infoBox: feedback
      ? `<div style="color:#334155;"><span style="color:#64748b;">Feedback:</span> ${escapeHtml(feedback)}</div>`
      : '',
  });

export const courseCompleted = ({ brand, name, courseName }) =>
  build({
    brand,
    title: 'Course completed — certificate under review',
    preheader: `Congratulations on completing ${courseName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Congratulations — you completed ${strong(courseName)}!`) +
      p(`Your certificate is ready for admin review and will be available in your trainee portal after approval.`) +
      p(`Please make sure all course fees and payments are complete.`),
    ctaLabel: 'Review your payments',
    ctaUrl: appLink(brand, '/trainee/payments'),
  });

export const certificateIssued = ({ brand, name, courseName, certificateNo }) =>
  build({
    brand,
    title: 'Certificate issued',
    preheader: `Your certificate for ${courseName} is ready.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your certificate for ${strong(courseName)} is ready.`) +
      p(`Log in to your trainee portal to download it. Share it with clients and employers — each certificate has a verifiable ID.`),
    infoBox: kv('Certificate number', certificateNo),
    ctaLabel: 'Open trainee portal',
    ctaUrl: appLink(brand, '/trainee/certificates'),
  });

export const transcript = ({ brand, name, pdfUrl }) =>
  build({
    brand,
    title: 'Your transcript',
    preheader: 'Your transcript is available for download.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your transcript is available for download below.`),
    ctaLabel: 'Download transcript',
    ctaUrl: pdfUrl,
  });

/* ─── ONLINE TRAINING (6) ───────────────────────────────────────── */

export const liveSessionScheduled = ({
  brand,
  name,
  courseName,
  sessionTitle,
  description,
  scheduledAtFormatted,
  durationMinutes,
  joinUrl,
}) =>
  build({
    brand,
    title: 'Live session scheduled',
    preheader: `${sessionTitle || courseName} on ${scheduledAtFormatted}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`${strong(sessionTitle || 'Live session')} for ${strong(courseName)} is scheduled for ${strong(scheduledAtFormatted)}.`) +
      p(`Duration: ${strong(`${durationMinutes} minutes`)}`) +
      (description ? p(escapeHtml(description)) : ''),
    ctaLabel: 'View session',
    ctaUrl: joinUrl,
  });

export const liveSessionReminder = ({
  brand,
  name,
  courseName,
  sessionTitle,
  description,
  scheduledAtFormatted,
  durationMinutes,
  reminderLabel = 'Your live session is coming up',
  joinUrl,
}) =>
  build({
    brand,
    title: reminderLabel,
    preheader: `${sessionTitle || courseName} starts at ${scheduledAtFormatted}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`${strong(sessionTitle || 'Live session')} for ${strong(courseName)} starts at ${strong(scheduledAtFormatted)}.`) +
      p(`Duration: ${strong(`${durationMinutes} minutes`)}`) +
      (description ? p(escapeHtml(description)) : ''),
    ctaLabel: 'Join session',
    ctaUrl: joinUrl,
  });

export const liveSessionStarted = ({ brand, name, courseName, sessionTitle, joinUrl }) =>
  build({
    brand,
    title: 'Your live session is starting now',
    preheader: `${sessionTitle || courseName} has started.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`${strong(sessionTitle || 'Your live session')} for ${strong(courseName)} is live now. Join Giskill Ventures.`),
    ctaLabel: 'Join live session',
    ctaUrl: joinUrl,
  });

export const liveSessionCancelled = ({ brand, name, courseName, scheduledAtFormatted, reason }) =>
  build({
    brand,
    title: 'Live session cancelled',
    preheader: `Live session on ${scheduledAtFormatted} was cancelled.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The live session for ${strong(courseName)} on ${strong(scheduledAtFormatted)} has been cancelled.`) +
      (reason ? p(`Reason: ${escapeHtml(reason)}`) : ''),
  });

export const newMaterialUploaded = ({ brand, name, courseName, lessonTitle, loginUrl }) =>
  build({
    brand,
    title: 'New material uploaded',
    preheader: `New lesson: ${lessonTitle}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`New material ${strong(lessonTitle)} was added to ${strong(courseName)}.`),
    ctaLabel: 'View lesson',
    ctaUrl: loginUrl,
  });

export const assignmentDueSoon = ({ brand, name, courseName, assignmentTitle, dueAtFormatted }) =>
  build({
    brand,
    title: 'Assignment due soon',
    preheader: `Assignment ${assignmentTitle} due ${dueAtFormatted}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Assignment ${strong(assignmentTitle)} for ${strong(courseName)} is due on ${strong(dueAtFormatted)}.`),
    infoBox: kv('Due', dueAtFormatted),
  });

export const submissionGraded = ({ brand, name, courseName, assignmentTitle, grade, feedback }) =>
  build({
    brand,
    title: 'Submission graded',
    preheader: `Your submission for ${assignmentTitle} was graded.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your submission for ${strong(assignmentTitle)} (${strong(courseName)}) has been graded.`) +
      p(`Grade: ${strong(String(grade))}`),
    infoBox: feedback
      ? `<div style="color:#334155;"><span style="color:#64748b;">Feedback:</span> ${escapeHtml(feedback)}</div>`
      : '',
  });

/* ─── ACCOUNT & SECURITY (5) ────────────────────────────────────── */

export const welcomeNewUser = ({ brand, name, email, tempPassword, loginUrl, mustReset }) =>
  build({
    brand,
    title: 'Welcome',
    preheader: 'Your account is ready.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your account has been created.`) +
      p(`Use the credentials below to log in.${mustReset ? ' You will be asked to change your password on first login.' : ''}`),
    infoBox: kv('Email', email) + kv('Temporary password', tempPassword),
    ctaLabel: 'Log in',
    ctaUrl: loginUrl,
    footNote: `<span style="color:#b91c1c;">For your security, change this password immediately after logging in.</span>`,
  });

export const passwordResetLink = ({ brand, name, resetUrl, expiresMinutes }) =>
  build({
    brand,
    title: 'Reset your password',
    preheader: 'Use the link to reset your password.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Click the button below to reset your password.`) +
      p(`This link expires in ${strong(`${expiresMinutes} minutes`)}.`),
    ctaLabel: 'Reset password',
    ctaUrl: resetUrl,
    footNote: `If you didn't request this, you can safely ignore this email.`,
  });

export const passwordChanged = ({ brand, name }) =>
  build({
    brand,
    title: 'Password changed',
    preheader: 'Your password was changed successfully.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your password was changed successfully.`) +
      p(`If this wasn't you, contact support immediately.`),
    footNote: `<span style="color:#b91c1c;">If you did not make this change, reset your password and contact support.</span>`,
  });

export const newDeviceLogin = ({ brand, name, device, ip, timeFormatted }) =>
  build({
    brand,
    title: 'New login detected',
    preheader: 'We detected a login from a new device.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`We detected a login from a new device.`),
    infoBox:
      kv('Device', device) +
      kv('IP', ip) +
      kv('Time', timeFormatted),
  });

export const accountDeactivated = ({ brand, name }) =>
  build({
    brand,
    title: 'Account deactivated',
    preheader: 'Your account has been deactivated.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your account has been deactivated.`) +
      p(`Contact support if you believe this is a mistake.`),
  });

/* ─── MANUAL (5) ────────────────────────────────────────────────── */

export const customAnnouncement = ({ brand, subject, htmlBody }) =>
  build({ brand, title: subject, preheader: subject, bodyHtml });

export const feeStructureDocument = ({ brand, name, pdfUrl }) =>
  build({
    brand,
    title: 'Fee structure',
    preheader: 'The current fee structure is attached.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The current fee structure is available for download below.`),
    ctaLabel: 'Download',
    ctaUrl: pdfUrl,
  });

export const brochure = ({ brand, pdfUrl }) =>
  build({
    brand,
    title: 'Our brochure',
    preheader: `Thank you for your interest in ${brand.name}.`,
    bodyHtml:
      p(`Thank you for your interest in ${strong(brand.name)}.`) +
      p(`Download our brochure below to learn more.`),
    ctaLabel: 'Download brochure',
    ctaUrl: pdfUrl,
  });

export const schoolNotice = ({ brand, subject, htmlBody }) =>
  build({ brand, title: subject, preheader: subject, bodyHtml });

export const scheduleChanged = ({ brand, name, courseName, newScheduleFormatted }) =>
  build({
    brand,
    title: 'Schedule changed',
    preheader: `Schedule for ${courseName} has changed.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The schedule for ${strong(courseName)} has changed.`) +
      p(`New schedule: ${strong(newScheduleFormatted)}.`),
    infoBox: kv('New schedule', newScheduleFormatted),
  });

export const careerActivation = ({ brand, name, activationUrl }) =>
  build({
    brand,
    title: 'Activate your Career Portal account',
    preheader: 'Confirm your email address to activate your account.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Thanks for creating a Career Portal account. Confirm your email address to activate it and continue your application.`) +
      p('This activation link expires in 24 hours. If you did not create this account, you can ignore this email.'),
    ctaLabel: 'Activate account',
    ctaUrl: activationUrl,
  });

export const careerWelcome = ({ brand, name, loginUrl }) =>
  build({
    brand,
    title: 'Welcome to the Career Portal',
    preheader: 'Your Career Portal account is active.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your email has been confirmed and your ${strong('Career Portal')} account is ready.`) +
      p('Complete your profile, including your CV and skills, before submitting an application.'),
    ctaLabel: 'Sign in to the Career Portal',
    ctaUrl: loginUrl,
  });

export const careerApplicationSubmitted = ({ brand, name, reference, applicationUrl }) =>
  build({
    brand,
    title: 'Career application submitted',
    preheader: 'Your application fee is confirmed and your application is in the review queue.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`We have received your application and confirmed its payment. It is now in the review queue.`) +
      p('We will email you when there is an update.'),
    infoBox: kv('Application reference', reference),
    ctaLabel: 'View my applications',
    ctaUrl: applicationUrl,
  });

export const careerPaymentFailed = ({ brand, name, reference, failureMessage, applicationUrl }) =>
  build({
    brand,
    title: 'Career application payment was not completed',
    preheader: 'Your application is saved, but payment still needs to be completed.',
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p('We could not confirm the payment for your career application. Your application is saved, but it has not been submitted for review yet.') +
      p(`You can retry the payment from My Applications.${failureMessage ? ` Payment details: ${escapeHtml(failureMessage)}` : ''}`),
    infoBox: kv('Application reference', reference),
    ctaLabel: 'Retry payment',
    ctaUrl: applicationUrl,
  });

export const adminCareerApplicationSubmitted = ({
  brand,
  name,
  email,
  phone,
  country,
  profession,
  reference,
  adminUrl,
}) =>
  build({
    brand,
    title: 'New career application',
    preheader: `${name} submitted a paid career application.`,
    bodyHtml:
      p('A new career application has been paid and is ready for review.') +
      p(`Applicant: ${strong(name)}`) +
      p(`Email: ${escapeHtml(email)}`) +
      p(`Phone: ${escapeHtml(phone || 'Not provided')} · Country: ${escapeHtml(country)}`) +
      p(`Profession: ${escapeHtml(profession)}`),
    infoBox: kv('Application reference', reference),
    ctaLabel: 'Review career applications',
    ctaUrl: adminUrl,
  });

export const careerApplicationStatusUpdated = ({
  brand,
  name,
  statusLabel,
  message,
  reference,
  applicationUrl,
}) =>
  build({
    brand,
    title: `Career application ${statusLabel.toLowerCase()}`,
    preheader: `There is an update to your career application: ${statusLabel}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(escapeHtml(message)) +
      p('Sign in to the Career Portal to review your application details.'),
    infoBox: kv('Application reference', reference) + kv('Status', statusLabel),
    ctaLabel: 'View my applications',
    ctaUrl: applicationUrl,
  });

export const careerOpportunityPublished = ({ brand, name, serviceName, opportunityUrl }) =>
  build({
    brand,
    title: 'New Career opportunity',
    preheader: `${serviceName} is now open for bids.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`A new Career opportunity is available: ${strong(serviceName)}.`) +
      p('Sign in to review the work details and submit your proposal.'),
    ctaLabel: 'View opportunities',
    ctaUrl: opportunityUrl,
  });

export const careerBidAwarded = ({
  brand,
  name,
  serviceName,
  bidUrl,
  customerName,
  customerEmail,
  customerPhone,
  customerCountry,
  customerDetails,
  customerRequestUrl,
  customerAttachments = [],
}) =>
  build({
    brand,
    title: 'Your Career bid was awarded',
    preheader: `Congratulations — you have been awarded ${serviceName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Congratulations, your bid for ${strong(serviceName)} has been awarded.`) +
      (customerName
        ? p(`Customer: ${strong(customerName)} (${escapeHtml(customerEmail)})`) +
          p(`Phone: ${escapeHtml(customerPhone || 'Not provided')} · Country: ${escapeHtml(customerCountry)}`)
        : '') +
      p(formattedText(customerDetails)) +
      (customerRequestUrl ? p(`<a href="${escapeHtml(customerRequestUrl)}">Open customer’s reference link</a>`) : '') +
      linkedFileList(customerAttachments) +
      p('Open My Job Bids to view the job details, files, and submission area.'),
    ctaLabel: 'View awarded job',
    ctaUrl: bidUrl,
  });

export const adminCareerBidSubmitted = ({ brand, applicantName, serviceName, adminUrl }) =>
  build({
    brand,
    title: 'Career bidder submitted completed work',
    preheader: `${applicantName} submitted work for ${serviceName}.`,
    bodyHtml:
      p('A winning Career bidder has submitted completed work for admin review.') +
      p(`Bidder: ${strong(applicantName)}`) +
      p(`Opportunity: ${escapeHtml(serviceName)}`),
    ctaLabel: 'Review submission',
    ctaUrl: adminUrl,
  });

export const adminCareerProposalSubmitted = ({
  brand,
  applicantName,
  applicantEmail,
  applicantPhone,
  profession,
  serviceName,
  proposal,
  adminUrl,
}) =>
  build({
    brand,
    title: 'New Career bid submitted',
    preheader: `${applicantName} submitted a bid for ${serviceName}.`,
    bodyHtml:
      p('A Career Portal user has submitted a new proposal.') +
      p(`Bidder: ${strong(applicantName)} (${escapeHtml(applicantEmail)})`) +
      p(`Phone: ${escapeHtml(applicantPhone || 'Not provided')} · Profession: ${escapeHtml(profession)}`) +
      p(`Opportunity: ${strong(serviceName)}`) +
      p(formattedText(proposal)),
    ctaLabel: 'Review Career bids',
    ctaUrl: adminUrl,
  });

export const careerOpportunityCompleted = ({ brand, name, serviceName, bidUrl }) =>
  build({
    brand,
    title: 'Your submitted work was delivered',
    preheader: `Admin has delivered your work for ${serviceName}.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`The admin has submitted your completed work for ${strong(serviceName)} to the service owner.`) +
      p('Your payout is now pending and will appear in your Career payout history.'),
    ctaLabel: 'View my job bids',
    ctaUrl: bidUrl,
  });

export const careerPayoutReleased = ({
  brand,
  name,
  serviceName,
  amountFormatted,
  paymentReference,
  paidAtFormatted,
  payoutsUrl,
}) =>
  build({
    brand,
    title: 'Career payout released',
    preheader: `Your payout for ${serviceName} has been released.`,
    bodyHtml:
      p(`Hi ${escapeHtml(name)},`) +
      p(`Your payout for ${strong(serviceName)} has been released.`) +
      p(`Amount: ${strong(amountFormatted)}`) +
      p(`Payment reference: ${escapeHtml(paymentReference)}`) +
      p(`Released: ${escapeHtml(paidAtFormatted)}`),
    ctaLabel: 'View payout history',
    ctaUrl: payoutsUrl,
  });

/* ─── BACKUP (1) ────────────────────────────────────────────────── */

export const backupCompleted = ({ brand, status, sizeFormatted, durationMs, location, error }) => {
  const downloadLink = /^https?:\/\//i.test(location || '') ? location : '';
  return build({
    brand,
    title: `Backup ${status}`,
    preheader: `Backup ${status}.`,
    bodyHtml:
      p(`Backup status: ${strong(status)}`) +
      p(`Size: ${strong(sizeFormatted)} · Duration: ${strong(`${durationMs} ms`)}`),
    ctaLabel: downloadLink ? 'Download backup' : undefined,
    ctaUrl: downloadLink || undefined,
    infoBox: location && !downloadLink ? kv('Location', location) : '',
    footNote: error ? `<span style="color:#b91c1c;">Error: ${escapeHtml(error)}</span>` : '',
  });
};

export default {
  applicationReceived,
  adminApplicationSubmitted,
  applicationAccepted,
  applicationRejected,
  offerLetter,
  admissionLetter,
  portalRegistrationReminder,
  welcomeToPortal,
  paymentReceipt,
  serviceRequestPaymentReceived,
  serviceRequestDelivered,
  serviceRequestFeedbackReviewed,
  adminServiceRequestReceived,
  serviceRequestPaymentRequested,
  serviceRequestAssigned,
  serviceRequestMeetingRequested,
  adminServiceRequestMeetingRequested,
  serviceRequestRedoAssigned,
  serviceRequestRevisionRequested,
  adminServiceRequestFeedback,
  adminServiceWorkSubmitted,
  adminOnlineAdmissionCompleted,
  adminPaymentRecorded,
  sponsorshipSubmitted,
  adminSponsorshipSubmitted,
  sponsorshipPaymentReceived,
  adminSponsorshipPaymentReceived,
  paymentOverdue,
  instalmentDueSoon,
  paymentVoided,
  feeStructureUpdated,
  balanceCleared,
  enrollmentConfirmed,
  assessmentResult,
  courseCompleted,
  certificateIssued,
  transcript,
  liveSessionScheduled,
  liveSessionReminder,
  liveSessionStarted,
  liveSessionCancelled,
  newMaterialUploaded,
  assignmentDueSoon,
  submissionGraded,
  welcomeNewUser,
  passwordResetLink,
  passwordChanged,
  newDeviceLogin,
  accountDeactivated,
  customAnnouncement,
  feeStructureDocument,
  brochure,
  schoolNotice,
  scheduleChanged,
  careerActivation,
  careerWelcome,
  careerApplicationSubmitted,
  careerPaymentFailed,
  adminCareerApplicationSubmitted,
  careerApplicationStatusUpdated,
  careerOpportunityPublished,
  careerBidAwarded,
  adminCareerBidSubmitted,
  adminCareerProposalSubmitted,
  careerOpportunityCompleted,
  careerPayoutReleased,
  backupCompleted,
};