import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
        toast.success("Welcome back! 📚");
      } else {
        if (!form.name.trim()) { toast.error("Name is required"); setLoading(false); return; }
        await register(form.name, form.email, form.password);
        toast.success("Account created! Welcome to Virtual Library! 🎉");
      }
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email, pass) => setForm((f) => ({ ...f, email, password: pass }));

  return (
    <div className="auth-page">
      <div className="auth-bg" />

      {/* Decorative book spines in background */}
      <div style={{
        position: "absolute", left: "5%", top: "10%",
        display: "flex", gap: "8px", opacity: 0.06, transform: "rotate(-5deg)"
      }}>
        {["#c9a84c","#4a9eff","#4ecdc4","#ff6b9d","#a78bfa"].map((c, i) => (
          <div key={i} style={{
            width: "18px", height: `${120 + i * 20}px`,
            background: c, borderRadius: "2px"
          }} />
        ))}
      </div>
      <div style={{
        position: "absolute", right: "6%", bottom: "12%",
        display: "flex", gap: "8px", opacity: 0.06, transform: "rotate(8deg)"
      }}>
        {["#4ecdc4","#a78bfa","#c9a84c","#4a9eff"].map((c, i) => (
          <div key={i} style={{
            width: "20px", height: `${100 + i * 25}px`,
            background: c, borderRadius: "2px"
          }} />
        ))}
      </div>

      <div className="auth-card">
        <div className="auth-logo">
          <div className="logo-icon">📖</div>
          <h1>Virtual Library</h1>
          <p>Your personal virtual library</p>
        </div>

        {/* Demo hint */}
        {/* <div style={{
          background: "rgba(201,168,76,0.06)",
          border: "1px solid rgba(201,168,76,0.15)",
          borderRadius: "10px",
          padding: "12px 16px",
          marginBottom: "24px",
          fontSize: "0.78rem",
          color: "var(--text-secondary)",
        }}>
        </div> */}

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                name="name"
                placeholder="Your full name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="form-input"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              name="password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: "100%", justifyContent: "center", marginTop: "8px" }}
            disabled={loading}
          >
            {loading ? "⏳ Please wait..." : mode === "login" ? "🔑 Sign In" : "✨ Create Account"}
          </button>
        </form>

        <div className="auth-divider">
          {mode === "login" ? "New to Bibliotheca?" : "Already have an account?"}
        </div>

        <button
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="btn btn-secondary"
          style={{ width: "100%", justifyContent: "center" }}
        >
          {mode === "login" ? "📝 Create Account" : "🔑 Sign In"}
        </button>

        <p style={{ textAlign: "center", marginTop: "20px", fontSize: "0.72rem", color: "var(--text-muted)" }}>
          ✦ A curated space for book lovers ✦
        </p>
      </div>
    </div>
  );
}