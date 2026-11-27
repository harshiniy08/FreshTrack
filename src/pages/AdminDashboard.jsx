
import { useCallback, useEffect, useState } from "react";
import "../App.css";

function AdminDashboard({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch("/.netlify/functions/list-users", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load registered users.");
      }

      setUsers(data.users || []);
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const activeUsers = users.filter((item) => !item.disabled).length;
  const disabledUsers = users.filter((item) => item.disabled).length;

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <div className="admin-brand">🌱 FreshTrack</div>
          <p className="admin-subtitle">Administrator Dashboard</p>
        </div>

        <div className="admin-account">
          <span>Admin</span>
          <strong>{user?.displayName || user?.email}</strong>
        </div>
      </header>

      <main className="admin-content">
        <div className="admin-welcome">
          <div>
            <span className="admin-kicker">FRESHTRACK MANAGEMENT</span>
            <h1>Welcome, Admin! 👋</h1>
            <p>Manage and monitor your registered FreshTrack users.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchUsers}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh users"}
          </button>
        </div>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total registered users</span>
            <strong>{users.length}</strong>
            <small>All registered accounts</small>
          </div>

          <div className="admin-stat-card">
            <span>Active accounts</span>
            <strong>{activeUsers}</strong>
            <small>Accounts not disabled</small>
          </div>

          <div className="admin-stat-card">
            <span>Disabled accounts</span>
            <strong>{disabledUsers}</strong>
            <small>Accounts currently disabled</small>
          </div>
        </section>

        <section className="admin-users-section">
          <div className="admin-section-heading">
            <div>
              <h2>Registered Users</h2>
              <p>Details of users who have created a FreshTrack account.</p>
            </div>
            <span>{users.length} users</span>
          </div>

          {loading ? (
            <div className="admin-message">
              Loading registered users...
            </div>
          ) : error ? (
            <div className="admin-error">
              <p>{error}</p>
              <button onClick={fetchUsers}>Try again</button>
            </div>
          ) : users.length === 0 ? (
            <div className="admin-message">
              No registered users found.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email address</th>
                    <th>Registration date</th>
                    <th>Account status</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((item) => (
                    <tr key={item.uid}>
                      <td>{item.name}</td>
                      <td>{item.email}</td>
                      <td>{formatDate(item.createdAt)}</td>
                      <td>
                        <span
                          className={
                            item.disabled
                              ? "admin-status disabled"
                              : "admin-status active"
                          }
                        >
                          {item.disabled ? "Disabled" : "Active"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="admin-footer">
          FreshTrack Admin Panel · Eat fresh. Waste less. 🌱
        </p>
      </main>
    </div>
  );
}

export default AdminDashboard;
