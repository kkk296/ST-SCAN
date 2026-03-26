import { NextResponse } from 'next/server';

// Gateway Finance API configuration
const GATEWAY_URL = "https://internal-api.z.ai";
const API_PREFIX = "/external/finance";

interface HistoryData {
  symbol: string;
  monthHigh: number;
  monthLow: number;
  monthClose: number;
  prevMonthHigh: number;
  prevMonthLow: number;
  prevMonthClose: number;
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
    // Fetch last 2 months of daily data
    const url = `${GATEWAY_URL}${API_PREFIX}/v1/markets/stock/history?symbol=${encodeURIComponent(symbol)}&interval=1d&diffandsplits=false`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Z-AI-From': 'Z',
      },
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (!response.ok) {
      throw new Error(`History API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.body || !Array.isArray(data.body)) {
      throw new Error('Invalid history data format');
    }

    // Parse historical data
    const candles = data.body.map((item: { date: number; high: number; low: number; close: number }) => ({
      date: new Date(item.date * 1000),
      high: item.high,
      low: item.low,
      close: item.close,
    })).sort((a: { date: Date }, b: { date: Date }) => b.date.getTime() - a.date.getTime());

    if (candles.length === 0) {
      throw new Error('No historical data available');
    }

    // Get current month and previous month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Current month data
    const currentMonthCandles = candles.filter((c: { date: Date }) =>
      c.date.getMonth() === currentMonth && c.date.getFullYear() === currentYear
    );

    // Previous month data
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const prevMonthCandles = candles.filter((c: { date: Date }) =>
      c.date.getMonth() === prevMonth && c.date.getFullYear() === prevYear
    );

    // Calculate metrics
    const monthHigh = currentMonthCandles.length > 0
      ? Math.max(...currentMonthCandles.map((c: { high: number }) => c.high))
      : candles[0]?.high || 0;

    const monthLow = currentMonthCandles.length > 0
      ? Math.min(...currentMonthCandles.map((c: { low: number }) => c.low))
      : candles[0]?.low || 0;

    const monthClose = candles[0]?.close || 0;

    const prevMonthHigh = prevMonthCandles.length > 0
      ? Math.max(...prevMonthCandles.map((c: { high: number }) => c.high))
      : monthHigh;

    const prevMonthLow = prevMonthCandles.length > 0
      ? Math.min(...prevMonthCandles.map((c: { low: number }) => c.low))
      : monthLow;

    const prevMonthClose = prevMonthCandles.length > 0
      ? prevMonthCandles[prevMonthCandles.length - 1]?.close
      : candles[candles.length - 1]?.close || monthClose;

    const historyData: HistoryData = {
      symbol,
      monthHigh: parseFloat(monthHigh.toFixed(2)),
      monthLow: parseFloat(monthLow.toFixed(2)),
      monthClose: parseFloat(monthClose.toFixed(2)),
      prevMonthHigh: parseFloat(prevMonthHigh.toFixed(2)),
      prevMonthLow: parseFloat(prevMonthLow.toFixed(2)),
      prevMonthClose: parseFloat(prevMonthClose.toFixed(2)),
    };

    return NextResponse.json({
      success: true,
      data: historyData,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('History API error:', error);

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch historical data',
      data: null,
    }, { status: 500 });
  }
}
