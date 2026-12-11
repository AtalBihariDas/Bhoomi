import { NextRequest, NextResponse } from 'next/server';
import { InquiryRepository, PropertyRepository } from '@/lib/data/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const listerId = searchParams.get('listerId');

    if (!listerId) {
      return NextResponse.json(
        { success: false, error: 'listerId parameter is required to view received inquiries.' },
        { status: 400 }
      );
    }

    const inquiries = InquiryRepository.getForLister(listerId);

    return NextResponse.json({
      success: true,
      data: inquiries,
      total: inquiries.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { property_id, sender_name, sender_email, sender_phone, message, scheduled_date, sender_id } = body;

    if (!property_id || !sender_name || !sender_phone || !message) {
      return NextResponse.json(
        { success: false, error: 'Property ID, your name, phone number, and message are required.' },
        { status: 400 }
      );
    }

    const property = PropertyRepository.getById(property_id);
    if (!property) {
      return NextResponse.json({ success: false, error: 'Property not found.' }, { status: 404 });
    }

    const inquiry = InquiryRepository.create({
      property_id,
      sender_id,
      sender_name,
      sender_email: sender_email || `${sender_name.toLowerCase().replace(/\s+/g, '')}@lead.in`,
      sender_phone,
      message,
      scheduled_date,
    });

    return NextResponse.json({
      success: true,
      data: inquiry,
      message: 'Your inquiry has been sent to the property owner/agent.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
