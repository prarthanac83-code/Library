import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import toast from "react-hot-toast";
import { formatDistanceToNow, format } from "date-fns";

const GENRES = ["All","Fiction","Non-Fiction","Science","History","Philosophy","Biography","Technology","Art","General"];

export default function BooksPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("All");
  const [sort, setSort] = useState("newest");
  const [selectedBook, setSelectedBook] = useState(null);
  const [showViewer, setShowViewer] = useState(false);

  const fetchBooks = () => {
    const params = new URLSearchParams({ search, genre, sort });
    axios.get(`/api/books?${params}`)
      .then((res) => setBooks(res.data))
      .catch(() => toast.error("Failed to load books"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBooks(); }, [search, genre, sort]);

  useEffect(() => {
    if (!socket) return;
    socket.on("new_book", fetchBooks);
    socket.on("book_deleted", fetchBooks);
    socket.on("book_liked", (data) => {
      setBooks((bs) => bs.map((b) => b.id === data.bookId ? { ...b, likes: data.likes } : b));
    });
    return () => { socket.off("new_book"); socket.off("book_deleted"); socket.off("book_liked"); };
  }, [socket]);

  const handleLike = async (e, bookId) => {
    e.stopPropagation();
    try {
      await axios.post(`/api/books/${bookId}/like`);
    } catch { toast.error("Failed"); }
  };

  const handleDelete = async (e, bookId) => {
    e.stopPropagation();
    if (!window.confirm("Delete this book?")) return;
    try {
      await axios.delete(`/api/books/${bookId}`);
      toast.success("Book deleted");
      setBooks((bs) => bs.filter((b) => b.id !== bookId));
      if (selectedBook?.id === bookId) { setShowViewer(false); setSelectedBook(null); }
    } catch (err) {
      toast.error(err.response?.data?.error || "Delete failed");
    }
  };

  const openBook = async (book) => {
    setSelectedBook(book);
    setShowViewer(true);
    try { await axios.get(`/api/books/${book.id}`); } catch {}
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div>
      <div className="page-header">
        <h1>Library Collection</h1>
        <p>Browse and read books uploaded by the community</p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap", alignItems: "center" }}>
        <div className="search-bar" style={{ flex: "1", minWidth: "220px", maxWidth: "360px" }}>
          <span className="search-icon">🔍</span>
          <input
            placeholder="Search by title, author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          style={{ width: "160px" }}
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
        >
          {GENRES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select
          className="form-select"
          style={{ width: "160px" }}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest First</option>
          <option value="popular">Most Viewed</option>
          <option value="liked">Most Liked</option>
        </select>
        <div style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
          {books.length} book{books.length !== 1 ? "s" : ""}
        </div>
      </div>

      {loading ? (
        <div className="books-grid">
          {[...Array(8)].map((_, i) => (
            <div key={i} style={{ background: "var(--bg-card)", borderRadius: "var(--radius)", overflow: "hidden", border: "1px solid var(--border)" }}>
              <div className="loading-shimmer" style={{ height: "180px" }} />
              <div style={{ padding: "16px" }}>
                <div className="loading-shimmer" style={{ height: "14px", marginBottom: "8px" }} />
                <div className="loading-shimmer" style={{ height: "12px", width: "60%" }} />
              </div>
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", color: "var(--text-muted)" }}>
          <div style={{ fontSize: "4rem", marginBottom: "16px", opacity: 0.4 }}>📚</div>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--text-secondary)", marginBottom: "8px" }}>
            No books found
          </h3>
          <p style={{ fontSize: "0.875rem" }}>Try adjusting your search or upload a new book</p>
        </div>
      ) : (
        <div className="books-grid">
          {books.map((book) => (
            <div key={book.id} className="book-card" onClick={() => openBook(book)}>
              <div className="book-cover" style={{ background: `linear-gradient(135deg, ${book.coverColor || "#c9a84c"}, ${book.coverColor ? book.coverColor + "88" : "#a07830"})` }}>
                <div style={{
                  position: "absolute", inset: 0,
                  background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 20px)",
                }} />
                <div className="book-cover-text" style={{ position: "relative", zIndex: 2 }}>
                  {book.title.length > 30 ? book.title.substring(0, 30) + "…" : book.title}
                </div>
                <div style={{
                  position: "absolute", bottom: "10px", right: "10px", zIndex: 2,
                  background: "rgba(0,0,0,0.3)", borderRadius: "6px",
                  padding: "2px 8px", fontSize: "0.65rem", color: "rgba(255,255,255,0.8)",
                }}>
                  {book.genre}
                </div>
              </div>

              <div className="book-info">
                <div className="book-title">{book.title}</div>
                <div className="book-author">by {book.author}</div>
                {book.description && (
                  <div style={{
                    fontSize: "0.75rem", color: "var(--text-muted)",
                    marginBottom: "10px", lineHeight: 1.4,
                    display: "-webkit-box", WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical", overflow: "hidden",
                  }}>
                    {book.description}
                  </div>
                )}
                <div className="book-meta">
                  <span>👁 {book.views}</span>
                  <span>💾 {formatFileSize(book.size)}</span>
                  <span>📅 {formatDistanceToNow(new Date(book.uploadedAt), { addSuffix: true })}</span>
                </div>
              </div>

              <div className="book-actions">
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={(e) => { e.stopPropagation(); openBook(book); }}
                >
                  📖 Read
                </button>
                <button
                  className="btn btn-sm"
                  style={{
                    background: book.likes?.includes(user?.id) ? "rgba(201,168,76,0.15)" : "var(--bg-glass)",
                    color: book.likes?.includes(user?.id) ? "var(--gold)" : "var(--text-muted)",
                    border: `1px solid ${book.likes?.includes(user?.id) ? "rgba(201,168,76,0.3)" : "var(--border)"}`,
                    paddingLeft: "10px", paddingRight: "10px",
                  }}
                  onClick={(e) => handleLike(e, book.id)}
                >
                  ♥ {book.likes?.length || 0}
                </button>
                <a
                  href={`http://localhost:5000/uploads/${book.filename}`}
                  download={book.originalName}
                  className="btn btn-sm"
                  style={{ background: "var(--bg-glass)", color: "var(--text-muted)", border: "1px solid var(--border)", paddingLeft: "10px", paddingRight: "10px" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  ⬇️
                </a>
                {book.uploadedBy === user?.id && (
                  <button
                    className="btn btn-danger btn-sm"
                    style={{ paddingLeft: "10px", paddingRight: "10px" }}
                    onClick={(e) => handleDelete(e, book.id)}
                  >
                    🗑
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Book Viewer Modal */}
      {showViewer && selectedBook && (
        <div className="modal-overlay" onClick={() => setShowViewer(false)}>
          <div
            className="modal"
            style={{ maxWidth: "900px", width: "95vw", maxHeight: "95vh" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{selectedBook.title}</h2>
                <div style={{ fontSize: "0.8rem", color: "var(--gold)", marginTop: "4px" }}>
                  by {selectedBook.author}
                </div>
              </div>
              <button className="modal-close" onClick={() => setShowViewer(false)}>✕</button>
            </div>
            <div className="modal-body">
              {selectedBook.description && (
                <div style={{
                  background: "var(--bg-glass)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  padding: "14px 16px",
                  marginBottom: "16px",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  lineHeight: 1.6,
                }}>
                  <span style={{ color: "var(--gold)", fontWeight: 600, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>About</span>
                  <p style={{ marginTop: "6px" }}>{selectedBook.description}</p>
                </div>
              )}
              <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                <span className="tag">📂 {selectedBook.genre}</span>
                <span className="tag">👁 {selectedBook.views} views</span>
                <span className="tag">♥ {selectedBook.likes?.length || 0} likes</span>
                <span className="tag">📤 by {selectedBook.uploaderName}</span>
                <span className="tag">📅 {format(new Date(selectedBook.uploadedAt), "MMM d, yyyy")}</span>
              </div>
              <div className="pdf-viewer-wrapper">
                <div className="pdf-viewer-toolbar">
                  <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    📄 {selectedBook.originalName}
                  </span>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleLike({ stopPropagation: () => {} }, selectedBook.id)}
                    >
                      ♥ Like
                    </button>
                    <a
                      href={`http://localhost:5000/uploads/${selectedBook.filename}`}
                      download={selectedBook.originalName}
                      className="btn btn-primary btn-sm"
                    >
                      ⬇️ Download
                    </a>
                  </div>
                </div>
                <iframe
                  className="pdf-frame"
                  src={`http://localhost:5000/uploads/${selectedBook.filename}`}
                  title={selectedBook.title}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}