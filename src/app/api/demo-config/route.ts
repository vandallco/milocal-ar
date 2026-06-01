import { NextResponse } from 'next/server';
import { getDemoConfig, shouldShowDemoMode } from '@/lib/demo-mode';

export async function GET() {
  try {
    const config = await getDemoConfig();
    const shouldShow = await shouldShowDemoMode();
    return NextResponse.json({
      demoMode: config.demoMode,
      launchDate: config.launchDate,
      shouldShow,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

