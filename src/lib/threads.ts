type Note = { id: string; parentId: string | null; linkId: string };

// The web app and clipper both display replies in query order. Resolve each
// parent chain once, even when tied timestamps put a reply before its parent.
// A highlights page can legitimately omit roots that belong on another page.
export function conversations<T extends Note>(notes: T[]) {
  const index = new Map(notes.map((n) => [n.id, n]));
  const groups = new Map(
    notes
      .filter((n) => !n.parentId)
      .map((root) => [root.id, { root, replies: [] as T[] }]),
  );
  const roots = new Map<string, string | null>();
  for (const note of notes) {
    if (!note.parentId) continue;
    let current: T | undefined = note;
    const path: string[] = [];
    while (current?.parentId && !roots.has(current.id)) {
      path.push(current.id);
      roots.set(current.id, null); // Stop at cycles and missing ancestors.
      current = index.get(current.parentId);
      if (current?.linkId !== note.linkId) current = undefined;
    }
    const root = current?.parentId ? roots.get(current.id) : current?.id;
    if (!root) continue;
    for (const id of path) roots.set(id, root);
    groups.get(root)?.replies.push(note);
  }
  return Array.from(groups.values());
}
