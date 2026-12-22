import { userText } from "@wellkin/core";

// Reference links (glossary): which sites an exercise may point to and which of their videos can
// play on the exercise's page. Shared by server and web: the capabilities refuse an address the
// list doesn't allow, and the page reads a stored link against the list as it is now, so a site
// taken off it stops being offered. A new address must be one video, so the link takes the user
// straight to it; a channel or playlist stored before stays, as a plain link. Code, not data:
// changing it needs a release and a review.

/** The most reference links one exercise may have. */
export const REFERENCE_LINKS_MAX = 10;
/** The longest a reference link's address may be, in characters. */
export const REFERENCE_URL_MAX = 2000;
/** The longest a reference link's label may be, in characters, once trimmed. */
export const REFERENCE_LABEL_MAX = 100;

/**
 * The address and label a link is written with, as the user typed them: the capabilities' input,
 * and what the dialog checks before sending.
 */
export const referenceLinkFields = {
  url: userText({ max: REFERENCE_URL_MAX }).meta({
    description: `The whole https address, up to ${REFERENCE_URL_MAX} characters, of one video on a site Wellkin allows: YouTube (youtube.com, www.youtube.com or m.youtube.com /watch?v=<id>, /shorts/<id> or /embed/<id>; youtu.be/<id>) or Vimeo (vimeo.com/<number>, www.vimeo.com/<number>, player.vimeo.com/video/<number>). Not a channel, playlist or other page, and not a YouTube live stream (/live/), whose link stops working once the stream ends. When changing a link, the address it already has is kept as it is, even one a new link couldn't have.`,
  }),
  label: userText({ max: REFERENCE_LABEL_MAX })
    .optional()
    .meta({ description: `An optional label, up to ${REFERENCE_LABEL_MAX} characters.` }),
};

/** The rules a reference link can break, as `rule_violation` names them. */
export const ReferenceLinkRule = {
  Required: "required",
  /** Not a web address at all, such as pasted HTML. */
  Invalid: "invalid",
  NotHttps: "not_https",
  /** A site the list doesn't allow, or an address that hides its host (credentials, a port). */
  NotAllowed: "not_allowed",
  /** A live stream, whose link stops working once the stream ends. */
  LiveStream: "live_stream",
  /** A page of an allowed site that isn't one video, such as a channel or a playlist. */
  NotVideo: "not_video",
  TooMany: "too_many",
} as const;
export type ReferenceLinkRule = (typeof ReferenceLinkRule)[keyof typeof ReferenceLinkRule];

interface ReferenceSite {
  /** The site's own name, as the page shows it. */
  name: string;
  /** Exact hostnames, lowercase; a subdomain not listed is another site. */
  hosts: readonly string[];
  /** The path prefix of the site's live streams, which a link may not point to. */
  liveStreams?: string;
  /**
   * The player address for one of the site's videos, built only from the video's id parsed out
   * of the link, never from anything the link holds as is; null for any other page.
   */
  embed?: (url: URL) => string | null;
}

// An id is the only part of a link that reaches a player address, so it must match exactly.
const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d+$/;

/** The one path segment after `prefix`, when it is the whole rest of the path. */
function segmentAfter(path: string, prefix: string): string | undefined {
  if (!path.startsWith(prefix)) return undefined;
  const rest = path.slice(prefix.length);
  return rest.includes("/") ? undefined : rest;
}

function youtubeVideo(url: URL): string | undefined {
  if (url.hostname === "youtu.be") return segmentAfter(url.pathname, "/");
  if (url.pathname === "/watch") return url.searchParams.get("v") ?? undefined;
  return ["/shorts/", "/embed/"]
    .map((prefix) => segmentAfter(url.pathname, prefix))
    .find((id) => id !== undefined);
}

function vimeoVideo(url: URL): string | undefined {
  return url.hostname === "player.vimeo.com"
    ? segmentAfter(url.pathname, "/video/")
    : segmentAfter(url.pathname, "/");
}

const REFERENCE_SITES: readonly ReferenceSite[] = [
  {
    name: "YouTube",
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    liveStreams: "/live/",
    embed(url) {
      const id = youtubeVideo(url);
      return id !== undefined && YOUTUBE_ID.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null;
    },
  },
  {
    name: "Vimeo",
    hosts: ["vimeo.com", "www.vimeo.com", "player.vimeo.com"],
    embed(url) {
      const id = vimeoVideo(url);
      // dnt: Vimeo's player sets no tracking cookies.
      return id !== undefined && VIMEO_ID.test(id)
        ? `https://player.vimeo.com/video/${id}?dnt=1`
        : null;
    },
  },
];

type Parsed = { url: URL; site: ReferenceSite } | { rule: ReferenceLinkRule };

function parse(typed: string): Parsed {
  if (!URL.canParse(typed)) return { rule: ReferenceLinkRule.Invalid };
  const url = new URL(typed);
  if (url.protocol !== "https:") return { rule: ReferenceLinkRule.NotHttps };
  // Credentials and a port could make an allowed hostname read as something it isn't.
  if (url.username !== "" || url.password !== "" || url.port !== "") {
    return { rule: ReferenceLinkRule.NotAllowed };
  }
  const site = REFERENCE_SITES.find(({ hosts }) => hosts.includes(url.hostname));
  if (!site) return { rule: ReferenceLinkRule.NotAllowed };
  if (site.liveStreams !== undefined && url.pathname.startsWith(site.liveStreams)) {
    return { rule: ReferenceLinkRule.LiveStream };
  }
  return { url, site };
}

/**
 * The address to store for what the user typed, written as the browser would, or the rule it
 * breaks: it must be a whole https address of one video on an allowed site. `kept`, the address
 * a link being changed has now, may stay though it isn't one video: a channel or playlist added
 * before videos were required.
 */
export function checkReferenceUrl(
  typed: string,
  kept?: string,
): { url: string } | { rule: ReferenceLinkRule } {
  const parsed = parse(typed);
  if ("rule" in parsed) return parsed;
  const url = parsed.url.href;
  const video = (parsed.site.embed?.(parsed.url) ?? null) !== null;
  if (!video && url !== kept) {
    return { rule: ReferenceLinkRule.NotVideo };
  }
  return { url };
}

/** What a stored link is today: its site and, for one video, the player to load on request. */
export interface Reference {
  site: string;
  embed: string | null;
}

/**
 * A stored link read against the list as it is now, or null when its site is no longer allowed:
 * then it is shown as text, never as a link.
 */
export function referenceOf(url: string): Reference | null {
  const parsed = parse(url);
  if ("rule" in parsed) return null;
  return { site: parsed.site.name, embed: parsed.site.embed?.(parsed.url) ?? null };
}
