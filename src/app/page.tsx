import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Shield, Zap, Clock } from "lucide-react";

export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Navbar */}
      <nav style={{ padding: "20px 0", borderBottom: "1px solid var(--border)" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1 style={{ fontSize: "24px", fontWeight: 800 }}>
            <span className="gradient-text">Pay</span>Request
          </h1>
          <div style={{ display: "flex", gap: "12px" }}>
            <Link href="/login" className="btn-secondary">Sign In</Link>
            <Link href="/register" className="btn-primary">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <main className="container" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "80px 16px" }}>
        <div style={{ marginBottom: "16px" }}>
          <span className="badge badge-paid" style={{ fontSize: "14px", padding: "6px 16px" }}>✨ Simple P2P Payments</span>
        </div>
        <h2 style={{ fontSize: "clamp(36px, 6vw, 64px)", fontWeight: 800, lineHeight: 1.1, maxWidth: "700px", marginBottom: "24px" }}>
          Request money from <span className="gradient-text">anyone</span>, instantly
        </h2>
        <p style={{ fontSize: "18px", color: "var(--muted-foreground)", maxWidth: "500px", marginBottom: "40px", lineHeight: 1.6 }}>
          Create payment requests, share them with friends, and track everything in one beautiful dashboard.
        </p>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/register" className="btn-primary" style={{ padding: "16px 32px", fontSize: "16px" }}>
            Start for Free <ArrowRight size={18} />
          </Link>
          <Link href="/login" className="btn-secondary" style={{ padding: "16px 32px", fontSize: "16px" }}>
            Sign In
          </Link>
        </div>

        {/* Features */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "24px", marginTop: "80px", width: "100%", maxWidth: "900px" }}>
          <div className="glass-card" style={{ padding: "32px", textAlign: "left" }}>
            <Zap size={28} color="var(--primary)" style={{ marginBottom: "16px" }} />
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>Instant Requests</h3>
            <p style={{ color: "var(--muted-foreground)", fontSize: "14px", lineHeight: 1.6 }}>Create and send payment requests in seconds with shareable links.</p>
          </div>
          <div className="glass-card" style={{ padding: "32px", textAlign: "left" }}>
            <Shield size={28} color="var(--success)" style={{ marginBottom: "16px" }} />
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>Secure Payments</h3>
            <p style={{ color: "var(--muted-foreground)", fontSize: "14px", lineHeight: 1.6 }}>Bank-grade security with encrypted transactions and secure authentication.</p>
          </div>
          <div className="glass-card" style={{ padding: "32px", textAlign: "left" }}>
            <Clock size={28} color="var(--warning)" style={{ marginBottom: "16px" }} />
            <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px" }}>Smart Expiration</h3>
            <p style={{ color: "var(--muted-foreground)", fontSize: "14px", lineHeight: 1.6 }}>Requests auto-expire after 7 days, keeping your dashboard clean.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer style={{ padding: "24px 0", borderTop: "1px solid var(--border)", textAlign: "center" }}>
        <p style={{ color: "var(--muted)", fontSize: "14px" }}>© 2026 PayRequest. Built with ❤️ for Lovie Interview.</p>
      </footer>
    </div>
  );
}
