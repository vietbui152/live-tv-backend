"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface StreamLink {
  id: string;
  name: string;
  url: string;
}

interface Channel {
  id: string;
  name: string;
  labels: { text: string; text_color: string }[];
  sources: {
    contents: {
      streams: {
        stream_links: StreamLink[];
      }[];
    }[];
  }[];
  org_metadata: {
    league: string;
    team_a: string;
    team_b: string;
    logo_a: string;
    logo_b: string;
  };
}

interface SourceInfo {
  id: string;
  name: string;
  color: string;
  logo: string;
}

interface SourceData {
  id: string;
  name: string;
  groups: { channels: Channel[] }[];
}

export default function Home() {
  const [sources, setSources] = useState<SourceInfo[]>([]);
  const [activeSource, setActiveSource] = useState<string>("");
  const [data, setData] = useState<SourceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load source list
  useEffect(() => {
    fetch("/api/sources")
      .then((r) => r.json())
      .then((list: SourceInfo[]) => {
        setSources(list);
        if (list.length > 0) setActiveSource(list[0].id);
      })
      .catch(() => {});
  }, []);

  // Load source data
  const loadData = useCallback(
    async (refresh = false) => {
      if (!activeSource) return;
      setLoading(true);
      setError(null);
      try {
        const url = refresh
          ? `/api/${activeSource}?refresh=1`
          : `/api/${activeSource}`;
        const res = await fetch(url);
        const json = await res.json();
        if (json.error) throw new Error(json.error);
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [activeSource]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto refresh
  useEffect(() => {
    const interval = setInterval(() => loadData(), 60_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const channels = data?.groups?.[0]?.channels || [];
  const leagues = groupByLeague(channels);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-emerald-400">Live TV</h1>
          <p className="text-gray-500 text-sm mt-1">
            {channels.length} tran dau
          </p>
        </div>
        <button
          onClick={() => loadData(true)}
          disabled={loading}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg text-sm font-medium transition"
        >
          {loading ? "Dang tai..." : "Lam moi"}
        </button>
      </header>

      {/* Source tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {sources.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSource(s.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
              activeSource === s.id
                ? "bg-emerald-600 text-white"
                : "bg-[#1a1a3e] text-gray-300 hover:bg-[#252550]"
            }`}
          >
            {s.logo && (
              <img
                src={s.logo}
                alt=""
                className="w-5 h-5 rounded object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            )}
            {s.name}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900/50 border border-red-700 rounded-lg p-4 mb-6">
          <p className="text-red-300">Loi: {error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && channels.length === 0 && (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i}>
              <div className="h-5 bg-gray-800 rounded w-40 mb-3 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="h-28 bg-gray-800 rounded-lg animate-pulse" />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Leagues */}
      {leagues.map(([league, chs]) => (
        <section key={league} className="mb-6">
          <h2 className="text-base font-semibold text-gray-300 mb-3 flex items-center gap-2">
            <span className="text-emerald-400">{league}</span>
            <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded">
              {chs.length}
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {chs.map((ch) => (
              <MatchCard
                key={ch.id}
                channel={ch}
                sourceId={activeSource}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function MatchCard({ channel, sourceId }: { channel: Channel; sourceId: string }) {
  const meta = channel.org_metadata;
  const streamLinks =
    channel.sources?.[0]?.contents?.[0]?.streams?.[0]?.stream_links || [];
  const hasStreams = streamLinks.length > 0;
  const isLive = channel.labels?.[0]?.text_color === "#ff0000";

  const card = (
    <div
      className={`bg-[#1a1a3e] rounded-lg p-4 border border-gray-800 transition hover:border-emerald-600 ${
        hasStreams ? "cursor-pointer" : "opacity-60"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        {isLive ? (
          <span className="flex items-center gap-1.5 text-xs font-medium">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-red-400">LIVE</span>
          </span>
        ) : (
          <span className="text-xs text-blue-400">Sap dien ra</span>
        )}
        <span className="text-xs text-gray-500">{streamLinks.length} link</span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {meta.logo_a && (
            <img
              src={meta.logo_a}
              alt=""
              className="w-7 h-7 object-contain flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <span className="text-sm font-medium truncate">{meta.team_a}</span>
        </div>
        <span className="text-gray-600 text-xs font-bold px-1">VS</span>
        <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
          <span className="text-sm font-medium truncate text-right">
            {meta.team_b}
          </span>
          {meta.logo_b && (
            <img
              src={meta.logo_b}
              alt=""
              className="w-7 h-7 object-contain flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
        </div>
      </div>

      {hasStreams && (
        <div className="mt-3 text-right">
          <span className="text-xs text-emerald-400 font-medium">
            Xem ngay &rarr;
          </span>
        </div>
      )}
    </div>
  );

  if (!hasStreams) return card;
  return <Link href={`/watch/${sourceId}/${channel.id}`}>{card}</Link>;
}

function groupByLeague(channels: Channel[]): [string, Channel[]][] {
  const map = new Map<string, Channel[]>();
  for (const ch of channels) {
    const league = ch.org_metadata?.league || "Unknown";
    if (!map.has(league)) map.set(league, []);
    map.get(league)!.push(ch);
  }
  return Array.from(map.entries());
}
