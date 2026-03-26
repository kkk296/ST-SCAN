import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

// Fallback news when API fails
const getFallbackNews = (query: string) => {
  const stockNews = [
    {
      title: "Indian stock market outlook: Key levels to watch",
      description: "Market analysts predict key support and resistance levels for NIFTY and BANK NIFTY indices.",
      url: "https://www.moneycontrol.com",
      source: "Moneycontrol",
      date: new Date().toISOString(),
    },
    {
      title: "FII and DII activity: Latest buying and selling trends",
      description: "Track the latest institutional investor activity in Indian equities.",
      url: "https://www.nseindia.com",
      source: "NSE India",
      date: new Date().toISOString(),
    },
    {
      title: "Top gainers and losers in today's session",
      description: "Check which stocks are leading the gains and declines in today's trading session.",
      url: "https://www.bseindia.com",
      source: "BSE India",
      date: new Date().toISOString(),
    },
    {
      title: "RBI policy updates and market impact",
      description: "Reserve Bank of India's latest policy decisions and their impact on stock markets.",
      url: "https://www.rbi.org.in",
      source: "RBI",
      date: new Date().toISOString(),
    },
    {
      title: "Quarterly earnings season: Key highlights",
      description: "Major companies reporting quarterly results and market expectations.",
      url: "https://economictimes.indiatimes.com",
      source: "Economic Times",
      date: new Date().toISOString(),
    },
  ];

  return stockNews;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || searchParams.get('query');
  const topic = searchParams.get('topic');
  
  try {
    // Build search query
    let searchQuery = query || 'Indian stock market news today';
    
    if (topic) {
      searchQuery = `${topic} India stock market news`;
    }

    // Try web search with timeout
    const zai = await ZAI.create();
    
    const results = await Promise.race([
      zai.functions.invoke('web_search', {
        query: searchQuery,
        num: 10,
      }),
      new Promise<null>((_, reject) => 
        setTimeout(() => reject(new Error('Search timeout')), 5000)
      ),
    ]);
    
    if (results && Array.isArray(results) && results.length > 0) {
      // Filter and format results
      const news = results.map((item: { name: string; snippet: string; url: string; date: string; host_name: string }) => ({
        title: item.name,
        description: item.snippet,
        url: item.url,
        source: item.host_name,
        date: item.date,
      }));
      
      return NextResponse.json({
        success: true,
        data: news,
        timestamp: new Date().toISOString(),
      });
    }
    
    // Fallback to static news
    return NextResponse.json({
      success: true,
      data: getFallbackNews(searchQuery),
      timestamp: new Date().toISOString(),
      fallback: true,
    });
    
  } catch (error) {
    console.error('News API error:', error);
    
    // Return fallback news instead of error
    return NextResponse.json({
      success: true,
      data: getFallbackNews(query || 'stock market'),
      timestamp: new Date().toISOString(),
      fallback: true,
    });
  }
}
