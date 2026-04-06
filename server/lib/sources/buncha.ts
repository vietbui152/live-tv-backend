import * as cheerio from "cheerio";
import type { Source, BunchaJson } from "../types";
import { buildChannel, buildBunchaJson } from "../helpers";

const BASE_URL = "https://bunchatv1.mobi";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const CONCURRENCY = 5;

interface MatchSummary {
  id: string;
  teamA: string;
  teamB: string;
  logoA: string;
  logoB: string;
  league: string;
  isLive: boolean;
  thumbnail: string;
  time: string;
  detailUrl: string;
}

async function crawlMatchList(): Promise<MatchSummary[]> {
  const res = await fetch(`${BASE_URL}/truc-tiep`, {
    headers: { "User-Agent": USER_AGENT },
  });
  const html = await res.text();
  const $ = cheerio.load(html);
  const matches: MatchSummary[] = [];

  $(".link-match-full").each((_, el) => {
    const $el = $(el);
    const href = $el.find("a.link-match-main").attr("href");
    if (!href) return;

    const teamA = $el.find(".club-left .name-club span").text().trim();
    const teamB = $el.find(".club-right .name-club span").text().trim();
    if (!teamA || !teamB) return;

    matches.push({
      id: href.split("/").pop() || "",
      teamA,
      teamB,
      logoA: $el.find(".club-left .logo-club img").attr("src") || "",
      logoB: $el.find(".club-right .logo-club img").attr("src") || "",
      league: $el.find(".name-tour span").text().trim() || "Unknown",
      isLive: $el.find(".live-red").length > 0,
      thumbnail: $el.find(".img-absolute-head img").attr("src") || "",
      time: $el.find(".span-time span").text().trim(),
      detailUrl: `${BASE_URL}${href}`,
    });
  });

  return matches;
}

async function extractStreams(detailUrl: string) {
  const res = await fetch(detailUrl, {
    headers: { "User-Agent": USER_AGENT },
  });
  const html = await res.text();
  const $ = cheerio.load(html);
  const streams: { name: string; url: string; headers: { key: string; value: string }[] }[] = [];
  const seen = new Set<string>();

  $("[data-fileurl]").each((_, el) => {
    const url = $(el).attr("data-fileurl")?.trim();
    if (url && url.includes(".m3u8") && !seen.has(url)) {
      seen.add(url);
      streams.push({
        name: `Link ${streams.length + 1}`,
        url,
        headers: [
          { key: "Referer", value: detailUrl },
          { key: "User-Agent", value: "Mozilla/5.0" },
        ],
      });
    }
  });

  if (streams.length === 0) {
    const regex = /file:\s*["'](https?:\/\/[^"']+\.m3u8[^"']*)["']/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(html)) !== null) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        streams.push({
          name: `Link ${streams.length + 1}`,
          url: m[1],
          headers: [
            { key: "Referer", value: detailUrl },
            { key: "User-Agent", value: "Mozilla/5.0" },
          ],
        });
      }
    }
  }

  return streams;
}

export const bunchaSource: Source = {
  id: "buncha",
  name: "Bún Chả TV",
  color: "#1cb57a",
  logo: "https://kaytee1012.github.io/buncha_logo.png",

  async crawl(): Promise<BunchaJson> {
    const summaries = await crawlMatchList();
    console.log(`[buncha] Found ${summaries.length} matches`);

    const channels = [];
    for (let i = 0; i < summaries.length; i += CONCURRENCY) {
      const batch = summaries.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        batch.map(async (s) => {
          const streams = await extractStreams(s.detailUrl).catch(() => []);
          return buildChannel({ ...s, streams });
        })
      );
      for (const r of results) {
        if (r.status === "fulfilled") channels.push(r.value);
      }
    }

    return buildBunchaJson(this.id, this.name, this.color, this.logo, channels);
  },
};
