import { NextResponse } from "next/server";
import { getSourceList } from "@/lib/sources";

export async function GET() {
  return NextResponse.json(getSourceList());
}
