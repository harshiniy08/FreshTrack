
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth } from "../firebase";
import "../App.css";

const foodImages = {
  vegetables:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600",
};

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setFormData({ ...formData, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );
      } else {
        const result = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        await updateProfile(result.user, {
          displayName: formData.name,
        });
      }
    } catch (error) {
      setMessage(error.message.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-brand">🌱 FreshTrack</div>

        <div className="auth-visual-content">
          <span className="auth-tag">EAT FRESH. WASTE LESS.</span>
          <h1>A fresher way to manage your food.</h1>
          <p>
            Keep track of your groceries, save food before it expires and
            discover something delicious every day.
          </p>
          <img src={foodImages.vegetables} alt="Fresh vegetables" />
        </div>

        <p className="auth-footer">
          Small steps. Less waste. A better planet.
        </p>
      </div>

      <div className="auth-form-side">
        <form className="auth-form" onSubmit={handleSubmit}>
          <span className="form-kicker">
            {isLogin ? "WELCOME BACK" : "LET'S GET STARTED"}
          </span>

          <h2>{isLogin ? "Hello again! 👋" : "Create your account 🌼"}</h2>

          <p className="form-subtitle">
            {isLogin
              ? "Sign in and continue your fresh journey."
              : "Join FreshTrack and make every grocery count."}
          </p>

          {!isLogin && (
            <label className="form-field">
              Your name
              <input
                name="name"
                type="text"
                placeholder="Enter your name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </label>
          )}

          <label className="form-field">
            Email address
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </label>

          <label className="form-field">
            Password
            <input
              name="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </label>

          {!isLogin && (
            <label className="form-field">
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </label>
          )}

          {message && <p className="auth-error">{message}</p>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isLogin
              ? "Sign in →"
              : "Create account →"}
          </button>

          <p className="auth-switch">
            {isLogin ? "New to FreshTrack?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setMessage("");
              }}
            >
              {isLogin ? "Create account" : "Sign in"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Auth;
