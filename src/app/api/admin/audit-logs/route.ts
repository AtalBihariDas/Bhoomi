import { NextResponse } from 'next/server';
import { AuditRepository } from '@/lib/data/repository';

export async function GET() {
  try {
    const logs = AuditRepository.getAll();
    return NextResponse.json({
      success: true,
      data: logs,
      total: logs.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
