import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { format } from "date-fns";

const QUOTES = [
  { text: "A reader lives a thousand lives before he dies.", author: "George R.R. Martin" },
  { text: "Not all those who wander are lost.", author: "J.R.R. Tolkien" },
  { text: "So many books, so little time.", author: "Frank Zappa" },
  { text: "The more that you read, the more things you will know.", author: "Dr. Seuss" },
  { text: "Reading is to the mind what exercise is to the body.", author: "Joseph Addison" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [quote] = useState(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/stats")
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  return (
    <div>
      {/* Hero welcome */}
      <div style={{
        background: "linear-gradient(135deg, rgba(201,168,76,0.08), rgba(74,158,255,0.05), rgba(78,205,196,0.04))",
        border: "1px solid var(--border)",
        borderRadius: "20px",
        padding: "36px 40px",
        marginBottom: "32px",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", right: "40px", top: "50%",
          transform: "translateY(-50%)",
          fontSize: "80px", opacity: 0.07,
        }}>📚</div>
        <div style={{ position: "relative", zIndex: 1 }}>
          <p style={{ color: "var(--gold)", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "6px" }}>
            {greeting}
          </p>
          <h1 style={{
            fontFamily: "var(--font-display)", fontSize: "2.4rem", fontWeight: 700,
            color: "var(--text-primary)", marginBottom: "12px"
          }}>
            Welcome back, {user?.name?.split(" ")[0]} ✦
          </h1>
          <p style={{
            fontStyle: "italic",
            color: "var(--text-secondary)",
            fontSize: "0.95rem",
            maxWidth: "500px",
            lineHeight: 1.6,
          }}>
            "{quote.text}"
            <span style={{ display: "block", marginTop: "6px", fontStyle: "normal", fontSize: "0.8rem", color: "var(--gold)", fontWeight: 500 }}>
              — {quote.author}
            </span>
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {[
          { icon: "📚", label: "Total Books", value: loading ? "—" : stats?.totalBooks || 0, color: "var(--gold)", accent: "var(--gold)" },
          { icon: "👥", label: "Members", value: loading ? "—" : stats?.totalUsers || 0, color: "var(--accent-blue)", accent: "var(--accent-blue)" },
          { icon: "🎭", label: "Events", value: loading ? "—" : stats?.totalEvents || 0, color: "var(--accent-green)", accent: "var(--accent-green)" },
          { icon: "📖", label: "My Uploads", value: loading ? "—" : stats?.myBooks || 0, color: "var(--accent-rose)", accent: "var(--accent-rose)" },
          { icon: "🌐", label: "Online Now", value: onlineUsers?.length || 0, color: "#a78bfa", accent: "#a78bfa" },
        ].map((s) => (
          <div key={s.label} className="stat-card" style={{ "--accent-color": s.accent }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        {/* Recent Books */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold-light)" }}>
              📚 Recent Additions
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate("/books")}>
              View All
            </button>
          </div>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[1,2,3].map(i => <div key={i} className="loading-shimmer" style={{ height: "56px" }} />)}
            </div>
          ) : stats?.recentBooks?.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px", color: "var(--text-muted)" }}>
              <div style={{ fontSize: "2rem", marginBottom: "8px" }}>📭</div>
              <p style={{ fontSize: "0.85rem" }}>No books yet. Be the first to upload!</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: "12px" }} onClick={() => navigate("/upload")}>
                Upload Book
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {stats.recentBooks.map((book) => (
                <div key={book.id}
                  onClick={() => navigate("/books")}
                  style={{
                    display: "flex", alignItems: "center", gap: "14px",
                    padding: "12px 14px",
                    background: "var(--bg-glass)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "var(--border-hover)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                >
                  <div style={{
                    width: "40px", height: "52px",
                    background: book.coverColor || "var(--gold)",
                    borderRadius: "4px",
                    flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "0.6rem", color: "rgba(255,255,255,0.8)",
                    fontWeight: 700, textAlign: "center", padding: "4px",
                    lineHeight: 1.2,
                  }}>
                    📄
                  </div>
                  <div style={{ flex: 1, overflow: "hidden" }}>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {book.title}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--gold)" }}>{book.author}</div>
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {format(new Date(book.uploadedAt), "MMM d")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold-light)" }}>
              🎭 Upcoming Events
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate("/events")}>
              View All
            </button>
          </div>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[1,2,3].map(i => <div key={i} className="loading-shimmer" style={{ height: "60px" }} />)}
            </div>
          ) : stats?.upcomingEvents?.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px", color: "var(--text-muted)" }}>
              <div style={{ fontSize: "2rem", marginBottom: "8px" }}>📅</div>
              <p style={{ fontSize: "0.85rem" }}>No upcoming events. Create one!</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: "12px" }} onClick={() => navigate("/events")}>
                Create Event
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {stats.upcomingEvents.map((ev) => (
                <div key={ev.id}
                  onClick={() => navigate("/events")}
                  style={{
                    display: "flex", alignItems: "center", gap: "14px",
                    padding: "12px 14px",
                    background: "var(--bg-glass)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "var(--border-hover)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                >
                  <div style={{
                    width: "44px", height: "44px", flexShrink: 0,
                    background: ev.coverColor || "var(--accent-blue)",
                    borderRadius: "10px",
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    fontSize: "0.55rem", fontWeight: 700,
                    color: "rgba(255,255,255,0.9)",
                    textTransform: "uppercase", letterSpacing: "0.05em",
                  }}>
                    <span style={{ fontSize: "1rem" }}>
                      {format(new Date(ev.date), "d")}
                    </span>
                    {format(new Date(ev.date), "MMM")}
                  </div>
                  <div style={{ flex: 1, overflow: "hidden" }}>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      {ev.time} · {ev.location}
                    </div>
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                    {ev.attendees?.length || 0}/{ev.capacity}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ marginTop: "24px" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1rem", color: "var(--text-secondary)", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.08em", fontSize: "0.78rem" }}>
          Quick Actions
        </h2>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {[
            { icon: "⬆️", label: "Upload a Book", sub: "Share with the community", path: "/upload", color: "var(--gold)" },
            { icon: "🎭", label: "Create Event", sub: "Host a book event", path: "/events", color: "var(--accent-blue)" },
            { icon: "💬", label: "Start Chat", sub: "Connect with members", path: "/chat", color: "var(--accent-green)" },
            { icon: "🔍", label: "Browse Library", sub: "Discover new books", path: "/books", color: "#a78bfa" },
          ].map((a) => (
            <div key={a.label}
              className="card"
              style={{ flex: "1 1 180px", cursor: "pointer", transition: "all 0.3s" }}
              onClick={() => navigate(a.path)}
              onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "translateY(0)"; }}
            >
              <div style={{ fontSize: "1.8rem", marginBottom: "10px" }}>{a.icon}</div>
              <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)", marginBottom: "4px" }}>{a.label}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{a.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}