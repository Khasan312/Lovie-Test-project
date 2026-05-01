"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search, LogOut, Send, Inbox, Filter, ArrowRight, Clock } from "lucide-react";
import { formatCurrency, timeAgo, getTimeRemaining } from "@/lib/utils";
import type { PaymentRequestWithUsers } from "@/types";

const STATUS_OPTIONS = ["ALL", "PENDING", "PAID", "DECLINED", "EXPIRED", "CANCELLED"] as const;

function StatusBadge({ status }: { status: string }) {
  const cls = `badge badge-${status.toLowerCase()}`;
  const icons: Record<string, string> = {
    PENDING: "🟡",
    PAID: "✅",
    DECLINED: "❌",
    EXPIRED: "⏰",
    CANCELLED: "🚫",
  };
  return <span className={cls}>{icons[status] || ""} {status}</span>;
}

function RequestCard({ request, type }: { request: PaymentRequestWithUsers; type: string }) {
  const router = useRouter();
  const amount = formatCurrency(request.amount);
  const person = type === "outgoing" ? request.recipientEmail : (request.sender?.name || request.sender?.email);
  const remaining = request.status === "PENDING" ? getTimeRemaining(request.expiresAt) : null;

  return (
    <div
      className="glass-card"
      style={{ padding: "20px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}
      onClick={() => router.push(`/request/${request.id}`)}
      id={`request-card-${request.id}`}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "20px", fontWeight: 800 }}>{amount}</span>
          <StatusBadge status={request.status} />
        </div>
        <p style={{ fontSize: "14px", color: "var(--muted-foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {type === "outgoing" ? "To: " : "From: "}{person}
        </p>
        {request.note && (
          <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            &quot;{request.note}&quot;
          </p>
        )}
        <div style={{ display: "flex", gap: "12px", marginTop: "8px", fontSize: "12px", color: "var(--muted)" }}>
          <span>{timeAgo(request.createdAt)}</span>
          {remaining && !remaining.expired && (
            <span className={remaining.total < 86400000 ? "countdown-urgent" : ""} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={12} /> {remaining.label}
            </span>
          )}
        </div>
      </div>
      <ArrowRight size={18} color="var(--muted)" />
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<"outgoing" | "incoming">("outgoing");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [requests, setRequests] = useState<PaymentRequestWithUsers[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type: tab });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/requests?${params}`);
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error("Failed to fetch requests:", error);
    } finally {
      setLoading(false);
    }
  }, [tab, statusFilter, search]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status === "authenticated") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchRequests();
    }
  }, [status, fetchRequests, router]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (status === "authenticated") fetchRequests();
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  if (status === "loading") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner spinner-large" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Navbar */}
      <nav style={{ padding: "16px 0", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, background: "rgba(255,255,255,0.9)", backdropFilter: "blur(20px)", zIndex: 40 }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/dashboard" style={{ textDecoration: "none" }}>
            <h1 style={{ fontSize: "22px", fontWeight: 800 }}>
              <span className="gradient-text">Pay</span>Request
            </h1>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "14px", color: "var(--muted-foreground)", display: "none" }} className="hidden-mobile">
              {session?.user?.email}
            </span>
            <Link href="/request/new" className="btn-primary" style={{ padding: "10px 20px", fontSize: "13px" }} id="new-request-btn">
              <Plus size={16} /> New Request
            </Link>
            <button
              onClick={async () => { await signOut({ redirect: false }); router.push("/login"); }}
              className="btn-secondary"
              style={{ padding: "10px", minWidth: "auto" }}
              id="sign-out-btn"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </nav>

      <main className="container" style={{ padding: "32px 16px" }}>
        <h2 style={{ fontSize: "28px", fontWeight: 800, marginBottom: "8px" }}>Dashboard</h2>
        <p style={{ color: "var(--muted-foreground)", marginBottom: "32px" }}>Manage your payment requests</p>

        {/* Tabs */}
        <div className="tab-container" style={{ marginBottom: "24px", width: "fit-content" }}>
          <button
            className={`tab ${tab === "outgoing" ? "tab-active" : ""}`}
            onClick={() => { setTab("outgoing"); setStatusFilter("ALL"); }}
            id="tab-outgoing"
          >
            <Send size={14} style={{ marginRight: "6px", display: "inline" }} />
            Outgoing
          </button>
          <button
            className={`tab ${tab === "incoming" ? "tab-active" : ""}`}
            onClick={() => { setTab("incoming"); setStatusFilter("ALL"); }}
            id="tab-incoming"
          >
            <Inbox size={14} style={{ marginRight: "6px", display: "inline" }} />
            Incoming
          </button>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 250px" }}>
            <Search size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input
              id="search-input"
              type="text"
              className="input-field"
              style={{ paddingLeft: "40px" }}
              placeholder={`Search by ${tab === "outgoing" ? "recipient" : "sender"} email...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Filter size={16} style={{ position: "absolute", left: "14px", color: "var(--muted)", zIndex: 1, pointerEvents: "none" }} />
            <select
              id="status-filter"
              className="input-field"
              style={{ paddingLeft: "40px", minWidth: "160px", cursor: "pointer", appearance: "auto" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s === "ALL" ? "All Statuses" : s.charAt(0) + s.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Request List */}
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
            <div className="spinner spinner-large" />
          </div>
        ) : requests.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>
              {tab === "outgoing" ? "📤" : "📥"}
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>No requests yet</h3>
            <p style={{ color: "var(--muted-foreground)", marginBottom: "24px" }}>
              {tab === "outgoing"
                ? "Create your first payment request to get started."
                : "You don't have any incoming requests yet."}
            </p>
            {tab === "outgoing" && (
              <Link href="/request/new" className="btn-primary" id="empty-create-btn">
                <Plus size={16} /> Create Request
              </Link>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {requests.map((req) => (
              <RequestCard key={req.id} request={req} type={tab} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
