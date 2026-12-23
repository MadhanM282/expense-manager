import { emailConfigured, exposeDevLinks } from './env.js'
import { getMongo } from './mongo.js'

export async function sendAppEmail(input: { to: string; subject: string; text: string; url: string }): Promise<void> {
  if (exposeDevLinks()) {
    const { db } = await getMongo()
    await db.collection('devMail').insertOne({
      to: input.to,
      subject: input.subject,
      text: input.text,
      url: input.url,
      createdAt: new Date(),
    })
  }

  if (!emailConfigured()) {
    console.info(`[khata] Email not configured. ${input.subject} for ${input.to}: ${input.url}`)
    return
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'Khata <noreply@example.com>',
      to: [input.to],
      subject: input.subject,
      text: input.text,
    }),
  })
  if (!response.ok) {
    console.error('[khata] Failed to send email', await response.text())
  }
}
