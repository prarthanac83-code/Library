const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:3000", methods: ["GET", "POST"] },
});

const PORT = 5000;
const JWT_SECRET = "library_secret_2024_jwt_key";

// ─── In-memory DB ──────────────────────────────────────────────────────────────
let users = [
  {
    id: "1",
    name: "Alice Johnson",
    email: "alice@library.com",
    password: bcrypt.hashSync("alice123", 10),
    avatar: "AJ",
    joinedAt: new Date("2024-01-15").toISOString(),
    role: "admin",
  },
  {
    id: "2",
    name: "Bob Smith",
    email: "bob@library.com",
    password: bcrypt.hashSync("bob123", 10),
    avatar: "BS",
    joinedAt: new Date("2024-02-20").toISOString(),
    role: "member",
  },
];
let books = [];
let events = [];
let messages = []; // { id, fromId, toId, text, timestamp }
let notifications = []; // { id, userId, type, message, read, createdAt }

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ─── Multer setup ─────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, "uploads");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files allowed"), false);
  },
  limits: { fileSize: 50 * 1024 * 1024 },
});

// ─── Auth middleware ───────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ error: "Invalid credentials" });

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "7d",
  });
  const { password: _, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (users.find((u) => u.email === email))
    return res.status(400).json({ error: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const newUser = {
    id: uuidv4(),
    name,
    email,
    password: hashed,
    avatar: name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase(),
    joinedAt: new Date().toISOString(),
    role: "member",
  };
  users.push(newUser);

  const token = jwt.sign(
    { id: newUser.id, email: newUser.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
  const { password: _, ...safeUser } = newUser;
  res.json({ token, user: safeUser });
});

app.get("/api/auth/me", auth, (req, res) => {
  const user = users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// ─── USER ROUTES ──────────────────────────────────────────────────────────────
app.get("/api/users", auth, (req, res) => {
  const safeUsers = users
    .filter((u) => u.id !== req.user.id)
    .map(({ password, ...u }) => u);
  res.json(safeUsers);
});

// ─── BOOK ROUTES ──────────────────────────────────────────────────────────────
app.post("/api/books", auth, upload.single("pdf"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "PDF required" });
  const { title, author, genre, description, isbn } = req.body;

  const book = {
    id: uuidv4(),
    title,
    author,
    genre: genre || "General",
    description,
    isbn: isbn || "",
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    uploadedBy: req.user.id,
    uploadedAt: new Date().toISOString(),
    views: 0,
    downloads: 0,
    likes: [],
    coverColor: `hsl(${Math.floor(Math.random() * 360)}, 60%, 45%)`,
  };
  books.push(book);

  // Notify all other users
  users
    .filter((u) => u.id !== req.user.id)
    .forEach((u) => {
      notifications.push({
        id: uuidv4(),
        userId: u.id,
        type: "new_book",
        message: `New book uploaded: "${title}"`,
        bookId: book.id,
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

  io.emit("new_book", book);
  res.json(book);
});

app.get("/api/books", auth, (req, res) => {
  const { search, genre, sort } = req.query;
  let result = [...books];

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.description?.toLowerCase().includes(q)
    );
  }
  if (genre && genre !== "All") result = result.filter((b) => b.genre === genre);
  if (sort === "newest")
    result.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  else if (sort === "popular") result.sort((a, b) => b.views - a.views);
  else if (sort === "liked")
    result.sort((a, b) => b.likes.length - a.likes.length);

  const withUploader = result.map((book) => {
    const uploader = users.find((u) => u.id === book.uploadedBy);
    return { ...book, uploaderName: uploader?.name || "Unknown" };
  });
  res.json(withUploader);
});

app.get("/api/books/:id", auth, (req, res) => {
  const book = books.find((b) => b.id === req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  book.views++;
  res.json(book);
});

app.post("/api/books/:id/like", auth, (req, res) => {
  const book = books.find((b) => b.id === req.params.id);
  if (!book) return res.status(404).json({ error: "Not found" });
  const idx = book.likes.indexOf(req.user.id);
  if (idx === -1) book.likes.push(req.user.id);
  else book.likes.splice(idx, 1);
  io.emit("book_liked", { bookId: book.id, likes: book.likes });
  res.json({ likes: book.likes });
});

app.delete("/api/books/:id", auth, (req, res) => {
  const idx = books.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  const book = books[idx];
  if (book.uploadedBy !== req.user.id)
    return res.status(403).json({ error: "Not authorized" });

  const filePath = path.join(__dirname, "uploads", book.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  books.splice(idx, 1);
  io.emit("book_deleted", { bookId: req.params.id });
  res.json({ success: true });
});

// ─── EVENT ROUTES ─────────────────────────────────────────────────────────────
app.post("/api/events", auth, (req, res) => {
  const { title, description, date, time, location, capacity, type, tags } =
    req.body;
  const event = {
    id: uuidv4(),
    title,
    description,
    date,
    time,
    location: location || "Online",
    capacity: parseInt(capacity) || 50,
    type: type || "General",
    tags: tags || [],
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    attendees: [req.user.id],
    coverColor: `hsl(${Math.floor(Math.random() * 360)}, 55%, 42%)`,
  };
  events.push(event);

  users
    .filter((u) => u.id !== req.user.id)
    .forEach((u) => {
      notifications.push({
        id: uuidv4(),
        userId: u.id,
        type: "new_event",
        message: `New event: "${title}" on ${date}`,
        eventId: event.id,
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

  io.emit("new_event", event);
  res.json(event);
});

app.get("/api/events", auth, (req, res) => {
  const withCreator = events.map((e) => {
    const creator = users.find((u) => u.id === e.createdBy);
    return {
      ...e,
      creatorName: creator?.name || "Unknown",
      isAttending: e.attendees.includes(req.user.id),
    };
  });
  res.json(withCreator.sort((a, b) => new Date(a.date) - new Date(b.date)));
});

app.post("/api/events/:id/rsvp", auth, (req, res) => {
  const event = events.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ error: "Not found" });
  const idx = event.attendees.indexOf(req.user.id);
  if (idx === -1) {
    if (event.attendees.length >= event.capacity)
      return res.status(400).json({ error: "Event is full" });
    event.attendees.push(req.user.id);
  } else {
    event.attendees.splice(idx, 1);
  }
  io.emit("event_rsvp", { eventId: event.id, attendees: event.attendees });
  res.json({ attendees: event.attendees });
});

app.delete("/api/events/:id", auth, (req, res) => {
  const idx = events.findIndex((e) => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  if (events[idx].createdBy !== req.user.id)
    return res.status(403).json({ error: "Not authorized" });
  events.splice(idx, 1);
  io.emit("event_deleted", { eventId: req.params.id });
  res.json({ success: true });
});

// ─── CHAT ROUTES ──────────────────────────────────────────────────────────────
app.get("/api/messages/:otherId", auth, (req, res) => {
  const { otherId } = req.params;
  const myId = req.user.id;
  const conv = messages.filter(
    (m) =>
      (m.fromId === myId && m.toId === otherId) ||
      (m.fromId === otherId && m.toId === myId)
  );
  res.json(conv);
});

// ─── NOTIFICATION ROUTES ──────────────────────────────────────────────────────
app.get("/api/notifications", auth, (req, res) => {
  const myNotifs = notifications
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 20);
  res.json(myNotifs);
});

app.post("/api/notifications/read-all", auth, (req, res) => {
  notifications
    .filter((n) => n.userId === req.user.id)
    .forEach((n) => (n.read = true));
  res.json({ success: true });
});

// ─── STATS ROUTE ──────────────────────────────────────────────────────────────
app.get("/api/stats", auth, (req, res) => {
  res.json({
    totalBooks: books.length,
    totalUsers: users.length,
    totalEvents: events.length,
    myBooks: books.filter((b) => b.uploadedBy === req.user.id).length,
    myEvents: events.filter((e) => e.createdBy === req.user.id).length,
    recentBooks: books.slice(-3).reverse(),
    upcomingEvents: events
      .filter((e) => new Date(e.date) >= new Date())
      .slice(0, 3),
  });
});

// ─── SOCKET.IO ────────────────────────────────────────────────────────────────
const onlineUsers = new Map();

io.on("connection", (socket) => {
  socket.on("user_online", (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });

  socket.on("send_message", (data) => {
    const msg = {
      id: uuidv4(),
      fromId: data.fromId,
      toId: data.toId,
      text: data.text,
      timestamp: new Date().toISOString(),
    };
    messages.push(msg);

    // Send to recipient if online
    const recipientSocket = onlineUsers.get(data.toId);
    if (recipientSocket) io.to(recipientSocket).emit("receive_message", msg);
    // Also echo to sender
    socket.emit("receive_message", msg);
  });

  socket.on("disconnect", () => {
    for (const [uid, sid] of onlineUsers.entries()) {
      if (sid === socket.id) {
        onlineUsers.delete(uid);
        break;
      }
    }
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 Library Server running on http://localhost:${PORT}`);
  console.log(`\n📚 Pre-loaded users:`);
  console.log(`   alice@library.com / alice123`);
  console.log(`   bob@library.com   / bob123\n`);
});