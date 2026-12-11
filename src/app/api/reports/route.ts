import { NextRequest, NextResponse } from 'next/server';
import { ReportRepository } from '@/lib/data/repository';

export async function GET() {
  try {
    const reports = ReportRepository.getAll();
    return NextResponse.json({
      success: true,
      data: reports,
      total: reports.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { property_id, reason, details, reporter_id } = body;

    if (!property_id || !reason) {
      return NextResponse.json(
        { success: false, error: 'property_id and reason are required.' },
        { status: 400 }
      );
    }

    const report = ReportRepository.create({
      property_id,
      reason,
      details,
      reporter_id,
    });

    return NextResponse.json({
      success: true,
      data: report,
      message: 'Thank you. Listing report has been submitted to moderators for investigation.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
