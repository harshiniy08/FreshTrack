
import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { auth } from "./firebase";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import "./App.css";

const ADMIN_UID = "5CpGnOXNHGQTBbri9cla2phm7c63";

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });

    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
      alert("Could not sign out. Please try again.");
    }
  };

  if (checkingAuth) {
    return <div className="loading-screen">Loading FreshTrack 🌱</div>;
  }

  if (!user) {
    return <Auth />;
  }

  if (user.uid === ADMIN_UID) {
    return (
      <>
        <button className="admin-logout" onClick={handleLogout}>
          Sign out
        </button>
        <AdminDashboard user={user} />
      </>
    );
  }

  return <Dashboard user={user} />;
}

export default App;
