import nodemailer from 'nodemailer';
import type {
  BookingRecord,
  InquiryCartItem,
  NotificationChannelResult,
} from '../src/types.ts';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIndianPhoneE164(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return '';
  if (clean.length === 10) return `+91${clean}`;
  if (clean.startsWith('91') && clean.length === 12) return `+${clean}`;
  return `+${clean}`;
}

async function sendRawEmail(params: {
  recipient?: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): Promise<NotificationChannelResult> {
  const recipient = params.recipient?.trim();
  const ownerCopy = process.env.OWNER_NOTIFICATION_EMAIL?.trim();

  if (!recipient) {
    return {
      channel: 'email',
      status: 'skipped',
      detail: 'No email address was provided.',
    };
  }

  // Option 1: Resend HTTPS API
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const fromAddress =
        process.env.SMTP_FROM?.trim() ||
        'Vishwakarma Carpenter <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: ownerCopy ? [recipient, ownerCopy] : [recipient],
          subject: params.subject,
          text: params.textBody,
          html: params.htmlBody,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return {
          channel: 'email',
          status: 'failed',
          recipient,
          detail: `Email provider error (${res.status}): ${errText.slice(0, 140)}`,
        };
      }

      return {
        channel: 'email',
        status: 'sent',
        recipient,
        detail: `Confirmation email sent to ${recipient}.`,
      };
    } catch (error) {
      return {
        channel: 'email',
        status: 'failed',
        recipient,
        detail:
          error instanceof Error ? error.message : 'Email dispatch failed.',
      };
    }
  }

  // Option 2: Nodemailer SMTP (e.g. Gmail SMTP + App Password)
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    try {
      const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const smtpPort = Number(process.env.SMTP_PORT) || 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from:
          process.env.SMTP_FROM?.trim() ||
          `"Vishwakarma Carpenter" <${smtpUser}>`,
        to: recipient,
        bcc: ownerCopy || undefined,
        subject: params.subject,
        text: params.textBody,
        html: params.htmlBody,
      });

      return {
        channel: 'email',
        status: 'sent',
        recipient,
        detail: `Confirmation email sent to ${recipient}.`,
      };
    } catch (error) {
      return {
        channel: 'email',
        status: 'failed',
        recipient,
        detail:
          error instanceof Error
            ? error.message
            : 'SMTP email dispatch failed.',
      };
    }
  }

  return {
    channel: 'email',
    status: 'not_configured',
    recipient,
    detail:
      'Add SMTP_USER & SMTP_PASS (or RESEND_API_KEY) in Settings > Secrets to enable automatic confirmation emails.',
  };
}

async function sendRawSms(params: {
  phone?: string;
  shortMsg: string;
}): Promise<NotificationChannelResult> {
  const digits = (params.phone ?? '').replace(/\D/g, '');
  if (digits.length < 10) {
    return {
      channel: 'sms',
      status: 'skipped',
      detail: 'No valid 10-digit mobile number was provided.',
    };
  }

  const e164Phone = formatIndianPhoneE164(digits);

  // Option 1: Fast2SMS (India)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2SmsKey) {
    try {
      const tenDigit = digits.slice(-10);
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2SmsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          message: params.shortMsg,
          language: 'english',
          flash: 0,
          numbers: tenDigit,
        }),
      });

      const json = (await res.json()) as { return?: boolean; message?: string };
      if (!res.ok || json.return === false) {
        return {
          channel: 'sms',
          status: 'failed',
          recipient: e164Phone,
          detail: json.message || 'Fast2SMS rejected the message.',
        };
      }

      return {
        channel: 'sms',
        status: 'sent',
        recipient: e164Phone,
        detail: `Confirmation SMS sent to ${e164Phone}.`,
      };
    } catch (error) {
      return {
        channel: 'sms',
        status: 'failed',
        recipient: e164Phone,
        detail: error instanceof Error ? error.message : 'Fast2SMS failed.',
      };
    }
  }

  // Option 2: Twilio SMS
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const form = new URLSearchParams({
        To: e164Phone,
        From: twilioFrom,
        Body: params.shortMsg,
      });

      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString(
        'base64'
      );
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
          twilioSid
        )}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return {
          channel: 'sms',
          status: 'failed',
          recipient: e164Phone,
          detail: `Twilio SMS error (${res.status}): ${errText.slice(0, 120)}`,
        };
      }

      return {
        channel: 'sms',
        status: 'sent',
        recipient: e164Phone,
        detail: `Confirmation SMS sent to ${e164Phone}.`,
      };
    } catch (error) {
      return {
        channel: 'sms',
        status: 'failed',
        recipient: e164Phone,
        detail:
          error instanceof Error
            ? error.message
            : 'Twilio SMS dispatch failed.',
      };
    }
  }

  return {
    channel: 'sms',
    status: 'not_configured',
    recipient: e164Phone,
    detail:
      'Add FAST2SMS_API_KEY or TWILIO_* secrets in Settings > Secrets for automatic SMS, or send via WhatsApp below.',
  };
}

