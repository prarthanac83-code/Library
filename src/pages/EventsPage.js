import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import toast from "react-hot-toast";
import { format, isPast } from "date-fns";

const EVENT_TYPES = ["Book Club","Author Talk","Reading Session","Workshop","Discussion","Seminar","General"];
const TYPE_COLORS = {
  "Book Club": "#4a9eff",
  "Author Talk": "#c9a84c",
  "Reading Session": "#4ecdc4",
  "Workshop": "#a78bfa",
  "Discussion": "#ff6b9d",
  "Seminar": "#34d399",
  "General": "#9a9490",
};

export default function EventsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [tab, setTab] = useState("upcoming");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", date: "", time: "18:00",
    location: "Online", capacity: "50", type: "Book Club", tags: "",
  });

  const fetchEvents = () => {
    axios.get("/api/events")
      .then((res) => setEvents(res.data))
      .catch(() => toast.error("Failed to load events"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on("new_event", fetchEvents);
    socket.on("event_deleted", fetchEvents);
    socket.on("event_rsvp", (data) => {
      setEvents((evs) => evs.map((e) => e.id === data.eventId ? { ...e, attendees: data.attendees } : e));
    });
    return () => { socket.off("new_event"); socket.off("event_deleted"); socket.off("event_rsvp"); };
  }, [socket]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date || !form.time) {
      toast.error("Title, date, and time are required");
      return;
    }
    setCreating(true);
    try {
      const tags = form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
      await axios.post("/api/events", { ...form, tags });
      toast.success("🎭 Event created!");
      setShowCreate(false);
      setForm({ title: "", description: "", date: "", time: "18:00", location: "Online", capacity: "50", type: "Book Club", tags: "" });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create event");
    } finally {
      setCreating(false);
    }
  };

  const handleRSVP = async (eventId) => {
    try {
      await axios.post(`/api/events/${eventId}/rsvp`);
    } catch (err) {
      toast.error(err.response?.data?.error || "RSVP failed");
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Delete this event?")) return;
    try {
      await axios.delete(`/api/events/${eventId}`);
      toast.success("Event deleted");
      setEvents((evs) => evs.filter((e) => e.id !== eventId));
    } catch (err) {
      toast.error(err.response?.data?.error || "Delete failed");
    }
  };

  const now = new Date();
  const upcoming = events.filter((e) => !isPast(new Date(`${e.date}T${e.time}`)));
  const past = events.filter((e) => isPast(new Date(`${e.date}T${e.time}`)));
  const displayed = tab === "upcoming" ? upcoming : tab === "past" ? past : events;

  return (
    <div>
      <div className="page-header">
        <h1>Library Events</h1>
        <p>Book clubs, author talks, and reading sessions</p>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
        <div className="tabs">
          {[
            { key: "upcoming", label: `Upcoming (${upcoming.length})` },
            { key: "past", label: `Past (${past.length})` },
            { key: "all", label: `All (${events.length})` },
          ].map((t) => (
            <button key={t.key} className={`tab ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Create Event
        </button>
      </div>

      {loading ? (
        <div className="events-grid">
          {[1,2,3].map(i => (
            <div key={i} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden" }}>
              <div className="loading-shimmer" style={{ height: "100px" }} />
              <div style={{ padding: "16px" }}>
                <div className="loading-shimmer" style={{ height: "14px", marginBottom: "8px" }} />
                <div className="loading-shimmer" style={{ height: "12px", width: "60%" }} />
              </div>
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", color: "var(--text-muted)" }}>
          <div style={{ fontSize: "4rem", marginBottom: "16px", opacity: 0.4 }}>🎭</div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--text-secondary)", marginBottom: "8px" }}>
            No events yet
          </h3>
          <p>Create the first event for the community!</p>
          <button className="btn btn-primary" style={{ marginTop: "16px" }} onClick={() => setShowCreate(true)}>
            Create Event
          </button>
        </div>
      ) : (
        <div className="events-grid">
          {displayed.map((ev) => {
            const color = TYPE_COLORS[ev.type] || "#9a9490";
            const isAttending = ev.attendees?.includes(user?.id);
            const isFull = ev.attendees?.length >= ev.capacity;
            const isOver = isPast(new Date(`${ev.date}T${ev.time}`));

            return (
              <div key={ev.id} className="event-card" style={{ opacity: isOver ? 0.7 : 1 }}>
                <div className="event-header" style={{ background: `linear-gradient(135deg, ${color}22, ${color}11)`, borderBottom: `1px solid ${color}33` }}>
                  <div className="event-type-badge" style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}>
                    {ev.type}
                  </div>
                  {isOver && (
                    <span style={{ float: "right", fontSize: "0.65rem", color: "var(--text-muted)", background: "var(--bg-glass)", padding: "2px 8px", borderRadius: "20px", border: "1px solid var(--border)" }}>
                      Ended
                    </span>
                  )}
                  <h3 className="event-title">{ev.title}</h3>
                  {ev.description && (
                    <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {ev.description}
                    </p>
                  )}
                </div>

                <div className="event-body">
                  <div className="event-detail">
                    <span>📅</span>
                    <span>{format(new Date(ev.date + "T00:00"), "EEEE, MMMM d, yyyy")}</span>
                  </div>
                  <div className="event-detail">
                    <span>🕐</span>
                    <span>{ev.time}</span>
                  </div>
                  <div className="event-detail">
                    <span>📍</span>
                    <span>{ev.location}</span>
                  </div>
                  <div className="event-detail">
                    <span>👤</span>
                    <span>Hosted by {ev.creatorName}</span>
                  </div>
                  {ev.tags?.length > 0 && (
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
                      {ev.tags.map((tag) => (
                        <span key={tag} className="tag" style={{ fontSize: "0.65rem" }}>#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="event-footer">
                  <div>
                    <div className="attendees-count">
                      👥 {ev.attendees?.length || 0} / {ev.capacity} attending
                    </div>
                    <div style={{ marginTop: "4px", background: "var(--bg-glass)", borderRadius: "999px", height: "4px", width: "120px", overflow: "hidden" }}>
                      <div style={{
                        background: isFull ? "#ff6b6b" : color,
                        height: "100%",
                        width: `${Math.min(100, ((ev.attendees?.length || 0) / ev.capacity) * 100)}%`,
                        borderRadius: "999px",
                        transition: "width 0.3s",
                      }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {!isOver && (
                      <button
                        className={`btn btn-sm ${isAttending ? "btn-secondary" : "btn-primary"}`}
                        onClick={() => handleRSVP(ev.id)}
                        disabled={isFull && !isAttending}
                        style={isAttending ? { background: "rgba(78,205,196,0.15)", color: "var(--accent-green)", border: "1px solid rgba(78,205,196,0.3)" } : {}}
                      >
                        {isAttending ? "✓ Going" : isFull ? "Full" : "RSVP"}
                      </button>
                    )}
                    {ev.createdBy === user?.id && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(ev.id)}>
                        🗑
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" style={{ maxWidth: "600px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🎭 Create New Event</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label">Event Title *</label>
                    <input className="form-input" name="title" value={form.title} onChange={handleChange} placeholder="e.g. Monthly Book Club Meeting" required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <input className="form-input" name="date" type="date" value={form.date} onChange={handleChange}
                      min={new Date().toISOString().split("T")[0]} required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Time *</label>
                    <input className="form-input" name="time" type="time" value={form.time} onChange={handleChange} required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Event Type</label>
                    <select className="form-select" name="type" value={form.type} onChange={handleChange}>
                      {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Capacity</label>
                    <input className="form-input" name="capacity" type="number" value={form.capacity}
                      onChange={handleChange} min="1" max="1000" />
                  </div>

                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label">Location</label>
                    <input className="form-input" name="location" value={form.location} onChange={handleChange} placeholder="Online / Physical address" />
                  </div>

                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" name="description" value={form.description} onChange={handleChange}
                      placeholder="What is this event about?" style={{ minHeight: "80px" }} />
                  </div>

                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label className="form-label">Tags (comma separated)</label>
                    <input className="form-input" name="tags" value={form.tags} onChange={handleChange}
                      placeholder="classics, dystopian, fiction" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? "Creating..." : "🎭 Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}