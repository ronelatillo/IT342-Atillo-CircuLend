import React, { useEffect, useMemo, useState } from "react";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import { useNavigate } from "react-router-dom";
import "@/features/admin/pages/AdminDashboard.css";
import userIcon from "@/assets/user.png";
import "./adminUsersPage.css";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const formatTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
};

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

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 7l9 6 9-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminUsersPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getApiClient().request(`/api/admin/users?page=${page}&size=${size}`, {
          method: "GET",
        });
        const body = await res.json();
        const data = body?.data || [];
        if (!cancelled) setRows(data);
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setError(err.message || "Failed to fetch users.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [page, size]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((u) => {
      const fullName = `${u.firstname || ""} ${u.lastname || ""}`.trim();
      const haystack = [
        u.userId,
        fullName,
        u.email,
        u.role,
        formatUserCode(u.userId),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search]);

  const stats = useMemo(() => {
    const borrowers = rows.filter((u) => String(u.role).toUpperCase() === "BORROWER").length;
    const admins = rows.filter((u) => String(u.role).toUpperCase() === "ADMIN").length;
    return { total: rows.length, borrowers, admins };
  }, [rows]);

  const hasPrev = page > 0;
  const hasNext = rows.length === size;

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main-content">
        <AdminNavbar />

        <div className="admin-users-page">
          <header className="admin-users-header">
            <div className="admin-users-header-text">
              <h1>Users</h1>
              <p>Manage borrower accounts, roles, and user activity.</p>
            </div>
            <div className="admin-users-stats">
              <div className="admin-users-stat-chip">
                <span>On Page</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="admin-users-stat-chip">
                <span>Borrowers</span>
                <strong>{stats.borrowers}</strong>
              </div>
              <div className="admin-users-stat-chip">
                <span>Admins</span>
                <strong>{stats.admins}</strong>
              </div>
            </div>
          </header>

          {loading && <div className="alert">Loading users...</div>}
          {!loading && error && <div className="alert-error">{error}</div>}

          {!loading && !error && (
            <section className="admin-users-card">
              <div className="admin-users-card-header">
                <h2>User Management</h2>
                <span>Page {page + 1}</span>
              </div>

              <div className="admin-users-toolbar">
                <div className="admin-users-search-wrap">
                  <IconSearch />
                  <input
                    className="admin-users-search"
                    type="text"
                    placeholder="Search by name, email, ID, or role..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="admin-users-toolbar-actions">
                  <label className="admin-users-rows-select">
                    Rows
                    <select
                      value={size}
                      onChange={(e) => {
                        setSize(Number(e.target.value));
                        setPage(0);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="admin-users-table-wrap">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>User ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-cell">
                          {search.trim() ? "No users match your search on this page." : "No users found."}
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((u) => {
                        const fullName = `${u.firstname || ""} ${u.lastname || ""}`.trim() || "—";
                        const roleClass = getRoleClass(u.role);
                        return (
                          <tr key={u.userId}>
                            <td>
                              <span className="admin-users-id">{formatUserCode(u.userId)}</span>
                            </td>
                            <td>
                              <div className="admin-users-name-cell">
                                <img
                                  src={resolveAvatarUrl(u.avatarUrl) || userIcon}
                                  alt={fullName}
                                  className="admin-users-avatar"
                                />
                                <div className="admin-users-name-meta">
                                  <strong>{fullName}</strong>
                                  <span>ID #{u.userId}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="admin-users-email">
                                <IconMail />
                                <span className="admin-users-email-text">{u.email || "—"}</span>
                              </div>
                            </td>
                            <td>
                              <span className={`admin-users-role ${roleClass}`}>
                                {(u.role || "—").toUpperCase()}
                              </span>
                            </td>
                            <td>
                              <div className="admin-users-date">
                                <strong>{formatDate(u.createdAt)}</strong>
                                {u.createdAt && <span>{formatTime(u.createdAt)}</span>}
                              </div>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="admin-users-view-btn"
                                onClick={() => navigate(`/admin/users/${u.userId}`)}
                              >
                                View Details
                                <IconArrow />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="admin-users-footer">
                <span>
                  Showing {filteredRows.length} of {rows.length} users on this page
                </span>
                <div className="admin-users-pagination">
                  <button
                    type="button"
                    className="admin-users-page-btn"
                    disabled={!hasPrev || loading}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <button type="button" className="admin-users-page-btn active">
                    {page + 1}
                  </button>
                  <button
                    type="button"
                    className="admin-users-page-btn"
                    disabled={!hasNext || loading}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
