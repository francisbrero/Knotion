import "~/styles/globals.css";
import type { Metadata } from "next";
import { getServerAuthSession } from "~/server/auth";
import { NextAuthProvider } from "./_components/auth/Provider";

export const metadata: Metadata = {
  title: { default: "Knotion", template: "%s · Knotion" },
  description:
    "Save articles, highlight passages and discuss them with your reading group.",
  icons: { icon: "/knotion.svg" },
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
