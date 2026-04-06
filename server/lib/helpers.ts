import crypto from "crypto";
import type { BunchaChannel, BunchaJson } from "./types";

export function hash(input: string): string {
  return crypto.createHash("md5").update(input).digest("hex").slice(0, 10);
}

interface ChannelInput {
  id: string;
  teamA: string;
  teamB: string;
  league: string;
  time: string;
  isLive: boolean;
  logoA: string;
  logoB: string;
  thumbnail: string;
  streams: {
    name: string;
    url: string;
    headers?: { key: string; value: string }[];
  }[];
}

export function buildChannel(input: ChannelInput): BunchaChannel {
  const h = hash(input.id);

  return {
    id: `ch-${h}`,
    name: `⚽ ${input.teamA} vs ${input.teamB} | ${input.time}`,
    type: "single",
    display: "thumbnail-only",
    enable_detail: false,
    image: {
      padding: 1,
      background_color: "#ececec",
      display: "contain",
      url: input.thumbnail,
      width: 1600,
      height: 1200,
    },
    labels: [
      {
        text: input.isLive ? "● Live" : "⏳ Sắp Live",
        position: "top-left",
        color: "#00ffffff",
        text_color: input.isLive ? "#ff0000" : "#3498db",
      },
    ],
    sources: [
      {
        id: `src-${h}`,
        name: "Live Stream",
        contents: [
          {
            id: `ct-${h}`,
            name: `${input.teamA} vs ${input.teamB}`,
            streams: [
              {
                id: `st-${h}`,
                name: "Server",
                stream_links: input.streams.map((s, i) => ({
                  id: `lnk-${hash(s.url)}`,
                  name: s.name,
                  type: "hls",
                  default: i === 0,
                  url: s.url,
                  request_headers: s.headers || [],
                })),
              },
            ],
          },
        ],
      },
    ],
    org_metadata: {
      league: input.league,
      team_a: input.teamA,
      team_b: input.teamB,
      logo_a: input.logoA,
      logo_b: input.logoB,
      thumb: input.thumbnail,
    },
  };
}

export function buildBunchaJson(
  id: string,
  name: string,
  color: string,
  logo: string,
  channels: BunchaChannel[]
): BunchaJson {
  return {
    id,
    url: "",
    name,
    color,
    grid_number: 3,
    image: { type: "cover", url: logo },
    groups: [
      {
        id: "live",
        name: "🔴 Live",
        display: "vertical",
        grid_number: 2,
        enable_detail: false,
        channels,
      },
    ],
  };
}
