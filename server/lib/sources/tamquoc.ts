import type { Source, BunchaJson } from "../types";
import { buildChannel, buildBunchaJson } from "../helpers";

const API_URL = "https://sv.tamquoctv.xyz/internal/api/matches";

interface TQMatch {
  id: number;
  slug: string;
  title: string;
  tournamentName: string;
  homeClub: { name: string; logoUrl: string };
  awayClub: { name: string; logoUrl: string };
  startTime: string;
  isHighlight: boolean;
  commentator?: {
    nickname: string;
    avatarUrl: string;
    streamSourceSd: string;
    streamSourceHd: string;
    streamSourceFhd: string;
  };
}

function isLive(startTime: string): boolean {
  const matchTime = new Date(startTime).getTime();
  const now = Date.now();
  // Match is "live" if started within the last 3 hours
  return matchTime <= now && now - matchTime < 3 * 60 * 60 * 1000;
}

function formatTime(startTime: string): string {
  const d = new Date(startTime);
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  const mo = (d.getMonth() + 1).toString().padStart(2, "0");
  return `${hh}:${mm} - ${dd}/${mo}`;
}

export const tamquocSource: Source = {
  id: "tamquoc",
  name: "Tam Quốc TV",
  color: "#e74c3c",
  logo: "https://sv2.tamquoc1.live/favicon.png",

  async crawl(): Promise<BunchaJson> {
    const res = await fetch(API_URL, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    const json = await res.json();
    const matches: TQMatch[] = json.data || [];

    console.log(`[tamquoc] Found ${matches.length} matches`);

    const channels = matches
      .filter((m) => m.commentator)
      .map((m) => {
        const c = m.commentator!;
        const streams: { name: string; url: string; headers: { key: string; value: string }[] }[] = [];

        if (c.streamSourceFhd) {
          streams.push({ name: `FHD - ${c.nickname}`, url: c.streamSourceFhd, headers: [] });
        }
        if (c.streamSourceHd) {
          streams.push({ name: `HD - ${c.nickname}`, url: c.streamSourceHd, headers: [] });
        }
        if (c.streamSourceSd) {
          streams.push({ name: `SD - ${c.nickname}`, url: c.streamSourceSd, headers: [] });
        }

        return buildChannel({
          id: m.slug || m.id.toString(),
          teamA: m.homeClub.name,
          teamB: m.awayClub.name,
          league: m.tournamentName,
          time: formatTime(m.startTime),
          isLive: isLive(m.startTime),
          logoA: m.homeClub.logoUrl,
          logoB: m.awayClub.logoUrl,
          thumbnail: c.avatarUrl || "",
          streams,
        });
      });

    return buildBunchaJson(this.id, this.name, this.color, this.logo, channels);
  },
};
