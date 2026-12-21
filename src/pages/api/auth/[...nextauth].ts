import { getAuth } from 'firebase-admin/auth';
import NextAuth, { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { ensureFirebaseAdmin } from '@/lib/firebase-admin';

// Extend the Session / JWT types
declare module 'next-auth' {
  interface Session {
    firebaseToken?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    firebaseUid?: string;
  }
}

export const NxtauthOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_WEBCLIENT_ID!,
      clientSecret: process.env.GOOGLE_WEBCLIENT_SECRET!,
    }),
  ],

  // Must be identical in every environment, otherwise the session cookie
  // can't be decoded and logged-in users look logged out.
  secret: process.env.NEXTAUTH_SECRET,

  pages: { signIn: '/login' },

  cookies: {
    sessionToken: {
      name: 'optionxi.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },

  callbacks: {
    async jwt({ token }) {
      // Resolve the Firebase UID once per session and keep it in the JWT.
      // Looking the user up by email keeps existing users on their current UID,
      // so data keyed by uid stays attached. New users get a Firebase account.
      if (!token.firebaseUid && token.email) {
        try {
          ensureFirebaseAdmin();
          const admin = getAuth();
          const firebaseUser =
            (await admin.getUserByEmail(token.email).catch(() => null)) ??
            (await admin.createUser({
              email: token.email,
              emailVerified: true,
              displayName: token.name ?? undefined,
              photoURL: token.picture ?? undefined,
            }));
          token.firebaseUid = firebaseUser.uid;
        } catch (error) {
          console.error('Could not resolve Firebase user for session', error);
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.firebaseUid) {
        try {
          ensureFirebaseAdmin();
          // Custom tokens are signed locally and are valid for 1 hour from creation.
          // A new one is minted on every session read, so the client always gets a fresh one.
          // If your database rules use auth.token.email, pass it as a developer claim:
          //   createCustomToken(token.firebaseUid, { email: token.email })
          session.firebaseToken = await getAuth().createCustomToken(token.firebaseUid);
        } catch (error) {
          console.error('Could not create Firebase custom token', error);
        }
      } else if (session.user) {
        console.error('Firebase UID missing in NextAuth token');
      }
      return session;
    },
  },
};

export default NextAuth(NxtauthOptions);