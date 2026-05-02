import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const userEmail = session.user.email;
    
    if (!userEmail) {
      return NextResponse.json({ error: "User email is required" }, { status: 400 });
    }

    // Fetch recent payment requests involving the user
    const requests = await prisma.paymentRequest.findMany({
      where: {
        OR: [
          { senderId: userId },
          { recipientEmail: userEmail }
        ]
      },
      orderBy: { createdAt: "desc" },
      include: {
        sender: { select: { name: true, email: true } },
        recipient: { select: { name: true, email: true } }
      },
      take: 50 // Fetch enough to find distinct contacts
    });

    const contactsMap = new Map<string, { email: string; name?: string; initial: string }>();

    for (const req of requests) {
      // If user is the sender, the contact is the recipient
      if (req.senderId === userId) {
        if (!contactsMap.has(req.recipientEmail)) {
          const name = req.recipient?.name;
          const initial = name ? name.charAt(0).toUpperCase() : req.recipientEmail.charAt(0).toUpperCase();
          contactsMap.set(req.recipientEmail, { email: req.recipientEmail, name: name || undefined, initial });
        }
      } 
      // If user is the recipient, the contact is the sender
      else if (req.recipientEmail === userEmail) {
        if (req.sender && !contactsMap.has(req.sender.email)) {
          const name = req.sender.name;
          const initial = name ? name.charAt(0).toUpperCase() : req.sender.email.charAt(0).toUpperCase();
          contactsMap.set(req.sender.email, { email: req.sender.email, name: name || undefined, initial });
        }
      }
    }

    // Convert map to array and take top 10
    const contacts = Array.from(contactsMap.values()).slice(0, 10);

    return NextResponse.json({ contacts });
  } catch (error) {
    console.error("Fetch contacts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
