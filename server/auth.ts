import { betterAuth } from 'better-auth'
import { mongodbAdapter } from '@better-auth/mongo-adapter'
import { appUrl, authSecret, emailConfigured, googleConfigured, mongoTransactionsEnabled } from './env.js'
import { sendAppEmail } from './email.js'
import { getMongo } from './mongo.js'

async function buildAuth() {
  const secret = authSecret()
  if (!secret) throw new Error('Auth secret is not set')
  const { client, db } = await getMongo()
  const transactions = mongoTransactionsEnabled()

  return betterAuth({
    secret,
    baseURL: appUrl(),
    trustedOrigins: [
      appUrl(),
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
    ],
    database: mongodbAdapter(db, {
      client: transactions ? client : undefined,
      transaction: transactions,
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: emailConfigured(),
      sendResetPassword: async ({ user, url }) => {
        await sendAppEmail({
          to: user.email,
          subject: 'Reset your Khata password',
          text: `Reset your password: ${url}`,
          url,
        })
      },
    },
    emailVerification: {
      sendOnSignUp: emailConfigured(),
      sendVerificationEmail: async ({ user, url }) => {
        await sendAppEmail({
          to: user.email,
          subject: 'Verify your Khata email',
          text: `Verify your email: ${url}`,
          url,
        })
      },
    },
    socialProviders: googleConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        }
      : undefined,
    session: {
      cookieCache: { enabled: false },
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ['x-forwarded-for', 'x-real-ip'],
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
      storage: 'database',
      customRules: {
        '/sign-in/email': { window: 60, max: 8 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 5 },
      },
    },
  })
}

let authInstance: Awaited<ReturnType<typeof buildAuth>> | null = null

export async function getAuth() {
  if (!authInstance) authInstance = await buildAuth()
  return authInstance
}

export function resetAuthCache(): void {
  authInstance = null
}
