"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, DollarSign, User, FileText, Copy, Check, Loader2, Ban, XCircle, CreditCard } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { formatCurrency, formatDate, getTimeRemaining } from "@/lib/utils";
import type { PaymentRequestWithUsers } from "@/types";

function StatusBadge({ status }: { status: string }) {
  const cls = `badge badge-${status.toLowerCase()}`;
  const icons: Record<string, string> = { PENDING: "🟡", PAID: "✅", DECLINED: "❌", EXPIRED: "⏰", CANCELLED: "🚫" };
  return <span className={cls}>{icons[status]} {status}</span>;
}

export default function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const router = useRouter();
  const [request, setRequest] = useState<PaymentRequestWithUsers | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [showConfirm, setShowConfirm] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [remaining, setRemaining] = useState<ReturnType<typeof getTimeRemaining> | null>(null);
  const [origin, setOrigin] = useState("");

  const fetchRequest = async () => {
    try {
      const res = await fetch(`/api/requests/${id}`);
      if (!res.ok) { router.push("/dashboard"); return; }
      const data = await res.json();
      setRequest(data);
    } catch {
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
    fetchRequest();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Countdown timer
  useEffect(() => {
    if (request?.status === "PENDING") {
      const update = () => setRemaining(getTimeRemaining(request.expiresAt));
      update();
      const timer = setInterval(update, 60000);
      return () => clearInterval(timer);
    }
  }, [request]);

  const handleAction = async (action: "pay" | "decline" | "cancel") => {
    setActionLoading(action);
    setShowConfirm(null);
    try {
      const res = await fetch(`/api/requests/${id}/${action}`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        if (action === "pay") {
          setPaymentSuccess(true);
          const confetti = (await import("canvas-confetti")).default;
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#6366f1', '#a855f7', '#ec4899', '#22c55e']
          });
          setTimeout(() => { setPaymentSuccess(false); fetchRequest(); }, 3000);
        } else {
          setRequest(data.request);
        }
      }
    } catch (error) {
      console.error(`${action} failed:`, error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopy = async () => {
    if (!origin) return;
    const link = `${origin}/request/shared/${request?.shareableToken}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner spinner-large" />
      </div>
    );
  }

  if (!request) return null;

  const isSender = request.senderId === session?.user?.id;
  const isRecipient = request.recipientEmail === session?.user?.email;
  const isPending = request.status === "PENDING";

  // Payment success overlay
  if (paymentSuccess) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
        <div className="animate-fade-in-up" style={{ textAlign: "center" }}>
          <div className="animate-checkmark" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--success-bg)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", border: "2px solid var(--success)" }}>
            <Check size={40} color="var(--success)" />
          </div>
          <h2 style={{ fontSize: "28px", fontWeight: 800, marginBottom: "8px" }}>Payment Sent!</h2>
          <p style={{ color: "var(--muted-foreground)", fontSize: "16px" }}>
            {formatCurrency(request.amount)} has been paid to {request.sender?.name || request.sender?.email}
          </p>
        </div>
      </div>
    );
  }

  // Confirmation dialog
  if (showConfirm) {
    return (
      <div className="modal-overlay" onClick={() => setShowConfirm(null)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "12px" }}>
            {showConfirm === "decline" ? "Decline Request?" : "Cancel Request?"}
          </h3>
          <p style={{ color: "var(--muted-foreground)", marginBottom: "24px", fontSize: "14px" }}>
            {showConfirm === "decline"
              ? "Are you sure you want to decline this payment request?"
              : "Are you sure you want to cancel this payment request?"}
          </p>
          <div style={{ display: "flex", gap: "12px" }}>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowConfirm(null)}>
              Go Back
            </button>
            <button
              className="btn-danger"
              style={{ flex: 1 }}
              onClick={() => handleAction(showConfirm as "decline" | "cancel")}
              id={`confirm-${showConfirm}`}
            >
              {showConfirm === "decline" ? "Decline" : "Cancel Request"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", padding: "16px" }}>
      <div className="container" style={{ maxWidth: "600px" }}>
        <Link href="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "var(--muted-foreground)", textDecoration: "none", margin: "24px 0", fontSize: "14px" }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div className="glass-card" style={{ padding: "32px" }}>
          {/* Amount & Status */}
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <p style={{ fontSize: "48px", fontWeight: 800, marginBottom: "12px" }}>
              {formatCurrency(request.amount)}
            </p>
            <StatusBadge status={request.status} />
          </div>

          {/* Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "32px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <User size={18} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>From</p>
                <p style={{ fontSize: "14px" }}>{request.sender?.name || "—"} ({request.sender?.email})</p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <DollarSign size={18} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>To</p>
                <p style={{ fontSize: "14px" }}>{request.recipient?.name || request.recipientEmail}</p>
              </div>
            </div>

            {request.note && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                <FileText size={18} color="var(--muted)" style={{ marginTop: "2px" }} />
                <div>
                  <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>Note</p>
                  <p style={{ fontSize: "14px" }}>{request.note}</p>
                </div>
              </div>
            )}

            {!request.note && (
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <FileText size={18} color="var(--muted)" />
                <div>
                  <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>Note</p>
                  <p style={{ fontSize: "14px", color: "var(--muted)", fontStyle: "italic" }}>No note added</p>
                </div>
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Clock size={18} color="var(--muted)" />
              <div>
                <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>Created</p>
                <p style={{ fontSize: "14px" }}>{formatDate(request.createdAt)}</p>
              </div>
            </div>

            {remaining && (
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <Clock size={18} color={remaining.expired || remaining.total < 86400000 ? "var(--danger)" : "var(--warning)"} />
                <div>
                  <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>Expires</p>
                  <p
                    id="countdown-timer"
                    style={{ fontSize: "14px" }}
                    className={remaining.expired || remaining.total < 86400000 ? "countdown-urgent" : ""}
                  >
                    {remaining.label} — {formatDate(request.expiresAt)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Shareable Link & QR */}
          {isSender && (
            <div style={{ background: "var(--accent)", padding: "24px 16px", borderRadius: "10px", marginBottom: "24px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
              <div style={{ background: "white", padding: "12px", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.1)" }}>
                {origin && request?.shareableToken ? (
                  <QRCodeSVG 
                    value={`${origin}/request/shared/${request.shareableToken}`} 
                    size={160} 
                    level="Q" 
                    includeMargin={false}
                  />
                ) : (
                  <div style={{ width: 160, height: 160, background: "#f0f0f0" }} />
                )}
              </div>
              <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", marginBottom: "8px" }}>
                Scan to pay or copy the link below
              </p>
              
              <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: "16px" }}>
                <span style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase", fontWeight: 600 }}>Shareable Link</span>
                <button onClick={handleCopy} className="btn-secondary" style={{ padding: "6px 12px", fontSize: "12px" }} id="copy-link-detail">
                  {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {isPending && (
            <div style={{ display: "flex", gap: "12px", flexDirection: "column" }}>
              {isRecipient && (
                <>
                  <button
                    className="btn-success"
                    style={{ width: "100%", padding: "14px" }}
                    onClick={() => handleAction("pay")}
                    disabled={!!actionLoading}
                    id="pay-btn"
                  >
                    {actionLoading === "pay" ? <><Loader2 size={18} /> Processing payment...</> : <><CreditCard size={18} /> Pay {formatCurrency(request.amount)}</>}
                  </button>
                  <button
                    className="btn-danger"
                    style={{ width: "100%" }}
                    onClick={() => setShowConfirm("decline")}
                    disabled={!!actionLoading}
                    id="decline-btn"
                  >
                    <XCircle size={16} /> Decline
                  </button>
                </>
              )}
              {isSender && (
                <button
                  className="btn-danger"
                  style={{ width: "100%" }}
                  onClick={() => setShowConfirm("cancel")}
                  disabled={!!actionLoading}
                  id="cancel-btn"
                >
                  <Ban size={16} /> Cancel Request
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
