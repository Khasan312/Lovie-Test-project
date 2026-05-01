import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    // Auto-expire if needed
    await prisma.paymentRequest.updateMany({
      where: { shareableToken: token, status: "PENDING", expiresAt: { lte: new Date() } },
      data: { status: "EXPIRED" },
    });

    const paymentRequest = await prisma.paymentRequest.findUnique({
      where: { shareableToken: token },
      include: {
        sender: { select: { id: true, email: true, name: true } },
      },
    });

    if (!paymentRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Return public info only
    return NextResponse.json({
      id: paymentRequest.id,
      amount: paymentRequest.amount,
      note: paymentRequest.note,
      senderName: paymentRequest.sender.name,
      senderEmail: paymentRequest.sender.email,
      status: paymentRequest.status,
      recipientEmail: paymentRequest.recipientEmail,
      createdAt: paymentRequest.createdAt,
      expiresAt: paymentRequest.expiresAt,
    });
  } catch (error) {
    console.error("Shared request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
