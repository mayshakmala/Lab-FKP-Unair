import nodemailer from "nodemailer"

const host = process.env.SMTP_HOST
const port = Number(process.env.SMTP_PORT || 587)
const user = process.env.SMTP_USER
const pass = process.env.SMTP_PASS
const secure = process.env.SMTP_SECURE === "true" || port === 465
const from = process.env.MAIL_FROM || user || "no-reply@lab-fpk.unair.ac.id"

export function isMailConfigured() {
  return Boolean(host && user && pass)
}

export async function sendOtpEmail(to: string, name: string, code: string) {
  if (!isMailConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[OTP] Kode untuk ${to} (${name}): ${code}`)
    }
    return false
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })

  await transporter.sendMail({
    from,
    to,
    subject: "Kode OTP Reset Kata Sandi - Laboratorium FPK",
    text: [
      `Halo ${name},`,
      "",
      `Kode OTP Anda adalah ${code}.`,
      "Kode ini berlaku selama 10 menit.",
      "",
      "Jika Anda tidak meminta reset kata sandi, abaikan email ini.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; color: #1f2937;">
        <h2 style="color: #1a3a8f;">Reset Kata Sandi</h2>
        <p>Halo ${name},</p>
        <p>Gunakan kode OTP berikut untuk mengatur ulang kata sandi akun Laboratorium FPK Anda:</p>
        <p style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1a3a8f; margin: 24px 0;">${code}</p>
        <p>Kode ini berlaku selama <strong>10 menit</strong>.</p>
        <p style="color: #6b7280; font-size: 12px;">Jika Anda tidak meminta reset kata sandi, abaikan email ini.</p>
      </div>
    `,
  })

  return true
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

export async function sendNoticeEmail(
  to: string,
  name: string,
  title: string,
  body: string,
  path: string
) {
  if (!isMailConfigured()) return false
  const url = new URL(path, process.env.NEXTAUTH_URL || "http://localhost:3000").href
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })
  await transporter.sendMail({
    from,
    to,
    subject: `${title} - Laboratorium FPK`,
    text: `Halo ${name},\n\n${body}\n\nBuka: ${url}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; color: #10233f;">
        <h2 style="color: #14376f;">${escapeHtml(title)}</h2>
        <p>Halo ${escapeHtml(name)},</p>
        <p>${escapeHtml(body)}</p>
        <p><a href="${url}" style="color: #14376f; font-weight: 700;">Buka di Sistem Laboratorium FPK</a></p>
      </div>
    `,
  })
  return true
}
