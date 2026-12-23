const nodemailer = require('nodemailer');

let cachedTransporter = null;

async function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  // 1. If explicit SMTP credentials exist in environment
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log(`[Email] Configured production SMTP via ${process.env.SMTP_HOST}`);
    return cachedTransporter;
  }

  // 2. Automatic Ethereal Test Account Fallback (so app never crashes without SMTP setup)
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`[Email] Active Ethereal test inbox initialized: ${testAccount.user}`);
    return cachedTransporter;
  } catch (err) {
    console.warn('[Email] Network unreachable for Ethereal; using resilient mock transporter:', err.message);
    cachedTransporter = {
      sendMail: async (mailOptions) => {
        console.log(`[Email Mock Sent] To: ${mailOptions.to} | Subject: ${mailOptions.subject}`);
        return { messageId: `mock-${Date.now()}` };
      },
    };
    return cachedTransporter;
  }
}

async function sendEmail({ to, subject, html, text }) {
  try {
    const transporter = await getTransporter();
    const fromAddress = process.env.SMTP_FROM || '"Lumen BI Notifications" <notifications@lumenbi.com>';
    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, ''),
    });

    if (nodemailer.getTestMessageUrl && info) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`[Email Preview URL]: ${previewUrl}`);
      }
    }

    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Email Failed] To: ${to} | Error:`, err.message);
    return { success: false, error: err.message };
  }
}

async function sendPasswordResetEmail({ to, resetUrl, userName }) {
  const name = userName || 'Valued User';
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px; border: 1px solid #334155;">
      <div style="display: flex; align-items: center; margin-bottom: 24px;">
        <h2 style="color: #38bdf8; margin: 0; font-size: 20px;">Lumen BI</h2>
      </div>
      <h3 style="font-size: 18px; margin-top: 0; color: #f8fafc;">Password Reset Request</h3>
      <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">Hello ${name},</p>
      <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">We received a request to reset your password for your Lumen BI workspace account. Click the button below to choose a new password. This link is valid for 1 hour.</p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background: #0284c7; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #64748b; font-size: 12px; line-height: 1.5;">If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
      <hr style="border: 0; border-top: 1px solid #1e293b; margin: 24px 0;" />
      <p style="color: #475569; font-size: 11px;">Lumen BI Enterprise Business Intelligence & Predictive Analytics Platform</p>
    </div>
  `;
  return sendEmail({
    to,
    subject: 'Reset your Lumen BI password',
    html,
  });
}

async function sendDataQualityAlertEmail({ to, datasetName, qualityScore, userName }) {
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
      <h3 style="color: #f59e0b; margin-top: 0;">Data Quality Alert: Quality Score ${qualityScore}%</h3>
      <p style="color: #94a3b8; font-size: 14px;">Hello ${userName || 'User'},</p>
      <p style="color: #94a3b8; font-size: 14px;">Your recently uploaded dataset <strong>${datasetName}</strong> scored below the 75% quality threshold (score: <strong>${qualityScore}%</strong>). Missing or sparse values were detected in non-primary columns.</p>
      <p style="color: #94a3b8; font-size: 14px;">You can review and cleanse your dataset directly in the Data Management module.</p>
    </div>
  `;
  return sendEmail({
    to,
    subject: `[Lumen BI] Data Quality Alert: ${datasetName} (${qualityScore}%)`,
    html,
  });
}

async function sendForecastReadyEmail({ to, datasetName, modelName, r2, userName }) {
  const r2Text = typeof r2 === 'number' ? r2.toFixed(3) : r2;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
      <h3 style="color: #10b981; margin-top: 0;">Predictive Forecast Ready</h3>
      <p style="color: #94a3b8; font-size: 14px;">Hello ${userName || 'User'},</p>
      <p style="color: #94a3b8; font-size: 14px;">The <strong>${modelName}</strong> predictive training for <strong>${datasetName}</strong> has completed successfully with an R² evaluation score of <strong>${r2Text}</strong>.</p>
      <p style="color: #94a3b8; font-size: 14px;">Open your dashboard or predictions console to inspect 7, 30, and 90-day trajectory curves.</p>
    </div>
  `;
  return sendEmail({
    to,
    subject: `[Lumen BI] Forecast Ready: ${modelName} on ${datasetName}`,
    html,
  });
}

async function sendAnomalyAlertEmail({ to, datasetName, anomalyDetails, userName }) {
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
      <h3 style="color: #ef4444; margin-top: 0;">Groq AI Anomaly Alert</h3>
      <p style="color: #94a3b8; font-size: 14px;">Hello ${userName || 'User'},</p>
      <p style="color: #94a3b8; font-size: 14px;">Groq Real-Time Diagnostic scanner flagged unusual variance in dataset <strong>${datasetName}</strong>:</p>
      <blockquote style="background: #1e293b; padding: 12px; border-left: 4px solid #ef4444; margin: 16px 0; color: #cbd5e1; font-size: 13px;">
        ${anomalyDetails}
      </blockquote>
      <p style="color: #94a3b8; font-size: 14px;">Review your AI Reports tab for mitigation recommendations.</p>
    </div>
  `;
  return sendEmail({
    to,
    subject: `[Lumen BI Alert] Unusual Sales Activity Flagged by Groq`,
    html,
  });
}

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendDataQualityAlertEmail,
  sendForecastReadyEmail,
  sendAnomalyAlertEmail,
};
