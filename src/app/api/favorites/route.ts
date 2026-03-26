import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Get all favorites
export async function GET() {
  try {
    const favorites = await db.favoriteStock.findMany({
      orderBy: { createdAt: 'desc' },
    });
    
    return NextResponse.json({
      success: true,
      data: favorites,
    });
  } catch (error) {
    console.error('Error fetching favorites:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch favorites',
    }, { status: 500 });
  }
}

// POST - Add a favorite
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { symbol, name } = body;
    
    if (!symbol) {
      return NextResponse.json({
        success: false,
        error: 'Symbol is required',
      }, { status: 400 });
    }
    
    // Check if already exists
    const existing = await db.favoriteStock.findUnique({
      where: { symbol },
    });
    
    if (existing) {
      return NextResponse.json({
        success: true,
        data: existing,
        message: 'Already in favorites',
      });
    }
    
    const favorite = await db.favoriteStock.create({
      data: {
        symbol,
        name: name || symbol,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: favorite,
    });
  } catch (error) {
    console.error('Error adding favorite:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to add favorite',
    }, { status: 500 });
  }
}

// DELETE - Remove a favorite
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol');
    
    if (!symbol) {
      return NextResponse.json({
        success: false,
        error: 'Symbol is required',
      }, { status: 400 });
    }
    
    await db.favoriteStock.delete({
      where: { symbol },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Removed from favorites',
    });
  } catch (error) {
    console.error('Error removing favorite:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to remove favorite',
    }, { status: 500 });
  }
}
