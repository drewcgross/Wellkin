import { describe, expect, test } from "vitest";
import { checkReferenceUrl, ReferenceLinkRule, referenceOf } from "./reference-links.ts";

const YOUTUBE_ID = "dQw4w9WgXcQ";
const YOUTUBE_EMBED = `https://www.youtube-nocookie.com/embed/${YOUTUBE_ID}`;
const VIMEO_EMBED = "https://player.vimeo.com/video/76979871?dnt=1";

describe("checking a reference link's address", () => {
  test("takes an https address on an allowed site, as the browser would write it", () => {
    expect(checkReferenceUrl(`https://www.youtube.com/watch?v=${YOUTUBE_ID}`)).toEqual({
      url: `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
    });
    expect(checkReferenceUrl("https://YouTu.be/dQw4w9WgXcQ")).toEqual({
      url: "https://youtu.be/dQw4w9WgXcQ",
    });
    expect(checkReferenceUrl("https://vimeo.com/76979871")).toEqual({
      url: "https://vimeo.com/76979871",
    });
  });

  test("allows each site's hostnames and no others", () => {
    for (const host of [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
      "vimeo.com",
      "www.vimeo.com",
      "player.vimeo.com",
    ]) {
      expect(checkReferenceUrl(`https://${host}/x`)).not.toEqual({
        rule: ReferenceLinkRule.NotAllowed,
      });
    }
  });

  test("takes one YouTube or Vimeo video, from any of its addresses", () => {
    for (const typed of [
      `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
      `https://m.youtube.com/watch?v=${YOUTUBE_ID}&list=PL123`,
      `https://youtu.be/${YOUTUBE_ID}?si=abc`,
      `https://www.youtube.com/shorts/${YOUTUBE_ID}`,
      `https://www.youtube.com/embed/${YOUTUBE_ID}`,
      "https://vimeo.com/76979871",
      "https://player.vimeo.com/video/76979871",
    ]) {
      expect(checkReferenceUrl(typed)).toEqual({ url: typed });
    }
  });

  test("refuses a channel, a playlist or any other page that isn't one video", () => {
    for (const typed of [
      "https://www.youtube.com/@wellkin",
      "https://www.youtube.com/channel/UC1234567890",
      "https://www.youtube.com/c/wellkin",
      "https://www.youtube.com/playlist?list=PL123",
      "https://www.youtube.com/",
      "https://www.youtube.com/watch?v=tooShort",
      `https://youtu.be/${YOUTUBE_ID}/extra`,
      "https://vimeo.com/wellkin",
      "https://vimeo.com/channels/staffpicks",
      "https://vimeo.com/showcase/123456",
      "https://vimeo.com/channels/staffpicks/76979871",
    ]) {
      expect(checkReferenceUrl(typed)).toEqual({ rule: ReferenceLinkRule.NotVideo });
    }
  });

  test("keeps the address a link already has, though a new link couldn't have it", () => {
    const channel = "https://www.youtube.com/@wellkin";
    expect(checkReferenceUrl(channel, channel)).toEqual({ url: channel });
    expect(checkReferenceUrl("https://vimeo.com/wellkin", channel)).toEqual({
      rule: ReferenceLinkRule.NotVideo,
    });
    expect(checkReferenceUrl("https://example.com/squat", "https://example.com/squat")).toEqual({
      rule: ReferenceLinkRule.NotAllowed,
    });
  });

  test("refuses anything that isn't a web address", () => {
    for (const typed of [
      "",
      "youtube.com/watch?v=dQw4w9WgXcQ",
      `<iframe src="https://www.youtube.com/embed/${YOUTUBE_ID}"></iframe>`,
      '<a href="https://vimeo.com/1">Watch</a>',
      "https://",
    ]) {
      expect(checkReferenceUrl(typed)).toEqual({ rule: ReferenceLinkRule.Invalid });
    }
  });

  test("refuses every scheme but https", () => {
    for (const typed of [
      "javascript:alert(1)",
      "JavaScript://youtube.com/%0Aalert(1)",
      "data:text/html,<script>alert(1)</script>",
      `http://www.youtube.com/watch?v=${YOUTUBE_ID}`,
      "ftp://vimeo.com/1",
      "file:///etc/passwd",
    ]) {
      expect(checkReferenceUrl(typed)).toEqual({ rule: ReferenceLinkRule.NotHttps });
    }
  });

  test("refuses lookalike hosts, credentials and odd ports", () => {
    for (const typed of [
      "https://youtube.com.example.com/watch",
      "https://notyoutube.com/watch",
      "https://youtube.co/watch",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://youtube.com@example.com/watch",
      "https://user:secret@youtube.com/watch",
      "https://youtube.com:8443/watch",
      "https://youtube.com./watch",
      "https://xn--yutube-wqf.com/watch",
      "https://example.com/?u=https://youtube.com",
      "https:\\\\example.com\\youtube.com",
    ]) {
      expect(checkReferenceUrl(typed)).toEqual({ rule: ReferenceLinkRule.NotAllowed });
    }
  });
});

