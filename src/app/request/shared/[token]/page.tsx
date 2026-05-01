"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Clock, DollarSign, User, FileText, CreditCard, XCircle, Loader2, Check, LogIn } from "lucide-react";
import { formatCurrency, formatDate, getTimeRemaining } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const cls = `badge badge-${status.toLowerCase()}`;
  const icons: Record<string, string> = { PENDING: "🟡", PAID: "✅", DECLINED: "❌", EXPIRED: "⏰", CANCELLED: "🚫" };
  return <span className={cls}>{icons[status]} {status}</span>;
}

interface SharedRequest {
  id: string;
  amount: string;
  note: string | null;
  senderName: string | null;
  senderEmail: string;
  recipientEmail: string;
  status: string;
  createdAt: string;
  expiresAt: string;
}

export default function SharedRequestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data: session } = useSession();
  const [request, setRequest] = useState<SharedRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/requests/shared/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setRequest(data);
      })
      .catch(() => setError("Failed to load request"))
      .finally(() => setLoading(false));
  }, [token]);

  const remaining = request?.status === "PENDING" ? getTimeRemaining(request.expiresAt) : null;
  const isRecipient = session?.user?.email === request?.recipientEmail;
  const isPending = request?.status === "PENDING";

  const handlePay = async () => {
    if (!request) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/requests/${request.id}/pay`, { method: "POST" });
      if (res.ok) {
        setPaymentSuccess(true);
        const confetti = (await import("canvas-confetti")).default;
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#a855f7', '#ec4899', '#22c55e']
        });
        setTimeout(() => {
          setPaymentSuccess(false);
          // Refresh
          fetch(`/api/requests/shared/${token}`)
            .then((r) => r.json())
            .then((d) => setRequest(d));
        }, 3000);
      }
    } catch { /* ignore */ } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!request) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/requests/${request.id}/decline`, { method: "POST" });
      if (res.ok) {
        fetch(`/api/requests/shared/${token}`)
          .then((r) => r.json())
          .then((d) => setRequest(d));
      }
    } catch { /* ignore */ } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner spinner-large" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
        <div className="glass-card" style={{ padding: "40px", textAlign: "center", maxWidth: "400px" }}>
          <p style={{ fontSize: "48px", marginBottom: "16px" }}>🔍</p>
          <h2 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px" }}>Request Not Found</h2>
          <p style={{ color: "var(--muted-foreground)" }}>{error || "This request does not exist or has been removed."}</p>
          <Link href="/" className="btn-primary" style={{ marginTop: "24px", display: "inline-flex" }}>Go Home</Link>
        </div>
      </div>
    );
  }

  if (paymentSuccess) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="animate-fade-in-up" style={{ textAlign: "center" }}>
          <div className="animate-checkmark" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--success-bg)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", border: "2px solid var(--success)" }}>
            <Check size={40} color="var(--success)" />
          </div>
          <h2 style={{ fontSize: "28px", fontWeight: 800, marginBottom: "8px" }}>Payment Sent!</h2>
          <p style={{ color: "var(--muted-foreground)" }}>{formatCurrency(request.amount)} paid to {request.senderName}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ maxWidth: "500px", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: 800 }}>
            <span className="gradient-text">Pay</span>Request
          </h1>
        </div>

        <div className="glass-card" style={{ padding: "32px" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <p style={{ fontSize: "42px", fontWeight: 800, marginBottom: "12px" }}>
              {formatCurrency(request.amount)}
            </p>
            <StatusBadge status={request.status} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "28px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <User size={16} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)" }}>Requested by</p>
                <p style={{ fontSize: "14px" }}>{request.senderName} ({request.senderEmail})</p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <DollarSign size={16} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)" }}>Requested from</p>
                <p style={{ fontSize: "14px" }}>{request.recipientEmail}</p>
              </div>
            </div>

            {request.note && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                <FileText size={16} color="var(--muted)" style={{ marginTop: "2px" }} />
                <div>
                  <p style={{ fontSize: "12px", color: "var(--muted)" }}>Note</p>
                  <p style={{ fontSize: "14px" }}>{request.note}</p>
                </div>
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Clock size={16} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)" }}>Created</p>
                <p style={{ fontSize: "14px" }}>{formatDate(request.createdAt)}</p>
              </div>
            </div>

            {remaining && (
              <p style={{ fontSize: "13px", textAlign: "center" }} className={remaining.total < 86400000 ? "countdown-urgent" : ""}>
                ⏱ {remaining.label}
              </p>
            )}
          </div>

          {/* Actions */}
          {isPending && isRecipient && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <button className="btn-success" style={{ width: "100%", padding: "14px" }} onClick={handlePay} disabled={actionLoading} id="shared-pay-btn">
                {actionLoading ? <><Loader2 size={18} /> Processing...</> : <><CreditCard size={18} /> Pay {formatCurrency(request.amount)}</>}
              </button>
              <button className="btn-danger" style={{ width: "100%" }} onClick={handleDecline} disabled={actionLoading} id="shared-decline-btn">
                <XCircle size={16} /> Decline
              </button>
            </div>
          )}

          {isPending && !session && (
            <Link href={`/login?callbackUrl=/request/shared/${token}`} className="btn-primary" style={{ width: "100%", padding: "14px", display: "flex", justifyContent: "center" }} id="login-to-pay">
              <LogIn size={18} /> Log in to Pay
            </Link>
          )}

          {isPending && session && !isRecipient && (
            <p style={{ textAlign: "center", fontSize: "14px", color: "var(--muted)" }}>
              This request is for {request.recipientEmail}. Only the recipient can pay or decline.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