function buildBookingConfirmationText(booking: BookingRecord): string {
  const itemsText =
    booking.inquiryItems.length > 0
      ? `\nShortlisted Products:\n${booking.inquiryItems
          .map(
            (item) =>
              `- ${item.name.en} (${item.quantity} ${item.unitLabel.en})`
          )
          .join('\n')}`
      : '';

  return [
    `Namaste ${booking.customerName},`,
    `Aapki booking Vishwakarma Carpenter & Plywood mein CONFIRM ho gayi hai!`,
    ``,
    `Booking Reference ID: ${booking.refCode}`,
    `Service: ${booking.serviceType}`,
    `Assigned Carpenter / Team: ${booking.preferredCraftsmanName}`,
    `Visit Date & Slot: ${booking.preferredDate} (${booking.timeSlot})`,
    `Site Address: ${booking.locality}`,
    itemsText,
    ``,
    `Kisi bhi sahayata ke liye call ya WhatsApp karein: +91 99961 21705`,
    `Address: Saghunaha, Babatpur Airport Road, Varanasi - 221006`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildBookingConfirmationHtml(booking: BookingRecord): string {
  const name = escapeHtml(booking.customerName);
  const ref = escapeHtml(booking.refCode);
  const service = escapeHtml(booking.serviceType);
  const craftsman = escapeHtml(booking.preferredCraftsmanName);
  const visitDate = escapeHtml(booking.preferredDate);
  const slot = escapeHtml(booking.timeSlot);
  const locality = escapeHtml(booking.locality);

  const itemsHtml =
    booking.inquiryItems.length > 0
      ? `<div style="margin-top: 16px; padding: 12px; background-color: #fafaf8; border: 1px solid #e4dfd6; border-radius: 8px;">
          <p style="margin: 0 0 8px; font-size: 13px; font-weight: bold;">Shortlisted Items (${booking.inquiryItems.length}):</p>
          <ul style="margin: 0; padding-left: 18px; font-size: 13px;">
            ${booking.inquiryItems
              .map(
                (i) =>
                  `<li>${escapeHtml(i.name.en)} — ${i.quantity} ${escapeHtml(
                    i.unitLabel.en
                  )}</li>`
              )
              .join('')}
          </ul>
        </div>`
      : '';

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4dfd6; border-radius: 12px; overflow: hidden; color: #1c1713;">
      <div style="background-color: #1f1610; color: #ffffff; padding: 24px;">
        <p style="margin: 0; font-size: 12px; color: #fbbf24; text-transform: uppercase; letter-spacing: 1px;">Booking Confirmed</p>
        <h2 style="margin: 8px 0 0; font-size: 22px;">Vishwakarma Carpenter &amp; Plywood</h2>
      </div>
      <div style="padding: 24px; background-color: #ffffff;">
        <p style="margin-top: 0;">Namaste <strong>${name}</strong>,</p>
        <p>Aapki carpenter site visit booking confirm ho gayi hai. Humari team nirdharit samay par aapki site par pahunchegi.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #666;">Reference ID</td><td style="padding: 8px 0; font-weight: bold;">${ref}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Service</td><td style="padding: 8px 0;">${service}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Carpenter / Team</td><td style="padding: 8px 0;">${craftsman}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Visit Date &amp; Time</td><td style="padding: 8px 0;">${visitDate} (${slot})</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Site Address</td><td style="padding: 8px 0;">${locality}</td></tr>
        </table>
        ${itemsHtml}
        <p style="font-size: 13px; color: #555; margin-top: 16px; margin-bottom: 0;">
          Direct Contact: <strong>+91 99961 21705</strong> · Saghunaha, Babatpur Airport Road, Varanasi - 221006
        </p>
      </div>
    </div>
  `;
}

export async function dispatchBookingConfirmations(
  booking: BookingRecord
): Promise<{
  email: NotificationChannelResult;
  sms: NotificationChannelResult;
}> {
  const shortMsg = `Vishwakarma Carpenter: Namaste ${booking.customerName}, aapki booking CONFIRM ho gayi hai. Ref: ${booking.refCode}, Carpenter: ${booking.preferredCraftsmanName}, Date: ${booking.preferredDate} (${booking.timeSlot}). Help: +919996121705`;

  const [email, sms] = await Promise.all([
    sendRawEmail({
      recipient: booking.customerEmail,
      subject: `Booking Confirmed (${booking.refCode}) - Vishwakarma Carpenter & Plywood`,
      textBody: buildBookingConfirmationText(booking),
      htmlBody: buildBookingConfirmationHtml(booking),
    }),
    sendRawSms({
      phone: booking.phone,
      shortMsg,
    }),
  ]);

  return { email, sms };
}

export async function dispatchShortlistOrInquiryConfirmations(params: {
  mode: 'shortlist' | 'inquiry';
  refCode: string;
  fullName: string;
  phone?: string;
  email?: string;
  inquiryType: string;
  requirements?: string;
  shortlistedItems: InquiryCartItem[];
  estimatedTotalInr: number;
}): Promise<{
  email: NotificationChannelResult;
  sms: NotificationChannelResult;
}> {
  const label =
    params.mode === 'shortlist' ? 'Product Shortlist Confirmed' : 'Quote Inquiry Confirmed';
  const itemLines = params.shortlistedItems.map(
    (item) =>
      `- ${item.name?.en || 'Product'} (${item.quantity} ${
        item.unitLabel?.en || 'unit'
      }) · Rs.${(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}`
  );

  const textBody = [
    `Namaste ${params.fullName},`,
    params.mode === 'shortlist'
      ? `Aapki product shortlist Vishwakarma Carpenter & Plywood mein CONFIRM ho gayi hai!`
      : `Aapki quote inquiry Vishwakarma Carpenter & Plywood mein CONFIRM ho gayi hai!`,
    ``,
    `Reference ID: ${params.refCode}`,
    `Category: ${params.inquiryType}`,
    params.requirements ? `Details: ${params.requirements}` : '',
    itemLines.length > 0 ? `\nShortlisted Items:\n${itemLines.join('\n')}` : '',
    params.estimatedTotalInr > 0
      ? `Estimated Total: Rs.${params.estimatedTotalInr.toLocaleString('en-IN')}`
      : '',
    ``,
    `Call / WhatsApp: +91 99961 21705 · Saghunaha, Babatpur Airport Road, Varanasi`,
  ]
    .filter(Boolean)
    .join('\n');

  const itemsHtml =
    params.shortlistedItems.length > 0
      ? `<table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <thead>
            <tr style="border-bottom: 1px solid #e4dfd6; text-align: left; color: #666;">
              <th style="padding: 8px 0;">Product</th>
              <th style="padding: 8px 0;">Qty</th>
              <th style="padding: 8px 0; text-align: right;">Est. Amount</th>
            </tr>
          </thead>
          <tbody>
            ${params.shortlistedItems
              .map(
                (i) => `<tr style="border-bottom: 1px solid #f3f1ec;">
                  <td style="padding: 8px 0; font-weight: 600;">${escapeHtml(
                    i.name?.en || 'Product'
                  )}</td>
                  <td style="padding: 8px 0;">${i.quantity} ${escapeHtml(
                    i.unitLabel?.en || 'unit'
                  )}</td>
                  <td style="padding: 8px 0; text-align: right;">₹${(
                    i.unitPriceInr * i.quantity
                  ).toLocaleString('en-IN')}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4dfd6; border-radius: 12px; overflow: hidden; color: #1c1713;">
      <div style="background-color: #1f1610; color: #ffffff; padding: 24px;">
        <p style="margin: 0; font-size: 12px; color: #fbbf24; text-transform: uppercase; letter-spacing: 1px;">${escapeHtml(
          label
        )}</p>
        <h2 style="margin: 8px 0 0; font-size: 22px;">Vishwakarma Carpenter &amp; Plywood</h2>
      </div>
      <div style="padding: 24px; background-color: #ffffff;">
        <p style="margin-top: 0;">Namaste <strong>${escapeHtml(
          params.fullName
        )}</strong>,</p>
        <p>${
          params.mode === 'shortlist'
            ? 'Aapne jo plywood/furniture items shortlist kiye hain wo confirm ho gaye hain.'
            : 'Aapki quotation inquiry record aur confirm ho gayi hai. Humari team jald sampark karegi.'
        }</p>
        <p style="font-size: 14px;"><strong>Reference ID:</strong> ${escapeHtml(
          params.refCode
        )}<br/><strong>Type:</strong> ${escapeHtml(params.inquiryType)}</p>
        ${itemsHtml}
        ${
          params.estimatedTotalInr > 0
            ? `<p style="font-size: 15px; font-weight: bold;">Estimated Material Total: ₹${params.estimatedTotalInr.toLocaleString(
                'en-IN'
              )}</p>`
            : ''
        }
        <p style="font-size: 13px; color: #555; margin-bottom: 0;">
          Direct Contact: <strong>+91 99961 21705</strong> · Saghunaha, Babatpur Airport Road, Varanasi - 221006
        </p>
      </div>
    </div>
  `;

  const shortMsg =
    params.mode === 'shortlist'
      ? `Vishwakarma Carpenter: Namaste ${params.fullName}, aapke ${params.shortlistedItems.length} shortlisted items CONFIRM ho gaye hain (Est: Rs.${params.estimatedTotalInr.toLocaleString('en-IN')}). Ref: ${params.refCode}. Help: +919996121705`
      : `Vishwakarma Carpenter: Namaste ${params.fullName}, aapki inquiry (${params.inquiryType}) CONFIRM ho gayi hai. Ref: ${params.refCode}. Help: +919996121705`;

  const [email, sms] = await Promise.all([
    sendRawEmail({
      recipient: params.email,
      subject: `${label} (${params.refCode}) - Vishwakarma Carpenter & Plywood`,
      textBody,
      htmlBody,
    }),
    sendRawSms({
      phone: params.phone,
      shortMsg,
    }),
  ]);

  return { email, sms };
}
