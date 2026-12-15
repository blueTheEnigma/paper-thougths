import { NextResponse } from 'next/server';

const VALID_DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const id = (searchParams.get('id') || '').trim();

  if (!id || !VALID_DRIVE_ID_RE.test(id)) {
    return new NextResponse('Invalid image ID', { status: 400 });
  }

  try {
    const driveUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w800`;

    const response = await fetch(driveUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      return new NextResponse('Failed to fetch image from Google Drive', { status: response.status });
    }

    const contentType = response.headers.get('Content-Type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return new NextResponse('Upstream response was not an image', { status: 502 });
    }

    const buffer = await response.arrayBuffer();
    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');

    return new NextResponse(buffer, { headers });
  } catch (error) {
    console.error('Image Proxy Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
