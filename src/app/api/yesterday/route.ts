import { NextResponse } from 'next/server';

// Gateway Finance API configuration
const GATEWAY_URL = "https://internal-api.z.ai";
const API_PREFIX = "/external/finance";

interface YesterdayOHLC {
  symbol: string;
  yestOpen: number;
  yestHigh: number;
  yestLow: number;
  yestClose: number;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol');

  if (!symbol) {
    return NextResponse.json({
      success: false,
      error: 'Symbol is required',
    }, { status: 400 });
  }

  try {
    // Fetch last 5 days of daily data to get yesterday's OHLC
    const url = `${GATEWAY_URL}${API_PREFIX}/v1/markets/stock/history?symbol=${encodeURIComponent(symbol)}&interval=1d&diffandsplits=false`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Z-AI-From': 'Z',
      },
      next: { revalidate: 300 }, // Cache for 5 minutes
    });

    if (!response.ok) {
      throw new Error(`History API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.body || !Array.isArray(data.body) || data.body.length < 2) {
      throw new Error('Insufficient historical data');
    }

    // Sort by date descending (newest first)
    const candles = data.body
      .map((item: { date: number; open: number; high: number; low: number; close: number }) => ({
        date: new Date(item.date * 1000),
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }))
      .sort((a: { date: Date }, b: { date: Date }) => b.date.getTime() - a.date.getTime());

    // The first candle is today (or most recent), second is yesterday
    // But during market hours, the first might be today's incomplete data
    // So we use the second candle as yesterday's complete data
    
    let yesterdayCandle;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (candles[0] && candles[0].date >= today) {
      // First candle is today, use second as yesterday
      yesterdayCandle = candles[1] || candles[0];
    } else {
      // Market is closed, first candle is yesterday
      yesterdayCandle = candles[0];
    }

    const ohlcData: YesterdayOHLC = {
      symbol,
      yestOpen: parseFloat((yesterdayCandle?.open || 0).toFixed(2)),
      yestHigh: parseFloat((yesterdayCandle?.high || 0).toFixed(2)),
      yestLow: parseFloat((yesterdayCandle?.low || 0).toFixed(2)),
      yestClose: parseFloat((yesterdayCandle?.close || 0).toFixed(2)),
    };

    return NextResponse.json({
      success: true,
      data: ohlcData,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Yesterday OHLC API error:', error);

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch yesterday OHLC data',
      data: null,
    }, { status: 500 });
  }
}
