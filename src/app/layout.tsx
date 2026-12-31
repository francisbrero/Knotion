import "~/styles/globals.css";
import type { Metadata } from "next";
import { brandIcon, productName, tagline } from "~/lib/brand";
import { getServerAuthSession } from "~/server/auth";
import { NextAuthProvider } from "./_components/auth/Provider";

export const metadata: Metadata = {
  applicationName: productName,
  title: { default: productName, template: `%s · ${productName}` },
  description: `${tagline} Save articles, highlight passages and discuss them with friends.`,
  icons: { icon: brandIcon },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAuthSession();
  return (
    <html lang="en">
      <body>
        <NextAuthProvider session={session}>{children}</NextAuthProvider>
      </body>
    </html>
  );
}
