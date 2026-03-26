import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v7/finance/quote?symbols=^NSEI,^NSEBANK"
    );

    const data = await res.json();

    return NextResponse.json(data.quoteResponse.result);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch data" });
  }
}
