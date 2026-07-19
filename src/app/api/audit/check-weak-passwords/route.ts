import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    message: 'Plaintext and initial password checks are deprecated. All passwords are now securely managed by Supabase Auth.',
    status: 'SECURE',
    count: 0,
    cafes: []
  });
}
