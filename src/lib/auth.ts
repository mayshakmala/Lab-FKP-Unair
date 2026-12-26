import { NextAuthOptions, DefaultSession } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import bcrypt from "bcryptjs"
import { decode as decodeJwt, encode as encodeJwt } from "next-auth/jwt"
import prisma from "@/lib/prisma"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      username: string
      phone: string
      institution?: string | null
      studyProgram?: string | null
      isFPK: boolean
      idCardPath?: string | null
      createdAt: string
    } & DefaultSession["user"]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
    username: string
    phone: string
    institution?: string | null
    studyProgram?: string | null
    isFPK: boolean
    idCardPath?: string | null
    createdAt: string
    remember?: boolean
  }
}

const SHORT_SESSION_MAX_AGE = 8 * 60 * 60
const REMEMBER_SESSION_MAX_AGE = 30 * 24 * 60 * 60

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions["adapter"],
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
        role: { label: "Role", type: "text" },
        remember: { label: "Remember", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error("Username dan password wajib diisi")
        }

        const user = await prisma.user.findUnique({
          where: { username: credentials.username },
        })

        if (!user) {
          throw new Error("Akun tidak ditemukan")
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        )

        if (!isPasswordValid) {
          throw new Error("Password salah")
        }

        return {
          id: user.id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          username: user.username,
          phone: user.phone,
          institution: user.institution,
          studyProgram: user.studyProgram,
          isFPK: user.isFPK,
          idCardPath: user.idCardPath,
          createdAt: user.createdAt.toISOString(),
          remember: String(credentials.remember) === "true",
        } as any
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: REMEMBER_SESSION_MAX_AGE,
  },
  jwt: {
    async encode(params) {
      const maxAge = params.token?.remember
        ? REMEMBER_SESSION_MAX_AGE
        : SHORT_SESSION_MAX_AGE
      return encodeJwt({ ...params, maxAge })
    },
    async decode(params) {
      return decodeJwt(params)
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.username = (user as any).username
        token.phone = (user as any).phone
        token.institution = (user as any).institution
        token.studyProgram = (user as any).studyProgram
        token.isFPK = (user as any).isFPK
        token.idCardPath = (user as any).idCardPath
        token.createdAt = (user as any).createdAt
        token.remember = Boolean((user as any).remember)
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id
        session.user.role = token.role
        session.user.username = token.username
        session.user.phone = token.phone
        session.user.institution = token.institution
        session.user.studyProgram = token.studyProgram
        session.user.isFPK = token.isFPK
        session.user.idCardPath = token.idCardPath
        session.user.createdAt = token.createdAt
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
}
