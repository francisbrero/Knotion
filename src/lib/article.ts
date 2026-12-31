type Grants = { invitations: { role: string }[] };
type Article = Grants & {
  ownerId: string;
  _count: { invitations: number };
  collections: {
    collection: Grants & {
      name: string;
      visibility: string;
      _count: { invitations: number };
    };
  }[];
};

// Shared by the web app and clipper. Server authorization lives in reading.ts.
export function canComment(article: Article, userId: string) {
  const allows = (grant: { role: string }) =>
    grant.role === "COMMENT" || grant.role === "EDIT";
  return (
    article.ownerId === userId ||
    article.invitations.some(allows) ||
    article.collections.some(({ collection }) =>
      collection.invitations.some(allows),
    )
  );
}

function sharedCollections(article: Article) {
  return article.collections.filter(
    ({ collection }) =>
      collection.visibility === "SHARED" ||
      collection._count.invitations > 0 ||
      collection.invitations.length > 0,
  );
}

export function isShared(article: Article) {
  return (
    article._count.invitations > 0 ||
    article.invitations.length > 0 ||
    sharedCollections(article).length > 0
  );
}

export function audienceLabel(article: Article) {
  if (!isShared(article)) return "Only you";
  if (
    article._count.invitations ||
    article.invitations.length ||
    article.collections.some(({ collection }) => collection.invitations.length)
  )
    return "Visible to everyone invited to this article";
  return (
    "Shared with " +
    sharedCollections(article)
      .map(({ collection }) => collection.name)
      .join(", ")
  );
}
