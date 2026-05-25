import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import userIcon from "@/assets/user.png";
import "../pages/adminUsersPage.css";

const resolveAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return "";
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

const formatUserCode = (userId) => `USR-${String(userId).padStart(4, "0")}`;

const getRoleClass = (role) => {
  const normalized = String(role || "").toUpperCase();
  if (normalized === "BORROWER") return "borrower";
  if (normalized === "ADMIN") return "admin";
  return "default";
};

function IconArrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const UserManagementTable = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError("");

      try {
        const res = await getApiClient().request("/api/admin/users?page=0&size=3", {
          method: "GET",
        });

        const body = await res.json();
        const rows = body?.data || [];

        if (!cancelled) setUsers(rows);
      } catch (err) {
        if (!cancelled) {
          setUsers([]);
          setError(err.message || "Failed to fetch users.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="admin-users-card">
      <div className="admin-users-card-header">
        <h2>User Management</h2>
        <button
          type="button"
          className="admin-users-link"
          onClick={() => navigate("/admin/users")}
        >
          View all
        </button>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="3" className="empty-cell">Loading users...</td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan="3" className="empty-cell">{error}</td>
              </tr>
            )}

            {!loading && !error && users.length === 0 && (
              <tr>
                <td colSpan="3" className="empty-cell">No users found.</td>
              </tr>
            )}

            {!loading &&
              !error &&
              users.map((user) => {
                const fullName = `${user.firstname || ""} ${user.lastname || ""}`.trim();
                const roleClass = getRoleClass(user.role);
                return (
                  <tr key={user.userId}>
                    <td>
                      <div className="admin-users-name-cell">
                        <img
                          src={resolveAvatarUrl(user.avatarUrl) || userIcon}
                          alt={fullName || "User"}
                          className="admin-users-avatar"
                        />
                        <div className="admin-users-name-meta">
                          <strong>{fullName || "—"}</strong>
                          <span>{formatUserCode(user.userId)}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`admin-users-role ${roleClass}`}>
                        {(user.role || "—").toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-users-view-btn"
                        onClick={() => navigate(`/admin/users/${user.userId}`)}
                      >
                        View
                        <IconArrow />
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default UserManagementTable;
