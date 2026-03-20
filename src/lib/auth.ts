import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { logSecurityEvent } from "@/lib/security-logger";
import { isAllowedEmail } from "@/lib/access-control";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      image?: string | null;
      role: UserRole;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    role: UserRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
  }
}

export function getAuthOptions(): NextAuthOptions {
  const env = getEnv();

  const providers = [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email.toLowerCase();
        if (!isAllowedEmail(email)) {
          logSecurityEvent({ type: "LOGIN_DENIED_ALLOWLIST", email });
          return null;
        }
        const user = await prisma.user.findUnique({
          where: { email },
        });
        if (!user?.passwordHash) return null;
        if (!user.isActive) {
          logSecurityEvent({ type: "LOGIN_DENIED_DISABLED", email, userId: user.id });
          return null;
        }
        const valid = await compare(credentials.password, user.passwordHash);
        if (!valid) {
          logSecurityEvent({ type: "LOGIN_FAILURE", email, reason: "invalid_password" });
          return null;
        }
        logSecurityEvent({ type: "LOGIN_SUCCESS", userId: user.id, email: user.email });
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ];

  return {
    providers,
    callbacks: {
      async jwt({ token, user, account }) {
        if (user) {
          if (account?.provider === "credentials" && "role" in user) {
            token.id = user.id;
            token.role = user.role as UserRole;
          } else if (account?.provider === "google" && user.email) {
            const dbUser = await prisma.user.findUnique({
              where: { email: user.email.toLowerCase() },
            });
            if (dbUser) {
              token.id = dbUser.id;
              token.role = dbUser.role;
            }
          }
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user && token.id) {
          session.user.id = token.id;
          session.user.role = token.role;
        }
        return session;
      },
      async signIn({ user, account }) {
        if (account?.provider === "google" && user.email) {
          const email = user.email.toLowerCase();
          if (!isAllowedEmail(email)) {
            logSecurityEvent({ type: "LOGIN_DENIED_ALLOWLIST", email });
            return false;
          }
          const existing = await prisma.user.findUnique({
            where: { email },
          });
          if (existing) {
            if (!existing.isActive) {
              logSecurityEvent({ type: "LOGIN_DENIED_DISABLED", email, userId: existing.id });
              return false;
            }
            logSecurityEvent({ type: "LOGIN_SUCCESS", userId: existing.id, email });
          } else {
            const created = await prisma.user.create({
              data: {
                email,
                name: user.name ?? user.email.split("@")[0],
                image: user.image ?? null,
                role: "viewer",
                isActive: true,
              },
            });
            logSecurityEvent({ type: "LOGIN_SUCCESS", userId: created.id, email });
          }
        }
        return true;
      },
    },
    session: {
      strategy: "jwt",
      maxAge: 8 * 60 * 60, // 8 hours for internal tool
      updateAge: 60 * 60, // refresh session every hour
    },
    pages: {
      signIn: "/login",
      error: "/login",
    },
    secret: env.NEXTAUTH_SECRET,
    debug: env.NODE_ENV === "development",
  };
}
