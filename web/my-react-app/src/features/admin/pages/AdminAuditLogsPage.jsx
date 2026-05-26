import React, { useEffect, useMemo, useState } from "react";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import "@/features/admin/pages/AdminDashboard.css";
import userIcon from "@/assets/user.png";
import "./AdminAuditLogsPage.css";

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

const formatAuditCode = (id) => `AUD-${String(id).padStart(4, "0")}`;

const formatActionLabel = (value) => {
  if (!value) return "—";
  return String(value)
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const getActionClass = (value) => {
  const normalized = String(value || "").toUpperCase();
  if (normalized.startsWith("ITEM_")) return "inventory";
  if (normalized === "BORROW_CONFIRMED" || normalized === "RETURN_CONFIRMED") return "transaction";
  if (normalized === "AUTH_LOGIN_SUCCESS" || normalized === "AUTH_EMAIL_VERIFIED") return "auth-success";
  if (normalized === "AUTH_LOGIN_FAILED") return "auth-failed";
  if (normalized === "SMTP_SENT") return "email";
  if (normalized === "SMTP_FAILED") return "email-failed";
  return "default";
};

const getActionCategory = (value) => {
  const normalized = String(value || "").toUpperCase();
  if (normalized.startsWith("ITEM_")) return "inventory";
  if (normalized === "BORROW_CONFIRMED" || normalized === "RETURN_CONFIRMED") return "transaction";
  if (normalized.startsWith("AUTH_")) return "auth";
  if (normalized.startsWith("SMTP_")) return "email";
  return "other";
};

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function DateCell({ value }) {
  if (!value) return <span className="admin-audit-empty">—</span>;
  return (
    <div className="admin-audit-date">
      <strong>{formatDate(value)}</strong>
      <span>{formatTime(value)}</span>
    </div>
  );
}

function ActionBadge({ value }) {
  const label = formatActionLabel(value);
  if (label === "—") return <span className="admin-audit-empty">—</span>;
  return (
    <span className={`admin-audit-action ${getActionClass(value)}`}>
      {label}
    </span>
  );
}

function UserCell({ log }) {
  const displayName = log.userEmail
    ? log.userEmail.split("@")[0]
    : log.userId
      ? `User #${log.userId}`
      : "System";

  const subtitle = log.userEmail || (log.userId ? `User #${log.userId}` : "Automated action");

  return (
    <div className="admin-audit-user-cell">
      <img
        src={userIcon}
        alt={displayName}
        className="admin-audit-avatar"
      />
      <div className="admin-audit-user-meta">
        <strong>{displayName}</strong>
        <span>{subtitle}</span>
      </div>
    </div>
  );
}

export default function AdminAuditLogsPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getApiClient().request(`/api/admin/logs?page=${page}&size=${size}`, {
          method: "GET",
        });
        const body = await res.json();
        if (!cancelled) setRows(body?.data || []);
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setError(err.message || "Failed to fetch audit logs.");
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
    return rows.filter((log) => {
      const haystack = [
        log.auditId,
        formatAuditCode(log.auditId),
        log.userEmail,
        log.userId,
        log.actionType,
        formatActionLabel(log.actionType),
        log.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search]);

  const stats = useMemo(() => {
    const inventory = rows.filter((log) => getActionCategory(log.actionType) === "inventory").length;
    const transactions = rows.filter((log) => getActionCategory(log.actionType) === "transaction").length;
    const auth = rows.filter((log) => getActionCategory(log.actionType) === "auth").length;
    const email = rows.filter((log) => getActionCategory(log.actionType) === "email").length;
    return { total: rows.length, inventory, transactions, auth, email };
  }, [rows]);

  const hasPrev = page > 0;
  const hasNext = rows.length === size;

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main-content">
        <AdminNavbar />

        <div className="admin-audit-page">
          <header className="admin-audit-header">
            <div className="admin-audit-header-text">
              <h1>Audit Logs</h1>
              <p>Review system activity, user actions, and security events.</p>
            </div>
            <div className="admin-audit-stats">
              <div className="admin-audit-stat-chip">
                <span>On Page</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="admin-audit-stat-chip">
                <span>Email</span>
                <strong>{stats.email}</strong>
              </div>
            </div>
          </header>

          {loading && <div className="alert">Loading audit logs...</div>}
          {!loading && error && <div className="alert-error">{error}</div>}

          {!loading && !error && (
            <section className="admin-audit-card">
              <div className="admin-audit-card-header">
                <h2>System Audit Trail</h2>
                <span>Page {page + 1}</span>
              </div>

              <div className="admin-audit-toolbar">
                <div className="admin-audit-search-wrap">
                  <IconSearch />
                  <input
                    className="admin-audit-search"
                    type="text"
                    placeholder="Search by ID, user, action, or description..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <label className="admin-audit-rows-select">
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

              <div className="admin-audit-table-wrap">
                <table className="admin-audit-table">
                  <thead>
                    <tr>
                      <th>Audit ID</th>
                      <th>Timestamp</th>
                      <th>User</th>
                      <th>Action</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-cell">
                          {search.trim()
                            ? "No audit logs match your search on this page."
                            : "No audit logs found."}
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((log) => (
                        <tr key={log.auditId}>
                          <td>
                            <span className="admin-audit-id">{formatAuditCode(log.auditId)}</span>
                          </td>
                          <td>
                            <DateCell value={log.timestamp} />
                          </td>
                          <td>
                            <UserCell log={log} />
                          </td>
                          <td>
                            <ActionBadge value={log.actionType} />
                          </td>
                          <td>
                            {log.description ? (
                              <span className="admin-audit-description">{log.description}</span>
                            ) : (
                              <span className="admin-audit-empty">—</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="admin-audit-footer">
                <span>
                  Showing {filteredRows.length} of {rows.length} audit logs on this page
                </span>
                <div className="admin-audit-pagination">
                  <button
                    type="button"
                    className="admin-audit-page-btn"
                    disabled={!hasPrev || loading}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <button type="button" className="admin-audit-page-btn active">
                    {page + 1}
                  </button>
                  <button
                    type="button"
                    className="admin-audit-page-btn"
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
