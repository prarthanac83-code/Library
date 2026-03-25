import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import LoginPage from "./pages/LoginPage";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import BooksPage from "./pages/BooksPage";
import UploadPage from "./pages/UploadPage";
import EventsPage from "./pages/EventsPage";
import ChatPage from "./pages/ChatPage";
import "./index.css";

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0a0a0f" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "16px" }}>📚</div>
        <div style={{ color: "#c9a84c", fontFamily: "DM Sans, sans-serif" }}>Loading Library...</div>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#15151e",
              color: "#f0ede8",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "12px",
              fontFamily: "DM Sans, sans-serif",
              fontSize: "0.875rem",
            },
            success: { iconTheme: { primary: "#c9a84c", secondary: "#0a0a0f" } },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={
            <PrivateRoute>
              <SocketProvider>
                <Layout />
              </SocketProvider>
            </PrivateRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="books" element={<BooksPage />} />
            <Route path="upload" element={<UploadPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="chat" element={<ChatPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;