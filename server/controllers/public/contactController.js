import ApiError from '../../utils/apiError.js';
import { success } from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { dispatch } from '../../utils/dispatcher.js';
import { getBrand } from '../../config/brand.js';
import emailService from '../../services/emailService.js';

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, phone, message } = req.body;

  if (!name || !email || !message) {
    throw ApiError.badRequest('Name, email and message are required');
  }

  const brand = await getBrand();
  const adminEmail = brand.email || brand.fromEmail;
  if (!adminEmail) {
    throw ApiError.serviceUnavailable('Contact form unavailable');
  }

  const htmlBody = `
    <p>New contact form submission from ${String(name).trim()}:</p>
    <p><strong>Name:</strong> ${String(name).trim()}</p>
    <p><strong>Email:</strong> ${String(email).trim()}</p>
    ${phone ? `<p><strong>Phone:</strong> ${String(phone).trim()}</p>` : ''}
    <p><strong>Message:</strong></p>
    <p>${String(message).replace(/</g, '&lt;')}</p>
  `;

  dispatch(
    () => emailService.schoolNotice({
      to: adminEmail,
      brand,
      subject: `New contact from ${String(name).trim()}`,
      htmlBody,
    }),
    { occasion: 'contactForm', senderEmail: String(email).trim() },
  );

  return success(res, { ok: true }, 'Message received');
});

export default { submitContact };