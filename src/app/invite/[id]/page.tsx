import { redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";
import { db } from "~/server/db";
import { readerEmail } from "~/server/api/reading";
import { CollectionInvitation } from "../../_components/CollectionInvitation";
import { Unavailable } from "./Unavailable";

export const metadata = { title: "Invitation" };

// An emailed URL is a pointer, never an access token. NextAuth returns to
// this route after sign-in. A GET (including a mail preview) cannot accept.
export default async function Invite({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerAuthSession();
  if (!session) return null;
  const inviteeEmail = readerEmail(session.user);
  if (!inviteeEmail) return <Unavailable />;
  const { id } = await params;
  const where = { id, inviteeEmail };
  const article = await db.linkInvitation.findFirst({
    where,
    select: { linkId: true, focusId: true, acceptedAt: true },
  });
  if (article) {
    const search = new URLSearchParams({ back: "/inbox" });
    if (article.acceptedAt && article.focusId)
      search.set("focus", article.focusId);
    redirect(
      "/dashboard/" +
        encodeURIComponent(article.linkId) +
        "?" +
        search.toString(),
    );
  }
  const invitation = await db.invitation.findFirst({
    where,
    select: {
      id: true,
      role: true,
      acceptedAt: true,
      collection: {
        select: { id: true, name: true, owner: { select: { name: true } } },
      },
    },
  });
  if (!invitation) return <Unavailable />;
  if (invitation.acceptedAt)
    redirect(
      "/dashboard?view=shared&collection=" +
        encodeURIComponent(invitation.collection.id),
    );
  return (
    <main id="reading" tabIndex={-1} className="page">
      <section className="invite-landing">
        <h1>Collection invitation</h1>
        <CollectionInvitation item={invitation} standalone />
      </section>
    </main>
  );
}
