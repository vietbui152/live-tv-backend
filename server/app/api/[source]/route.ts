import { NextResponse } from "next/server";
import { getSourceData } from "@/lib/sources";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Allow up to 60s for crawling (Render/Railway)

export async function GET(
  request: Request,
  { params }: { params: Promise<{ source: string }> }
) {
  const { source } = await params;
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "1";

  try {
    const data = await getSourceData(source, refresh);
    if (!data) {
      return NextResponse.json(
        { error: `Source "${source}" not found` },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Crawl failed" },
      { status: 500 }
    );
  }
}
