import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Auto-expire if needed
    await prisma.paymentRequest.updateMany({
      where: { id, status: "PENDING", expiresAt: { lte: new Date() } },
      data: { status: "EXPIRED" },
    });

    const paymentRequest = await prisma.paymentRequest.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, email: true, name: true } },
        recipient: { select: { id: true, email: true, name: true } },
      },
    });

    if (!paymentRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Verify access: must be sender or recipient
    const isParty =
      paymentRequest.senderId === session.user.id ||
      paymentRequest.recipientEmail === session.user.email;

    if (!isParty) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json(paymentRequest);
  } catch (error) {
    console.error("Get request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
