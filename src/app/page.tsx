import { redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";

export default async function Home() {
  if (await getServerAuthSession()) redirect("/dashboard");
  return null;
}
