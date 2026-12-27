
import { useState } from "react";
import axios from "axios";

const API = "https://krikbuzz-live-api-93as.onrender.com";

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const endpoint =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";

      const body =
        mode === "signup"
          ? { name, email, password }
          : { email, password };

      const response = await axios.post(API + endpoint, body);

      if (mode === "signup") {
        setMessage("Account created! Please login.");
        setMode("login");
      } else {
        localStorage.setItem("token", response.data.token);
        onLogin(response.data.user);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>{mode === "signup" ? "Create Account" : "Welcome Back"}</h2>
        <p>Join Krikbuzz Live</p>

        {mode === "signup" && (
          <input
            type="text"
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : mode === "signup"
              ? "Sign Up"
              : "Login"}
        </button>

        {message && <p className="auth-message">{message}</p>}

        <p className="auth-switch">
          {mode === "signup"
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            className="switch-button"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "signup" ? " Login" : " Sign Up"}
          </button>
        </p>
      </form>
    </div>
  );
}

export default Auth;
