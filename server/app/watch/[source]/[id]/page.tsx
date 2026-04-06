"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Hls from "hls.js";
import Link from "next/link";

interface StreamLink {
  id: string;
  name: string;
  url: string;
  request_headers: { key: string; value: string }[];
}

interface Channel {
  id: string;
  name: string;
  org_metadata: {
    league: string;
    team_a: string;
    team_b: string;
    logo_a: string;
    logo_b: string;
  };
  sources: {
    contents: {
      streams: {
        stream_links: StreamLink[];
      }[];
    }[];
  }[];
}

export default function WatchPage() {
  const params = useParams();
  const sourceId = params.source as string;
  const channelId = params.id as string;

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [channel, setChannel] = useState<Channel | null>(null);
  const [streamLinks, setStreamLinks] = useState<StreamLink[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load channel data
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/${sourceId}`);
        const data = await res.json();
        const channels: Channel[] = data.groups?.[0]?.channels || [];
        const found = channels.find((c) => c.id === channelId);
        if (found) {
          setChannel(found);
          const links =
            found.sources?.[0]?.contents?.[0]?.streams?.[0]?.stream_links || [];
          setStreamLinks(links);
        } else {
          setError("Khong tim thay tran dau");
        }
      } catch {
        setError("Loi tai du lieu");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [sourceId, channelId]);

  // Play stream
  useEffect(() => {
    if (!videoRef.current || streamLinks.length === 0) return;
    const stream = streamLinks[currentIndex];
    if (!stream) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setError(null);
    const video = videoRef.current;

    if (Hls.isSupported()) {
      const hls = new Hls({
        xhrSetup: (xhr) => {
          for (const h of stream.request_headers || []) {
            if (h.key.toLowerCase() !== "referer") {
              try {
                xhr.setRequestHeader(h.key, h.value);
              } catch {}
            }
          }
        },
        enableWorker: true,
        lowLatencyMode: true,
      });

      hls.loadSource(stream.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_, d) => {
        if (d.fatal) {
          if (currentIndex + 1 < streamLinks.length) {
            setCurrentIndex((i) => i + 1);
          } else {
            setError("Tat ca stream deu loi. Thu lam moi.");
          }
        }
      });
      hlsRef.current = hls;
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = stream.url;
      video.addEventListener("loadedmetadata", () => video.play().catch(() => {}));
    } else {
      setError("Trinh duyet khong ho tro HLS");
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [streamLinks, currentIndex]);

  // Refresh streams
  async function refreshStreams() {
    try {
      const res = await fetch(`/api/${sourceId}?refresh=1`);
      const data = await res.json();
      const channels: Channel[] = data.groups?.[0]?.channels || [];
      const found = channels.find((c) => c.id === channelId);
      if (found) {
        const links =
          found.sources?.[0]?.contents?.[0]?.streams?.[0]?.stream_links || [];
        if (links.length > 0) {
          setStreamLinks(links);
          setCurrentIndex(0);
          setError(null);
        }
      }
    } catch {}
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-400">Dang tai...</div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-red-400">{error || "Khong tim thay tran dau"}</p>
        <Link href="/" className="text-emerald-400 underline">Quay lai</Link>
      </div>
    );
  }

  const meta = channel.org_metadata;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Video */}
      <div className="relative bg-black flex-1 flex items-center justify-center">
        <video
          ref={videoRef}
          className="w-full max-h-[80vh]"
          controls
          autoPlay
          playsInline
        />
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={refreshStreams}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg text-sm"
            >
              Lam moi stream
            </button>
          </div>
        )}
      </div>

      {/* Info bar */}
      <div className="bg-[#0f0f23] border-t border-gray-800 px-4 py-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/" className="text-gray-400 hover:text-white text-sm">
              &larr; Quay lai
            </Link>
            <div className="flex-1">
              <h1 className="text-lg font-semibold">
                {meta.team_a} vs {meta.team_b}
              </h1>
              <p className="text-sm text-gray-400">{meta.league}</p>
            </div>
            <button
              onClick={refreshStreams}
              className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded text-xs transition"
            >
              Lam moi
            </button>
          </div>

          {/* Stream selector */}
          <div className="flex flex-wrap gap-2">
            {streamLinks.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setCurrentIndex(i)}
                className={`px-3 py-1.5 rounded text-sm transition ${
                  i === currentIndex
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
