import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    message: 'Seeding database via API URL is disabled for security and architecture requirements.',
    status: 'DISABLED'
  });
}

export async function POST() {
  return GET();
}
