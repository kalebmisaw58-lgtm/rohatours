import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { isStaffAuthorized } from '@/lib/auth';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://rohatours.vercel.app';

function setCorsHeaders(response) {
    response.headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    response.headers.set('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Staff-Token');
    return response;
}

export async function OPTIONS() {
    const res = new NextResponse(null, { status: 200 });
    return setCorsHeaders(res);
}

function isAuthorized(request) {
    return isStaffAuthorized(request);
}

// GET — fetch all messages (staff only)
export async function GET(request) {
    if (!isAuthorized(request)) {
        const res = NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
        return setCorsHeaders(res);
    }

    try {
        const { db } = await connectToDatabase();
        const messages = await db.collection('messages')
            .find({})
            .sort({ createdAt: -1 })
            .limit(500)
            .toArray();

        const res = NextResponse.json(messages, { status: 200 });
        return setCorsHeaders(res);
    } catch (error) {
        console.error('Messages API error:', error);
        const res = NextResponse.json({ success: false, error: error.message }, { status: 500 });
        return setCorsHeaders(res);
    }
}

// PATCH — mark a message as read (staff only)
export async function PATCH(request) {
    if (!isAuthorized(request)) {
        const res = NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
        return setCorsHeaders(res);
    }

    try {
        const { ObjectId } = await import('mongodb');
        const body = await request.json().catch(() => ({}));
        const { id } = body;

        if (!id) {
            const res = NextResponse.json({ success: false, message: 'id required' }, { status: 400 });
            return setCorsHeaders(res);
        }

        let objectId;
        try {
            objectId = new ObjectId(id);
        } catch {
            const res = NextResponse.json({ success: false, message: 'Invalid message ID' }, { status: 400 });
            return setCorsHeaders(res);
        }

        const { db } = await connectToDatabase();
        await db.collection('messages').updateOne(
            { _id: objectId },
            { $set: { read: true, readAt: new Date() } }
        );

        const res = NextResponse.json({ success: true }, { status: 200 });
        return setCorsHeaders(res);
    } catch (error) {
        console.error('Message PATCH error:', error);
        const res = NextResponse.json({ success: false, error: error.message }, { status: 500 });
        return setCorsHeaders(res);
    }
}