test("refuses a YouTube live stream, whose link stops working once the stream ends", () => {
  for (const typed of [
    `https://www.youtube.com/live/${YOUTUBE_ID}`,
    `https://youtube.com/live/${YOUTUBE_ID}?si=abc`,
    `https://m.youtube.com/live/${YOUTUBE_ID}`,
  ]) {
    expect(checkReferenceUrl(typed)).toEqual({ rule: ReferenceLinkRule.LiveStream });
  }
  // One stored before is shown as text, as a link to a site no longer allowed is.
  expect(referenceOf(`https://www.youtube.com/live/${YOUTUBE_ID}`)).toBeNull();
});

describe("what a stored reference link offers", () => {
  test("a YouTube video plays from youtube-nocookie.com, by its id, from any of its addresses", () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
      `https://youtube.com/watch?feature=share&v=${YOUTUBE_ID}`,
      `https://m.youtube.com/watch?v=${YOUTUBE_ID}`,
      `https://youtu.be/${YOUTUBE_ID}?si=abc`,
      `https://www.youtube.com/shorts/${YOUTUBE_ID}`,
      `https://www.youtube.com/embed/${YOUTUBE_ID}`,
    ]) {
      expect(referenceOf(url)).toEqual({ site: "YouTube", embed: YOUTUBE_EMBED });
    }
  });

  test("a Vimeo video plays from player.vimeo.com without tracking, by its id", () => {
    for (const url of [
      "https://vimeo.com/76979871",
      "https://www.vimeo.com/76979871",
      "https://player.vimeo.com/video/76979871",
    ]) {
      expect(referenceOf(url)).toEqual({ site: "Vimeo", embed: VIMEO_EMBED });
    }
  });

  test("a page of an allowed site that isn't one video is a plain link", () => {
    for (const [url, site] of [
      ["https://www.youtube.com/@wellkin", "YouTube"],
      ["https://www.youtube.com/playlist?list=PL123", "YouTube"],
      ["https://www.youtube.com/watch?v=tooShort", "YouTube"],
      ["https://www.youtube.com/watch?v=%3Cscript%3Ealert(1)", "YouTube"],
      [`https://youtu.be/${YOUTUBE_ID}/extra`, "YouTube"],
      ["https://vimeo.com/channels/staffpicks", "Vimeo"],
      ["https://player.vimeo.com/video/76979871%22onload", "Vimeo"],
    ] as const) {
      expect(referenceOf(url)).toEqual({ site, embed: null });
    }
  });

  test("a link to a site no longer allowed, or no longer an https address, offers nothing", () => {
    expect(referenceOf("https://example.com/squat")).toBeNull();
    expect(referenceOf("http://vimeo.com/76979871")).toBeNull();
    expect(referenceOf("not a link")).toBeNull();
  });
});
