import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { format } from "date-fns";

const AVATAR_COLORS = ["#c9a84c", "#4a9eff", "#4ecdc4", "#ff6b9d", "#a78bfa", "#34d399"];
const getColor = (name) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

export default function ChatPage() {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    axios.get("/api/users")
      .then((res) => setUsers(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeUser) return;
    axios.get(`/api/messages/${activeUser.id}`)
      .then((res) => setMessages(res.data))
      .catch(() => {});
  }, [activeUser]);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => {
      if (
        (msg.fromId === activeUser?.id && msg.toId === user?.id) ||
        (msg.fromId === user?.id && msg.toId === activeUser?.id)
      ) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === msg.id);
          return exists ? prev : [...prev, msg];
        });
      }
    };
    socket.on("receive_message", handler);
    return () => socket.off("receive_message", handler);
  }, [socket, activeUser, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text || !activeUser || !socket) return;
    socket.emit("send_message", { fromId: user.id, toId: activeUser.id, text });
    setInput("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const isOnline = (uid) => onlineUsers?.includes(uid);

  return (
    <div>
      <div className="page-header">
        <h1>Messages</h1>
        <p>Chat with library members in real-time</p>
      </div>

      <div className="chat-layout">
        {/* Users sidebar */}
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            💬 Members
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "2px", fontFamily: "var(--font-body)" }}>
              {onlineUsers?.length || 0} online
            </div>
          </div>

          {users.length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem" }}>
              No other members yet
            </div>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className={`chat-user-item ${activeUser?.id === u.id ? "active" : ""}`}
                onClick={() => setActiveUser(u)}
              >
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <div className="user-avatar" style={{ background: getColor(u.name), width: 36, height: 36, fontSize: "0.72rem" }}>
                    {u.avatar}
                  </div>
                  {isOnline(u.id)
                    ? <span className="online-dot" />
                    : <span className="offline-dot" />
                  }
                </div>
                <div style={{ flex: 1, overflow: "hidden" }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {u.name}
                  </div>
                  <div style={{ fontSize: "0.7rem", color: isOnline(u.id) ? "var(--accent-green)" : "var(--text-muted)" }}>
                    {isOnline(u.id) ? "● Online" : "○ Offline"}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Chat area */}
        <div className="chat-main">
          {!activeUser ? (
            <div className="chat-empty">
              <div className="icon">💬</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--text-secondary)" }}>
                Select a member to chat
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center", maxWidth: "240px" }}>
                Connect with fellow book lovers and discuss your favorite reads
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="chat-header">
                <div style={{ position: "relative" }}>
                  <div className="user-avatar" style={{ background: getColor(activeUser.name), width: 36, height: 36, fontSize: "0.72rem" }}>
                    {activeUser.avatar}
                  </div>
                  {isOnline(activeUser.id)
                    ? <span className="online-dot" style={{ bottom: "-2px", left: "26px" }} />
                    : <span className="offline-dot" style={{ bottom: "-2px", left: "26px" }} />
                  }
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{activeUser.name}</div>
                  <div style={{ fontSize: "0.72rem", color: isOnline(activeUser.id) ? "var(--accent-green)" : "var(--text-muted)" }}>
                    {isOnline(activeUser.id) ? "Online" : "Offline"}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", gap: "8px" }}>
                    <div style={{ fontSize: "3rem", opacity: 0.3 }}>📖</div>
                    <div style={{ fontSize: "0.85rem" }}>No messages yet</div>
                    <div style={{ fontSize: "0.75rem" }}>Say hello to {activeUser.name}!</div>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, i) => {
                      const isMine = msg.fromId === user?.id;
                      const showTime = i === 0 || 
                        new Date(msg.timestamp) - new Date(messages[i-1].timestamp) > 300000;
                      return (
                        <React.Fragment key={msg.id}>
                          {showTime && (
                            <div style={{ textAlign: "center", fontSize: "0.7rem", color: "var(--text-muted)", margin: "8px 0" }}>
                              {format(new Date(msg.timestamp), "MMM d, h:mm a")}
                            </div>
                          )}
                          <div style={{ display: "flex", flexDirection: "column", alignItems: isMine ? "flex-end" : "flex-start" }}>
                            <div className={`message-bubble ${isMine ? "sent" : "received"}`}>
                              {msg.text}
                              <div className="message-time" style={{ textAlign: isMine ? "right" : "left" }}>
                                {format(new Date(msg.timestamp), "h:mm a")}
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Input */}
              <div className="chat-input-area">
                <textarea
                  ref={textareaRef}
                  className="chat-input"
                  rows={1}
                  placeholder={`Message ${activeUser.name}...`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  className="chat-send-btn"
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  style={{ opacity: input.trim() ? 1 : 0.5 }}
                >
                  ➤
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}