import nodemailer from "nodemailer";

const smtpPass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
const isSmtpConfigured = Boolean(process.env.SMTP_USER && smtpPass);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: smtpPass,
      },
    })
  : null;

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendMail({ to, subject, html }: SendMailOptions) {
  if (!transporter) {
    console.info(`[SMTP not configured] Skipping email to ${to}: ${subject}`);
    return { skipped: true };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"HRMS Portal" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    return { messageId: info.messageId };
  } catch (error) {
    console.error("SMTP sendMail error:", error);
    return { error: (error as Error).message };
  }
}

export function welcomeEmployeeTemplate({
  name,
  employeeId,
  email,
  tempPassword,
  loginUrl,
}: {
  name: string;
  employeeId: string;
  email: string;
  tempPassword: string;
  loginUrl: string;
}) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #0B2A55; color: #ffffff; padding: 24px;">
        <h2 style="margin: 0;">Welcome to HRMS Portal</h2>
        <p style="margin: 4px 0 0; opacity: 0.85;">Human Resource Management System</p>
      </div>
      <div style="padding: 24px; color: #1e293b;">
        <p>Hi <strong>${name}</strong>,</p>
        <p>Your employee account has been created. Here are your portal credentials:</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Employee ID:</strong> ${employeeId}</p>
          <p style="margin: 4px 0;"><strong>Email:</strong> ${email}</p>
          <p style="margin: 4px 0;"><strong>Temporary Password:</strong> ${tempPassword}</p>
        </div>
        <p>Please log in and update your password from the Password section.</p>
        <a href="${loginUrl}" style="display: inline-block; background: #1d4ed8; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600;">Sign In to HRMS</a>
      </div>
    </div>
  `;
}

export function leaveStatusTemplate({
  name,
  leaveType,
  fromDate,
  toDate,
  days,
  status,
  remarks,
}: {
  name: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  status: string;
  remarks?: string;
}) {
  const badgeColor =
    status === "Approved" ? "#16a34a" : status === "Rejected" ? "#dc2626" : "#d97706";
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #0B2A55; color: #ffffff; padding: 20px;">
        <h3 style="margin: 0;">Leave Request Update</h3>
      </div>
      <div style="padding: 24px; color: #1e293b;">
        <p>Hi <strong>${name}</strong>,</p>
        <p>Your leave request has been updated to: <strong style="color: ${badgeColor};">${status}</strong></p>
        <ul>
          <li><strong>Type:</strong> ${leaveType}</li>
          <li><strong>Period:</strong> ${fromDate} to ${toDate} (${days} day${days > 1 ? "s" : ""})</li>
          ${remarks ? `<li><strong>Remarks:</strong> ${remarks}</li>` : ""}
        </ul>
      </div>
    </div>
  `;
}
