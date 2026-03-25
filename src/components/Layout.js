import React, { useState, useEffect, useRef } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { formatDistanceToNow } from "date-fns";

const NAV_ITEMS = [
  { to: "/", icon: "🏛️", label: "Dashboard", end: true },
  { to: "/books", icon: "📚", label: "Library" },
  { to: "/upload", icon: "⬆️", label: "Upload Book" },
  { to: "/events", icon: "🎭", label: "Events" },
  { to: "/chat", icon: "💬", label: "Messages" },
];

const AVATAR_COLORS = ["#c9a84c", "#4a9eff", "#4ecdc4", "#ff6b9d", "#a78bfa", "#34d399"];

export default function Layout() {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const avatarColor = AVATAR_COLORS[user?.name?.charCodeAt(0) % AVATAR_COLORS.length] || "#c9a84c";

  useEffect(() => {
    axios.get("/api/notifications").then((res) => setNotifications(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on("new_book", () => {
      axios.get("/api/notifications").then((res) => setNotifications(res.data)).catch(() => {});
    });
    socket.on("new_event", () => {
      axios.get("/api/notifications").then((res) => setNotifications(res.data)).catch(() => {});
    });
    socket.on("receive_message", (msg) => {
      if (msg.toId === user?.id) {
        setUnreadMsgCount((c) => c + 1);
      }
    });
    return () => {
      socket.off("new_book");
      socket.off("new_event");
      socket.off("receive_message");
    };
  }, [socket, user]);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleNotifClick = async () => {
    setShowNotif((v) => !v);
    if (unreadCount > 0) {
      await axios.post("/api/notifications/read-all").catch(() => {});
      setNotifications((ns) => ns.map((n) => ({ ...n, read: true })));
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">📖</div>
          <h1>Virtual Library</h1>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.label === "Messages" && unreadMsgCount > 0 && (
                <span className="nav-badge">{unreadMsgCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div
            className="user-avatar"
            style={{ background: avatarColor }}
          >
            {user?.avatar || "?"}
          </div>
          <div className="user-info">
            <div className="name">{user?.name}</div>
            <div className="role">{user?.role}</div>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            🚪
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        {/* Topbar */}
        <header className="topbar" style={{ position: "relative" }}>
          <div ref={notifRef} style={{ position: "relative" }}>
            <button className="topbar-icon-btn" onClick={handleNotifClick}>
              🔔
              {unreadCount > 0 && (
                <span className="topbar-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
              )}
            </button>

            {showNotif && (
              <div className="notif-panel">
                <div className="notif-header">
                  <span>🔔 Notifications</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                    {unreadCount} new
                  </span>
                </div>
                {notifications.length === 0 ? (
                  <div style={{ padding: "24px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                    No notifications yet
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`notif-item ${!n.read ? "unread" : ""}`}>
                      <div className="notif-msg">
                        {n.type === "new_book" ? "📚 " : "🎭 "}
                        {n.message}
                      </div>
                      <div className="notif-time">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              className="user-avatar"
              style={{ width: 36, height: 36, fontSize: "0.72rem", background: avatarColor }}
            >
              {user?.avatar}
            </div>
            <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)", fontWeight: 500 }}>
              {user?.name}
            </span>
          </div>
        </header>

        <div className="page-container">
          <Outlet />
        </div>
      </div>
    </div>
  );
}