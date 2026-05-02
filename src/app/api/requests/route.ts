import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createRequestSchema } from "@/lib/validators";
import { RequestStatus } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { recipientEmail, amount, note } = parsed.data;

    // Check self-request
    if (recipientEmail === session.user.email) {
      return NextResponse.json(
        { error: "You cannot send a request to yourself" },
        { status: 400 }
      );
    }

    // Check if recipient exists
    const recipient = await prisma.user.findUnique({
      where: { email: recipientEmail },
    });

    // Create expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create payment request
    const paymentRequest = await prisma.paymentRequest.create({
      data: {
        senderId: session.user.id,
        recipientEmail,
        recipientId: recipient?.id || null,
        amount,
        note: note || null,
        expiresAt,
      },
      include: {
        sender: { select: { id: true, email: true, name: true } },
        recipient: { select: { id: true, email: true, name: true } },
      },
    });

    const baseUrl = process.env.NEXTAUTH_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
    const shareableLink = `${baseUrl}/request/shared/${paymentRequest.shareableToken}`;

    return NextResponse.json(
      { ...paymentRequest, shareableLink },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "outgoing";
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    // Auto-expire pending requests
    await prisma.paymentRequest.updateMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: new Date() },
      },
      data: { status: "EXPIRED" },
    });

    // Build filter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};

    if (type === "outgoing") {
      where.senderId = session.user.id;
    } else {
      where.recipientEmail = session.user.email;
    }

    if (status && status !== "ALL") {
      where.status = status as RequestStatus;
    }

    if (search) {
      if (type === "outgoing") {
        where.recipientEmail = { contains: search, mode: "insensitive" };
      } else {
        where.sender = {
          OR: [
            { email: { contains: search, mode: "insensitive" } },
            { name: { contains: search, mode: "insensitive" } },
          ],
        };
      }
    }

    const requests = await prisma.paymentRequest.findMany({
      where,
      include: {
        sender: { select: { id: true, email: true, name: true } },
        recipient: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate actionable alerts (global count of unpaid incoming requests)
    const alertAggregate = await prisma.paymentRequest.aggregate({
      where: {
        recipientEmail: session.user.email,
        status: "PENDING",
      },
      _count: true,
      _sum: {
        amount: true,
      },
    });

    const pendingAlert = {
      count: alertAggregate._count,
      total: alertAggregate._sum.amount ? Number(alertAggregate._sum.amount) : 0,
    };

    return NextResponse.json({ requests, pendingAlert });
  } catch (error) {
    console.error("List requests error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
