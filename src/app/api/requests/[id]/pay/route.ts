import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const paymentRequest = await prisma.paymentRequest.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, email: true, name: true } },
      },
    });

    if (!paymentRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Verify recipient
    if (paymentRequest.recipientEmail !== session.user.email) {
      return NextResponse.json(
        { error: "Only the recipient can pay this request" },
        { status: 403 }
      );
    }

    // Check status
    if (paymentRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: "This request is not pending" },
        { status: 400 }
      );
    }

    // Check expiration
    if (new Date() > paymentRequest.expiresAt) {
      await prisma.paymentRequest.update({
        where: { id },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { error: "This request has expired and cannot be paid" },
        { status: 400 }
      );
    }

    // Simulate payment processing (2-3 second delay)
    await new Promise((resolve) =>
      setTimeout(resolve, 2000 + Math.random() * 1000)
    );

    // Update status to PAID
    const updated = await prisma.paymentRequest.update({
      where: { id, status: "PENDING" },
      data: { status: "PAID" },
      include: {
        sender: { select: { id: true, email: true, name: true } },
        recipient: { select: { id: true, email: true, name: true } },
      },
    });

    return NextResponse.json({ success: true, request: updated });
  } catch (error) {
    console.error("Pay request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
