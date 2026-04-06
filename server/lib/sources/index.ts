import type { Source, BunchaJson } from "../types";
import { bunchaSource } from "./buncha";
import { tamquocSource } from "./tamquoc";

// Register all sources here - add new sources to this array
const sources: Source[] = [bunchaSource, tamquocSource];

const sourceMap = new Map(sources.map((s) => [s.id, s]));

// Cache per source
const cache = new Map<string, { data: BunchaJson; time: number }>();
const CACHE_TTL = 60_000; // 1 minute

export function getSourceIds(): string[] {
  return sources.map((s) => s.id);
}

export function getSourceList() {
  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    color: s.color,
    logo: s.logo,
  }));
}

export async function getSourceData(
  sourceId: string,
  forceRefresh = false
): Promise<BunchaJson | null> {
  const source = sourceMap.get(sourceId);
  if (!source) return null;

  const cached = cache.get(sourceId);
  if (!forceRefresh && cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  const data = await source.crawl();
  cache.set(sourceId, { data, time: Date.now() });
  return data;
}
