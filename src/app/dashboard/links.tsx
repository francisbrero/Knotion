"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownWideNarrow,
  Archive,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Folder,
  Highlighter,
  MessageCircle,
  Settings2,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { api, type RouterInputs } from "~/trpc/react";
import { canComment, isShared } from "~/lib/article";
import {
  type Article,
  articlePath,
  Cover,
  Empty,
  Failure,
  highlights,
  home,
  host,
  Loading,
  Modal,
  Original,
  title,
  When,
} from "../_components/common";
import { SaveButton } from "../_components/Header";
import { ArchiveButton } from "../_components/Archive";
import { conversations, Discussion, Passage } from "../_components/Discussion";
import { useLocation, Page, useReader } from "../_components/reading-context";
import { Share } from "../_components/Share";

const orders = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
  discussion: "Most discussed",
};
type Sort = keyof typeof orders;
type Browse = RouterInputs["links"]["library"];
function order(value: string | null): Sort {
  return value === "oldest" || value === "title" || value === "discussion"
    ? value
    : "newest";
}
function Story({ item, from }: { item: Article; from: string }) {
  const { user } = useReader();
  const owner = item.ownerId === user.id;
  const href = articlePath(item.id, from);
  return (
    <article className="library-row">
      <Link className="story" href={href} scroll={false}>
        <Cover item={item} variant="cover" />
        <div>
          <span className="library-meta">
            <span>{item.author ?? host(item)}</span> ·{" "}
            <When date={item.createdAt} />
            {isShared(item) && (
              <span className="story-people">
                <UsersRound size={14} />
                {owner ? "Shared" : "From " + (item.owner.name ?? "a reader")}
              </span>
            )}
          </span>
          <h2>{title(item)}</h2>
          {item.description && <p>{item.description}</p>}
          {!owner && !canComment(item, user.id) && <small>View only</small>}
        </div>
      </Link>
      <div className="story-links">
        {item._count.comments > 0 && (
          <Link
            href={href}
            scroll={false}
            aria-label={"Discussion on " + title(item)}
          >
            <MessageCircle size={15} />
            {item._count.comments}
          </Link>
        )}
        <Original item={item} />
        <Share link={item} compact />
        <ArchiveButton item={item} />
      </div>
    </article>
  );
}

