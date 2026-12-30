import { PrismaAdapter } from "@auth/prisma-adapter";
import {
  getServerSession,
  type DefaultSession,
  type NextAuthOptions,
} from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { existsSync, readFileSync } from "node:fs";
import { env } from "~/env";
import { db } from "~/server/db";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user: DefaultSession["user"] & { id: string };
  }
}

// A local Google credentials file takes precedence over deployment variables.
function googleCredentials() {
  const path = "gcp-oauth.keys.json";
  if (existsSync(path)) {
    type Client = { client_id?: string; client_secret?: string };
    const keys = JSON.parse(readFileSync(path, "utf8")) as {
      installed?: Client;
      web?: Client;
    };
    const client = keys.installed ?? keys.web;
    if (client?.client_id && client.client_secret)
      return { clientId: client.client_id, clientSecret: client.client_secret };
  }
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  };
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  callbacks: {
    session: ({ session, user }) => ({
      ...session,
      user: { ...session.user, id: user.id },
    }),
  },
  providers: [
    GoogleProvider({
      ...googleCredentials(),
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],
};

export const getServerAuthSession = () => getServerSession(authOptions);
