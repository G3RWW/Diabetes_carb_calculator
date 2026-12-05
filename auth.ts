import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { afterFailedAttempt, isLocked, RESET_STATE } from "@/lib/lockout";

class InvalidLogin extends CredentialsSignin {
  code = "invalid";
}
class LockedAccount extends CredentialsSignin {
  code = "locked";
}
class MissingFields extends CredentialsSignin {
  code = "missing";
}

// Lyginama su netikra maiša, kad atsakymo laikas neišduotų, ar paskyra egzistuoja.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("netikras-slaptazodis", 12));

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  logger: {
    // Nesėkmingi prisijungimai yra įprasti ir registruojami duomenų bazėje (NF16).
    error(error) {
      if ((error as { type?: string }).type !== "CredentialsSignin") console.error(error);
    },
  },
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      if (path.startsWith("/login") || path.startsWith("/signup")) return true;
      // API maršrutai patys grąžina 401 JSON atsakymą, o ne nukreipimą į prisijungimo langą.
      if (path.startsWith("/api/")) return true;
      return !!auth?.user;
    },
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.id as string;
      return session;
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || !password) throw new MissingFields();

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          await bcrypt.compare(password, await getDummyHash());
          throw new InvalidLogin();
        }

        const now = new Date();
        // NF16: užblokuotos paskyros slaptažodis net netikrinamas.
        if (isLocked(user, now)) throw new LockedAccount();

        if (!(await bcrypt.compare(password, user.passwordHash))) {
          const next = afterFailedAttempt(user, now);
          await prisma.user.update({ where: { id: user.id }, data: next });
          throw isLocked(next, now) ? new LockedAccount() : new InvalidLogin();
        }

        if (user.failedAttempts !== 0 || user.lockedUntil !== null) {
          await prisma.user.update({ where: { id: user.id }, data: RESET_STATE });
        }
        return { id: String(user.id), email: user.email };
      },
    }),
  ],
});