export default function Library({ journal = false }: { journal?: boolean }) {
  const params = useSearchParams();
  const location = useLocation();
  const base = journal ? highlights : home;
  const [overlay, setOverlay] = useState<"sort" | "filter" | null>(null);
  const close = () => setOverlay(null);
  const sort = order(params.get("sort"));
  const search = params.get("q")?.trim().slice(0, 250) ?? "";
  const tag = params.get("tag") ?? undefined;
  const collection = params.get("collection") ?? undefined;
  const filtered = !!search || !!tag || !!collection;
  const scope =
    params.get("view") === "shared"
      ? "shared"
      : params.get("view") === "archive"
        ? "archive"
        : filtered
          ? "all"
          : "saved";
  const input: Browse = { sort, scope, tag, collection, search };
  const library = api.links.library.useInfiniteQuery(input, {
    enabled: !journal,
    refetchOnWindowFocus: "always",
    getNextPageParam: (page) => page.nextCursor,
  });
  const passages = api.comment.highlights.useInfiniteQuery(input, {
    enabled: journal,
    refetchOnWindowFocus: "always",
    getNextPageParam: (page) => page.nextCursor,
  });
  const tags = api.tags.getAll.useQuery(undefined, {
    enabled: !!tag || overlay === "filter",
  });
  const folders = api.collections.getAll.useQuery(undefined, {
    enabled: !!collection || overlay === "filter",
  });
  const groups = api.collections.incoming.useQuery();
  const joined = groups.data?.filter((row) => row.acceptedAt) ?? [];
  const result = journal ? passages : library;
  const total = result.data?.pages[0]?.total ?? 0;
  const items = library.data?.pages.flatMap((page) => page.items) ?? [];
  const clips = passages.data?.pages.flatMap((page) => page.items) ?? [];
  const threads = conversations([
    ...clips,
    ...new Map(
      passages.data?.pages
        .flatMap((page) => page.replies)
        .map((entry) => [entry.id, entry]),
    ).values(),
  ]);
  const basic = !filtered && !(journal && scope === "shared");
  const collectionTitle =
    folders.data?.find((f) => f.id === collection)?.name ??
    joined.find((i) => i.collection.id === collection)?.collection.name;
  const heading = journal
    ? "Highlights"
    : search
      ? "Search results"
      : tag
        ? "#" + (tags.data?.find((t) => t.id === tag)?.name ?? "Tag")
        : collection
          ? (collectionTitle ?? "Collection")
          : "Library";
  const path = (updates: Record<string, string | null>, reset = false) => {
    const next = new URLSearchParams(reset ? "" : params.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    const query = next.toString();
    return base + (query ? "?" + query : "");
  };
  return (
    <Page ready={!result.isLoading}>
      <div className="paper-width">
        <div
          className={`paper-head ${basic && !journal ? "library-head" : ""}`}
        >
          <h1>
            {heading}
            {(!basic || journal) && !!result.data && <sup>{total}</sup>}
          </h1>
          {!journal && basic && (
            <nav aria-label="Library filter" className="paper-tabs">
              <Link
                href={path({ view: null })}
                aria-current={scope === "saved" ? "page" : undefined}
              >
                Saved
              </Link>
              <Link
                href={path({ view: "archive" })}
                aria-current={scope === "archive" ? "page" : undefined}
              >
                Archive
              </Link>
              <Link
                href={path({ view: "shared" })}
                aria-current={scope === "shared" ? "page" : undefined}
              >
                Shared
              </Link>
            </nav>
          )}
          <div className="head-actions">
            <button
              className="flat"
              aria-label="Filter by collection or tag"
              onClick={() => setOverlay("filter")}
            >
              <SlidersHorizontal size={16} />
              <span>Filter</span>
            </button>
            <button
              className="flat"
              aria-label={"Sort links, " + orders[sort]}
              onClick={() => setOverlay("sort")}
            >
              <ArrowDownWideNarrow size={17} />
              <span>{orders[sort]}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
        {!basic && (
          <div className="filter-status">
            <Link href={base}>
              <ArrowLeft size={15} /> {journal ? "All highlights" : "Library"}
            </Link>
            {search && <span>“{search}”</span>}
            {journal &&
              (collectionTitle ??
                (tag
                  ? "#" + (tags.data?.find((t) => t.id === tag)?.name ?? "Tag")
                  : "Shared links"))}
          </div>
        )}
        {result.isLoading ? (
          <Loading label={journal ? "Loading highlights…" : "Loading links…"} />
        ) : result.isError && !result.data ? (
          <Failure retry={() => void result.refetch()} />
        ) : !total ? (
          !basic ? (
            <Empty heading={journal ? "No highlights found" : "No links found"}>
              <Link href={base} className="secondary">
                Clear filters
              </Link>
            </Empty>
          ) : journal ? (
            <Empty heading="No highlights yet">
              <p>
                Select a passage on a page with the Knotion extension. You can
                also paste a passage into a saved link.
              </p>
              <Link href={home} className="secondary">
                Browse saved links
              </Link>
            </Empty>
          ) : scope === "shared" ? (
            <Empty heading="No shared articles yet">
              <p>
                Choose Share on a saved article or highlight to invite a reader.
                Articles you accept in your Inbox appear here too.
              </p>
              <Link href={home} className="secondary">
                Browse saved links
              </Link>
            </Empty>
          ) : scope === "archive" ? (
            <Empty heading="Your archive is empty">
              <p>
                Archive a link when you’ve finished reading. Its highlights and
                replies stay available.
              </p>
              <Link href={home} className="secondary">
                View saved links
              </Link>
            </Empty>
          ) : (
            <Empty heading="Your reading list is empty">
              <p>
                Save a page here to read it later or share a passage with
                someone.
              </p>
              <SaveButton />
            </Empty>
          )
        ) : journal ? (
          <>
            <div className="paper-key" aria-hidden="true">
              <span>Saved passages</span>
              <span>Discussion</span>
            </div>
            {clips.map((clip, i) => {
              const item = clip.link;
              const folder = item.collections[0]?.collection;
              return (
                <article className="paper-row" key={clip.id}>
                  <div className="clip">
                    <Link
                      className="paper-source"
                      href={articlePath(item.id, location, clip.id)}
                      scroll={false}
                    >
                      <Cover item={item} />
                      <div>
                        <h2>{title(item)}</h2>
                        <p>{item.author ?? host(item)}</p>
                      </div>
                    </Link>
                    <Passage entry={clip} link={item} preview />
                    <div className="cite">
                      <Original item={item} />
                      {folder && (
                        <>
                          ·
                          <Link href={path({ collection: folder.id }, true)}>
                            <Folder size={14} />
                            {folder.name}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="margin-notes">
                    <Discussion
                      link={item}
                      groups={[threads[i] ?? { root: clip, replies: [] }]}
                      margin
                    />
                  </div>
                </article>
              );
            })}
          </>
        ) : (
          items.map((item) => (
            <Story key={item.id} from={location} item={item} />
          ))
        )}
        {result.hasNextPage && (
          <div className="more">
            <button
              className="secondary"
              disabled={result.isFetchingNextPage}
              onClick={() => void result.fetchNextPage()}
            >
              {result.isFetchingNextPage
                ? "Loading…"
                : result.isFetchNextPageError
                  ? "Try again"
                  : "Load more"}
            </button>
          </div>
        )}
      </div>
      {overlay === "sort" && (
        <Modal close={close} name="Sort links">
          <div className="options">
            {Object.entries(orders).map(([value, label]) => (
              <Link key={value} href={path({ sort: value })} onClick={close}>
                {label}
                {sort === value && <Check size={16} />}
              </Link>
            ))}
          </div>
        </Modal>
      )}
      {overlay === "filter" && (
        <Modal name="Filter links" close={close}>
          <div className="options">
            <Link href={home} onClick={close}>
              <BookOpen size={17} />
              Saved links
            </Link>
            <Link href={home + "?view=archive"} onClick={close}>
              <Archive size={17} />
              Archive
            </Link>
            <Link href={highlights} onClick={close}>
              <Highlighter size={17} />
              Highlights
            </Link>
            <Link href={base + "?view=shared"} onClick={close}>
              <UsersRound size={17} />
              Shared links
            </Link>
          </div>
          <h3 className="sheet-section">
            Collections
            <Link href="/dashboard/collections" onClick={close}>
              <Settings2 size={15} />
              Manage
            </Link>
          </h3>
          <div className="options">
            {folders.isLoading && <Loading />}
            {folders.data?.map((f) => (
              <Link
                key={f.id}
                href={path({ collection: f.id }, true)}
                onClick={close}
              >
                {f.visibility === "SHARED" ? (
                  <UsersRound size={16} />
                ) : (
                  <Folder size={16} />
                )}
                {f.name}
                <small>{f._count.links}</small>
              </Link>
            ))}
            {joined.map(({ collection: f }) => (
              <Link
                key={f.id}
                href={path({ collection: f.id, view: "shared" }, true)}
                onClick={close}
              >
                <UsersRound size={16} />
                {f.name}
              </Link>
            ))}
            {!folders.data?.length && !joined.length && !folders.isLoading && (
              <Link href="/dashboard/collections" onClick={close}>
                Create a collection
              </Link>
            )}
          </div>
          <h3 className="sheet-section">
            Tags
            <Link href="/dashboard/tags" onClick={close}>
              <Settings2 size={15} />
              Manage
            </Link>
          </h3>
          <div className="tags">
            {tags.data?.map((t) => (
              <Link key={t.id} href={path({ tag: t.id }, true)} onClick={close}>
                #{t.name}
              </Link>
            ))}
            {tags.data?.length === 0 && (
              <p className="muted">
                Tags you add when saving links will appear here.
              </p>
            )}
          </div>
          {(folders.isError || tags.isError) && (
            <Failure
              retry={() => {
                void tags.refetch();
                void folders.refetch();
              }}
            />
          )}
        </Modal>
      )}
    </Page>
  );
}
