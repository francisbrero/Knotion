"use client";
import type { Session } from "next-auth";
import { SessionProvider, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { TRPCReactProvider } from "~/trpc/react";
import { SignIn } from "./SignInButton";
import { Workspace } from "../Workspace";

function SessionGate({ children }: { children: ReactNode }) {
  const { data } = useSession();
  if (!data?.user.id) return <SignIn />;
  return (
    <TRPCReactProvider key={data.user.id}>
      <Workspace user={data.user}>{children}</Workspace>
    </TRPCReactProvider>
  );
}

export function NextAuthProvider({
  session,
  children,
}: {
  session: Session | null;
  children: ReactNode;
}) {
  const path = usePathname();
  if (path === "/privacy" || path === "/support" || path === "/chrome")
    return children;
  return (
    <SessionProvider session={session}>
      <SessionGate>{children}</SessionGate>
    </SessionProvider>
  );
}
