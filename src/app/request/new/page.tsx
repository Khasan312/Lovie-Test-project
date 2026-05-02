"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Send, DollarSign, Mail, FileText, ArrowLeft, Check, Copy, Loader2, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

function NewRequestForm() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [recipientEmail, setRecipientEmail] = useState(searchParams.get("email") || "");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [success, setSuccess] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner spinner-large" />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Amount must be greater than $0.00");
      setLoading(false);
      return;
    }
    if (numAmount > 10000) {
      setError("Maximum request amount is $10,000.00");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientEmail, amount: numAmount, note: note || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create request");
        setLoading(false);
        return;
      }

      setSuccess(data);
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (success?.shareableLink) {
      await navigator.clipboard.writeText(success.shareableLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Success state
  if (success) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
        <div className="glass-card animate-fade-in-up" style={{ padding: "40px", maxWidth: "480px", width: "100%", textAlign: "center" }}>
          <div className="animate-checkmark" style={{ width: "64px", height: "64px", borderRadius: "50%", background: "var(--success-bg)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
            <Check size={32} color="var(--success)" />
          </div>
          <h2 style={{ fontSize: "24px", fontWeight: 800, marginBottom: "8px" }}>Request Sent!</h2>
          <p style={{ color: "var(--muted-foreground)", marginBottom: "24px" }}>
            Your payment request for <strong>${parseFloat(success.amount).toFixed(2)}</strong> has been sent to <strong>{success.recipientEmail}</strong>
          </p>

          <div style={{ background: "white", padding: "12px", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.1)", display: "inline-block", marginBottom: "24px" }}>
            <QRCodeSVG 
              value={success.shareableLink} 
              size={160} 
              level="Q" 
              includeMargin={false}
            />
          </div>

          <div style={{ background: "var(--accent)", padding: "16px", borderRadius: "10px", marginBottom: "24px" }}>
            <p style={{ fontSize: "12px", color: "var(--muted)", marginBottom: "8px", textTransform: "uppercase", fontWeight: 600 }}>Shareable Link</p>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input
                id="shareable-link"
                type="text"
                className="input-field"
                readOnly
                value={success.shareableLink}
                style={{ fontSize: "13px" }}
              />
              <button onClick={handleCopy} className="btn-secondary" style={{ padding: "10px 16px", minWidth: "auto", whiteSpace: "nowrap" }} id="copy-link-btn">
                {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
              </button>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", flexDirection: "column" }}>
            <Link href={`/request/${success.id}`} className="btn-primary" style={{ width: "100%" }} id="view-request-btn">
              <ExternalLink size={16} /> View Request
            </Link>
            <Link href="/dashboard" className="btn-secondary" style={{ width: "100%" }}>
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ width: "100%", maxWidth: "480px" }}>
        <Link href="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "var(--muted-foreground)", textDecoration: "none", marginBottom: "24px", fontSize: "14px" }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <form onSubmit={handleSubmit} className="glass-card" style={{ padding: "32px" }}>
          <h2 style={{ fontSize: "24px", fontWeight: 800, marginBottom: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Send size={22} className="gradient-text" /> New Request
          </h2>
          <p style={{ color: "var(--muted-foreground)", marginBottom: "28px", fontSize: "14px" }}>Request a payment from someone.</p>

          {error && (
            <div id="form-error" style={{ padding: "12px 16px", background: "var(--danger-bg)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "10px", color: "var(--danger)", fontSize: "14px", marginBottom: "20px" }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "var(--muted-foreground)" }}>Recipient Email</label>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
              <input
                id="recipient-email"
                type="email"
                className="input-field"
                style={{ paddingLeft: "40px" }}
                placeholder="friend@example.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "var(--muted-foreground)" }}>Amount (USD)</label>
            <div style={{ position: "relative" }}>
              <DollarSign size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
              <input
                id="request-amount"
                type="number"
                className="input-field"
                style={{ paddingLeft: "40px" }}
                placeholder="0.00"
                step="0.01"
                min="0.01"
                max="10000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px" }}>Max: $10,000.00</p>
          </div>

          <div style={{ marginBottom: "28px" }}>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "var(--muted-foreground)" }}>
              Note <span style={{ fontWeight: 400, color: "var(--muted)" }}>(optional)</span>
            </label>
            <div style={{ position: "relative" }}>
              <FileText size={16} style={{ position: "absolute", left: "14px", top: "14px", color: "var(--muted)" }} />
              <textarea
                id="request-note"
                className="input-field"
                style={{ paddingLeft: "40px", minHeight: "80px", resize: "vertical" }}
                placeholder="What's this for? e.g., Dinner split"
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px", textAlign: "right" }}>{note.length}/500</p>
          </div>

          <button
            id="submit-request"
            type="submit"
            className="btn-primary"
            style={{ width: "100%", padding: "14px", fontSize: "15px" }}
            disabled={loading}
          >
            {loading ? <><Loader2 size={18} /> Sending...</> : <><Send size={16} /> Send Request</>}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function NewRequestPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner spinner-large" />
      </div>
    }>
      <NewRequestForm />
    </Suspense>
  );
}
