"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search, LogOut, Send, Inbox, Filter, ArrowRight, Clock, Bell } from "lucide-react";
import { formatCurrency, timeAgo, getTimeRemaining } from "@/lib/utils";
import type { PaymentRequestWithUsers } from "@/types";

type Contact = { email: string; name?: string; initial: string };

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
  const personName = type === "outgoing" ? (request.recipient?.name || request.recipientEmail) : (request.sender?.name || request.sender?.email);
  const personEmail = type === "outgoing" ? request.recipientEmail : (request.sender?.email || "");
  const initial = personName ? personName.charAt(0).toUpperCase() : "?";
  const remaining = request.status === "PENDING" ? getTimeRemaining(request.expiresAt) : null;

  return (
    <div
      className="glass-card"
      style={{ padding: "16px", cursor: "pointer", display: "flex", alignItems: "center", gap: "16px" }}
      onClick={() => router.push(`/request/${request.id}`)}
      id={`request-card-${request.id}`}
    >
      <div className="avatar avatar-md">{initial}</div>
      
      <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ overflow: "hidden" }}>
          <p style={{ fontWeight: 600, fontSize: "15px", color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {personName}
          </p>
          <p style={{ fontSize: "13px", color: "var(--muted-foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: "4px" }}>
            {type === "outgoing" ? <Send size={12}/> : <Inbox size={12}/>}
            {type === "outgoing" ? "Sent to " : "Received from "}{personEmail}
          </p>
          {request.note && (
            <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              &quot;{request.note}&quot;
            </p>
          )}
        </div>
        
        <div style={{ textAlign: "right", flexShrink: 0, marginLeft: "12px" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "4px" }}>
            {type === "outgoing" ? "-" : "+"}{amount}
          </div>
          <StatusBadge status={request.status} />
        </div>
      </div>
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
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pendingAlert, setPendingAlert] = useState<{ count: number, total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type: tab });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const [res, contactsRes] = await Promise.all([
        fetch(`/api/requests?${params}`),
        fetch("/api/contacts")
      ]);
      const data = await res.json();
      const contactsData = await contactsRes.json();
      
      setRequests(data.requests || []);
      if (data.pendingAlert) {
        setPendingAlert(data.pendingAlert);
      }
      
      if (contactsData.contacts) {
        setContacts(contactsData.contacts);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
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
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <h1 style={{ fontSize: "22px", fontWeight: 800, margin: 0 }}>
                <span className="gradient-text">Pay</span>Request
              </h1>
            </Link>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "14px", color: "var(--muted-foreground)", display: "none" }} className="hidden-mobile">
              {session?.user?.email}
            </span>
            
            <div 
              style={{ position: "relative", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", width: "36px", height: "36px", borderRadius: "50%", background: "var(--accent)", color: "var(--foreground)" }}
              onClick={() => {
                if (pendingAlert && pendingAlert.count > 0) {
                  setTab("incoming");
                  setStatusFilter("PENDING");
                  document.getElementById("tab-incoming")?.scrollIntoView({ behavior: "smooth" });
                } else {
                  setTab("incoming");
                  document.getElementById("tab-incoming")?.scrollIntoView({ behavior: "smooth" });
                }
              }}
              title={pendingAlert && pendingAlert.count > 0 ? `You have ${pendingAlert.count} unpaid requests` : "No new notifications"}
            >
              <Bell size={18} />
              {pendingAlert && pendingAlert.count > 0 && (
                <span style={{ position: "absolute", top: "-2px", right: "-2px", background: "#ea580c", color: "white", fontSize: "10px", fontWeight: 800, borderRadius: "10px", padding: "2px 6px", border: "2px solid white" }}>
                  {pendingAlert.count}
                </span>
              )}
            </div>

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
        <h2 style={{ fontSize: "28px", fontWeight: 800, marginBottom: "8px" }}>
          Hello, {session?.user?.name || "User"} 👋
        </h2>

        {/* Recent Contacts */}
        {contacts.length > 0 && (
          <div style={{ marginBottom: "32px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "12px", color: "var(--muted-foreground)" }}>Recent Contacts</h3>
            <div className="horizontal-scroll">
              <div 
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", cursor: "pointer", width: "64px", flexShrink: 0 }}
                onClick={() => router.push("/request/new")}
              >
                <div className="avatar avatar-lg" style={{ background: "var(--accent)", color: "var(--primary)" }}>
                  <Search size={24} />
                </div>
                <span style={{ fontSize: "12px", textAlign: "center", color: "var(--primary)", fontWeight: 600 }}>New</span>
              </div>
              
              {contacts.map((c, i) => (
                <div 
                  key={i} 
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", cursor: "pointer", width: "64px", flexShrink: 0 }}
                  onClick={() => router.push(`/request/new?email=${encodeURIComponent(c.email)}`)}
                >
                  <div className="avatar avatar-lg">{c.initial}</div>
                  <span style={{ fontSize: "12px", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: "100%" }}>
                    {c.name ? c.name.split(" ")[0] : c.email.split("@")[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "16px" }}>
          <h3 style={{ fontSize: "20px", fontWeight: 700 }}>Activity</h3>
        </div>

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
