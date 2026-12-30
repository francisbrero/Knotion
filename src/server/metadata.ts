import { lookup } from "node:dns";
import { get as httpGet } from "node:http";
import { get as httpsGet } from "node:https";
import { BlockList, isIP } from "node:net";
import metascraper from "metascraper";
import description from "metascraper-description";
import title from "metascraper-title";

const scrape = metascraper([
  title(),
  description(),
  {
    author: [
      ({ htmlDom: $ }) =>
        $('meta[name="author"],meta[property="article:author"]')
          .first()
          .attr("content"),
    ],
    image: [
      ({ htmlDom: $ }) =>
        $('meta[property="og:image"]').first().attr("content"),
      ({ htmlDom: $ }) =>
        $('meta[name="twitter:image"]').first().attr("content"),
    ],
  },
]);

// Bookmarking local pages is fine. Server-side previews only request public
// hosts on ordinary web ports, checking each redirect and the actual socket IP.
const restricted = new BlockList();
for (const [subnet, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const)
  restricted.addSubnet(subnet, prefix);

function loadHead(
  url: URL,
  signal: AbortSignal,
  redirects = 3,
): Promise<{ url: string; html: string }> {
  return new Promise((resolve, reject) => {
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname.startsWith("[") ||
      (isIP(url.hostname) && restricted.check(url.hostname))
    ) {
      reject(new Error("No preview"));
      return;
    }
    const get = url.protocol === "https:" ? httpsGet : httpGet;
    const request = get(
      url,
      {
        signal,
        agent: false,
        family: 4,
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Encoding": "identity",
        },
        lookup(hostname, _, cb) {
          lookup(hostname, 4, (err, address, family) => {
            if (err || restricted.check(address))
              return cb(err ?? new Error("Private address"), "", 4);
            cb(null, address, family);
          });
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (
          status >= 300 &&
          status < 400 &&
          res.headers.location &&
          redirects > 0
        ) {
          res.destroy();
          try {
            resolve(
              loadHead(
                new URL(res.headers.location, url),
                signal,
                redirects - 1,
              ),
            );
          } catch {
            reject(new Error("Invalid redirect"));
          }
          return;
        }
        if (status !== 200 || !res.headers["content-type"]?.includes("html")) {
          res.destroy();
          reject(new Error("No metadata"));
          return;
        }
        let html = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          html += chunk;
          if (html.length > 512_000 || html.includes("</head>")) {
            resolve({ html, url: url.href });
            res.destroy();
          }
        });
        res.on("end", () => resolve({ html, url: url.href }));
        res.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}

export async function metadataFor(value: string): Promise<{
  title?: string;
  description?: string;
  imageUrl?: string;
  author?: string;
}> {
  try {
    const page = await loadHead(new URL(value), AbortSignal.timeout(3500));
    const data = await scrape(page);
    let imageUrl: string | undefined;
    if (data.image && URL.canParse(data.image, page.url)) {
      const image = new URL(data.image, page.url);
      if (
        image.protocol === "https:" &&
        !image.username &&
        !image.password &&
        image.href.length <= 4096
      )
        imageUrl = image.href;
    }
    return {
      title: data.title?.trim().slice(0, 500),
      description: data.description?.trim().slice(0, 3000),
      author: data.author?.trim().slice(0, 160),
      imageUrl,
    };
  } catch {
    // Saving a page must work even behind a paywall or when the site is offline.
    return {};
  }
}
