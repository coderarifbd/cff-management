import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { verifyPermission } from '@/lib/api-auth';

const SIG_KEY = 'invoice_signature';
const SIGNER_NAME_KEY = 'invoice_signer_name';
const MAX_DATA_URL_LENGTH = 700_000; // ~500 KB PNG base64 safety cap

async function verifyLoggedIn(request: Request) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = Object.fromEntries(
      cookieHeader.split(';').map((c) => {
        const [k, ...v] = c.trim().split('=');
        return [k.trim(), v.join('=').trim()];
      })
    );
    const token = cookies['token'];
    if (!token) return false;
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    return Boolean(decoded?.id);
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const ok = await verifyLoggedIn(request);
    if (!ok) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await prisma.appSetting.findMany({
      where: { key: { in: [SIG_KEY, SIGNER_NAME_KEY] } },
    });

    const map = Object.fromEntries(rows.map((r) => [r.key, r.value ?? null]));
    return NextResponse.json({
      signature: map[SIG_KEY] ?? null,
      signerName: map[SIGNER_NAME_KEY] ?? null,
    });
  } catch (error) {
    console.error('Error loading signature setting:', error);
    return NextResponse.json({ error: 'Failed to load signature' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await verifyPermission(request, 'settings', 'EDIT');
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const { signature, signerName } = body as { signature?: string | null; signerName?: string | null };

    if (signature !== undefined && signature !== null) {
      if (typeof signature !== 'string' || !signature.startsWith('data:image/')) {
        return NextResponse.json({ error: 'Invalid signature image format' }, { status: 400 });
      }
      if (signature.length > MAX_DATA_URL_LENGTH) {
        return NextResponse.json({ error: 'Signature image is too large' }, { status: 400 });
      }
    }

    const cleanName = typeof signerName === 'string' ? signerName.trim().slice(0, 100) : '';

    if (signature !== undefined) {
      if (signature === null || signature === '') {
        await prisma.appSetting.deleteMany({ where: { key: SIG_KEY } });
      } else {
        await prisma.appSetting.upsert({
          where: { key: SIG_KEY },
          update: { value: signature },
          create: { key: SIG_KEY, value: signature },
        });
      }
    }

    if (signerName !== undefined) {
      if (!cleanName) {
        await prisma.appSetting.deleteMany({ where: { key: SIGNER_NAME_KEY } });
      } else {
        await prisma.appSetting.upsert({
          where: { key: SIGNER_NAME_KEY },
          update: { value: cleanName },
          create: { key: SIGNER_NAME_KEY, value: cleanName },
        });
      }
    }

    const rows = await prisma.appSetting.findMany({
      where: { key: { in: [SIG_KEY, SIGNER_NAME_KEY] } },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value ?? null]));

    return NextResponse.json({
      signature: map[SIG_KEY] ?? null,
      signerName: map[SIGNER_NAME_KEY] ?? null,
    });
  } catch (error) {
    console.error('Error saving signature setting:', error);
    return NextResponse.json({ error: 'Failed to save signature' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await verifyPermission(request, 'settings', 'EDIT');
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await prisma.appSetting.deleteMany({ where: { key: SIG_KEY } });
    return NextResponse.json({ signature: null });
  } catch (error) {
    console.error('Error deleting signature setting:', error);
    return NextResponse.json({ error: 'Failed to delete signature' }, { status: 500 });
  }
}
