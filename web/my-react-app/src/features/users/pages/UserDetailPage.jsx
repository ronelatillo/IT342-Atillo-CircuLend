import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import userAvatar from "@/assets/user.png";
import "@/features/admin/pages/AdminDashboard.css";
import "./userDetailPage.css";

const TX_PAGE_SIZE = 5;
const ACTIVITY_LIMIT = 4;

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const formatActivityTimestamp = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const datePart = d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const timePart = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${datePart} - ${timePart}`;
};

const resolveAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return "";
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

const isOverdue = (tx) => {
  if (String(tx?.status).toUpperCase() !== "ACTIVE" || !tx?.dueDate) return false;
  const due = new Date(tx.dueDate);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
};

const getDisplayStatus = (tx) => {
  if (isOverdue(tx)) return "overdue";
  const status = String(tx?.status || "").toUpperCase();
  if (status === "ACTIVE" || status === "BORROWED") return "active";
  if (status === "COMPLETED" || status === "RETURNED") return "completed";
  return "active";
};

const formatActivityActor = (log) => {
  if (!log?.userEmail) return "System";
  if (/admin/i.test(log.userEmail)) return "Admin";
  return log.userEmail;
};

function buildPaginationTokens(currentDisplay, total) {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);

  const start = currentDisplay <= 2 ? 2 : currentDisplay >= total - 1 ? total - 2 : currentDisplay - 1;
  const end = currentDisplay <= 2 ? 3 : currentDisplay >= total - 1 ? total - 1 : currentDisplay + 1;

  const tokens = [1];
  if (start > 2) tokens.push(-1);
  for (let p = start; p <= end; p += 1) {
    if (p > 1 && p < total) tokens.push(p);
  }
  if (end < total - 1) tokens.push(-1);
  tokens.push(total);
  return tokens;
}

/* ── Inline icons ── */

function IconMail() {
  return (
    <svg className="user-contact-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 7l9 6 9-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg className="user-contact-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.5 4h3l1.2 3.2-1.8 1.2a12 12 0 0 0 5.9 5.9l1.2-1.8L19 13.5V16.5a1.5 1.5 0 0 1-1.5 1.5C9.8 18 6 14.2 6 6.5A1.5 1.5 0 0 1 7.5 5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconClock() {
  return (
    <svg className="user-contact-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8v4.5l3 1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconMessage() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7A2.5 2.5 0 0 1 16.5 16H9l-4 3.5V6.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.5 5.5l4 4L9 19H5v-4L14.5 5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconBan() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.5 16.5 16.5 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconNotepad() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 9h6M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4.5c-2.5 0-4.5 2-4.5 4.5v3.2l-1.2 2.2h11.4L12.6 12V9c0-2.5-2-4.5-4.5-4.5h3.9Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10 18.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconRefresh() {
  return (
    <svg className="user-stat-icon active" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 8a6 6 0 1 0 1.2 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 4v4h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconAlert() {
  return (
    <svg className="user-stat-icon overdue" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4.7 20 18.3a1.1 1.1 0 0 1-.95 1.7H4.95A1.1 1.1 0 0 1 4 18.3L12 4.7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 9.5v4.8M12 16.9h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconFilter() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function StatusBadge({ status }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`user-tx-status ${status}`}>{label}</span>;
}

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [txRows, setTxRows] = useState([]);
  const [activityRows, setActivityRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [txPage, setTxPage] = useState(0);
  const [txSearch, setTxSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [usersRes, txRes, logsRes] = await Promise.all([
          getApiClient().request("/api/admin/users?page=0&size=200", { method: "GET" }),
          getApiClient().request("/api/admin/transactions?page=0&size=500", { method: "GET" }),
          getApiClient().request("/api/admin/logs?page=0&size=200", { method: "GET" }),
        ]);

        const [usersBody, txBody, logsBody] = await Promise.all([
          usersRes.json(),
          txRes.json(),
          logsRes.json(),
        ]);

        const foundUser = (usersBody?.data || []).find(
          (u) => Number(u.userId) === Number(id)
        );
        if (!foundUser) {
          throw new Error("User not found.");
        }

        const userTx = (txBody?.data || [])
          .filter((tx) => Number(tx.userId) === Number(id))
          .sort((a, b) => new Date(b.borrowDate || 0) - new Date(a.borrowDate || 0));

        const userLogs = (logsBody?.data || [])
          .filter((log) => Number(log.userId) === Number(id))
          .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0))
          .slice(0, ACTIVITY_LIMIT);

        if (!cancelled) {
          setUser(foundUser);
          setTxRows(userTx);
          setActivityRows(userLogs);
          setTxPage(0);
          setTxSearch("");
        }
      } catch (err) {
        if (!cancelled) {
          setUser(null);
          setTxRows([]);
          setActivityRows([]);
          setError(err.message || "Failed to load user details.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const filteredTxRows = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    if (!q) return txRows;
    return txRows.filter((tx) => {
      const haystack = [
        tx.transactionId,
        tx.itemName,
        tx.assetTag,
        tx.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [txRows, txSearch]);

  const stats = useMemo(() => {
    const active = txRows.filter((tx) => getDisplayStatus(tx) === "active").length;
    const overdue = txRows.filter((tx) => getDisplayStatus(tx) === "overdue").length;
    const completed = txRows.filter((tx) => getDisplayStatus(tx) === "completed").length;
    return {
      total: txRows.length,
      active,
      overdue,
      completed,
    };
  }, [txRows]);

  const totalTxPages = Math.max(1, Math.ceil(filteredTxRows.length / TX_PAGE_SIZE));
  const safeTxPage = Math.min(txPage, totalTxPages - 1);

  useEffect(() => {
    if (txPage !== safeTxPage) {
      setTxPage(safeTxPage);
    }
  }, [txPage, safeTxPage]);

  const txPageStart = filteredTxRows.length === 0 ? 0 : safeTxPage * TX_PAGE_SIZE + 1;
  const txPageEnd = Math.min((safeTxPage + 1) * TX_PAGE_SIZE, filteredTxRows.length);
  const paginatedTxRows = filteredTxRows.slice(
    safeTxPage * TX_PAGE_SIZE,
    safeTxPage * TX_PAGE_SIZE + TX_PAGE_SIZE
  );
  const paginationTokens = buildPaginationTokens(safeTxPage + 1, totalTxPages);

  const profileName = user
    ? `${user.firstname || ""} ${user.lastname || ""}`.trim() || "—"
    : "—";
  const joinedLabel = user?.createdAt
    ? `Joined ${formatDate(user.createdAt)}`
    : "—";

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main-content">
        <AdminNavbar />

        <div className="user-detail-page">
          <header className="user-detail-header">
            <h1>User Detail</h1>
            <button
              type="button"
              className="user-detail-back-btn"
              onClick={() => navigate("/admin/users")}
            >
              Back to Users
            </button>
          </header>

          {loading && <div className="alert">Loading user details...</div>}
          {!loading && error && <div className="alert-error">{error}</div>}

          {!loading && !error && user && (
            <div className="user-detail-grid">
              <aside className="user-detail-left">
                <section className="user-detail-card">
                  <div className="user-detail-card-body">
                    <div className="user-profile-top">
                      <img
                        className="user-profile-avatar"
                        src={resolveAvatarUrl(user.avatarUrl) || userAvatar}
                        alt={profileName}
                      />
                      <h2 className="user-profile-name">{profileName}</h2>
                      <div className="user-profile-meta">
                        <span className="user-role-badge">{(user.role || "BORROWER").toUpperCase()}</span>
                        <span className="user-profile-id">{`USR-${String(user.userId).padStart(4, "0")}`}</span>
                      </div>
                    </div>

                    <ul className="user-contact-list">
                      <li className="user-contact-item">
                        <IconMail />
                        <span>{user.email || "—"}</span>
                      </li>
                      <li className="user-contact-item">
                        <IconPhone />
                        <span>—</span>
                      </li>
                      <li className="user-contact-item">
                        <IconClock />
                        <span>{joinedLabel}</span>
                      </li>
                    </ul>

                    <div className="user-profile-actions">
                      <button type="button" className="user-outline-btn">
                        <IconMessage />
                        Message
                      </button>
                      <button type="button" className="user-outline-btn">
                        <IconEdit />
                        Edit Profile
                      </button>
                    </div>

                    <button type="button" className="user-deactivate-btn">
                      <IconBan />
                      Deactivate Account
                    </button>
                  </div>
                </section>

                <section className="user-detail-card">
                  <div className="user-notes-header">
                    <IconNotepad />
                    <span>Admin Notes</span>
                  </div>
                  <div className="user-detail-card-body">
                    <textarea
                      className="user-notes-textarea"
                      placeholder="Add a private note about this user..."
                      readOnly
                    />
                    <div className="user-notes-save-row">
                      <button type="button" className="user-save-note-btn">
                        Save Note
                      </button>
                    </div>

                    <div className="user-recent-activity">
                      <h3>Recent Activity</h3>
                      {activityRows.length === 0 ? (
                        <p className="user-activity-empty">No recent activity for this user.</p>
                      ) : (
                        <ul className="user-activity-list">
                          {activityRows.map((entry) => (
                            <li key={entry.auditId} className="user-activity-item">
                              <span className="user-activity-bullet" aria-hidden="true" />
                              <div className="user-activity-content">
                                <p>{entry.description || entry.actionType || "Activity recorded"}</p>
                                <div className="user-activity-meta">
                                  {`${formatActivityTimestamp(entry.timestamp)} by ${formatActivityActor(entry)}`}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      <button
                        type="button"
                        className="user-audit-link"
                        onClick={() => navigate("/admin/logs")}
                      >
                        View Full Audit Log
                      </button>
                    </div>
                  </div>
                </section>
              </aside>

              <main className="user-detail-right">
                <section className="user-detail-card">
                  <div className="user-summary-header">
                    <h2>Borrowing Summary</h2>
                    <button type="button" className="user-reminder-btn">
                      <IconBell />
                      Send Reminder
                    </button>
                  </div>
                  <div className="user-stats-grid">
                    <div className="user-stat-box">
                      <span className="user-stat-label">Total</span>
                      <div className="user-stat-value-row">
                        <span className="user-stat-value">{stats.total}</span>
                      </div>
                    </div>
                    <div className="user-stat-box">
                      <span className="user-stat-label">Active</span>
                      <div className="user-stat-value-row">
                        <span className="user-stat-value">{stats.active}</span>
                        <IconRefresh />
                      </div>
                    </div>
                    <div className="user-stat-box">
                      <span className="user-stat-label">Overdue</span>
                      <div className="user-stat-value-row">
                        <span className="user-stat-value">{stats.overdue}</span>
                        <IconAlert />
                      </div>
                    </div>
                    <div className="user-stat-box">
                      <span className="user-stat-label">Completed</span>
                      <div className="user-stat-value-row">
                        <span className="user-stat-value">{stats.completed}</span>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="user-detail-card user-detail-card--spaced">
                  <div className="user-tx-header">
                    <h2>Transaction History</h2>
                  </div>

                  <div className="user-tx-toolbar">
                    <div className="user-tx-search-wrap">
                      <IconSearch />
                      <input
                        className="user-tx-search"
                        type="text"
                        placeholder="Search transactions..."
                        value={txSearch}
                        onChange={(e) => {
                          setTxSearch(e.target.value);
                          setTxPage(0);
                        }}
                      />
                    </div>
                    <button type="button" className="user-filter-btn">
                      <IconFilter />
                      Filter
                    </button>
                  </div>

                  <div className="user-tx-table-wrap">
                    <table className="user-tx-table">
                      <thead>
                        <tr>
                          <th>Transaction ID</th>
                          <th>Item</th>
                          <th>Asset Tag</th>
                          <th>Borrow Date</th>
                          <th>Return Date</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedTxRows.length === 0 ? (
                          <tr>
                            <td colSpan="7">No transactions found for this user.</td>
                          </tr>
                        ) : (
                          paginatedTxRows.map((tx) => (
                            <tr key={tx.transactionId}>
                              <td>{`TRX-${tx.transactionId}`}</td>
                              <td>{tx.itemName || "—"}</td>
                              <td>{tx.assetTag || "—"}</td>
                              <td>{formatDate(tx.borrowDate)}</td>
                              <td>{formatDate(tx.returnDate)}</td>
                              <td>
                                <StatusBadge status={getDisplayStatus(tx)} />
                              </td>
                              <td>
                                <button type="button" className="user-tx-actions-btn" aria-label="Actions">
                                  ⋮
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="user-tx-footer">
                    <span>
                      {filteredTxRows.length === 0
                        ? "Showing 0 of 0 entries"
                        : `Showing ${txPageStart} to ${txPageEnd} of ${filteredTxRows.length} entries`}
                    </span>
                    <div className="user-tx-pagination">
                      <button
                        type="button"
                        className="user-tx-page-btn"
                        disabled={safeTxPage === 0}
                        onClick={() => setTxPage((p) => Math.max(0, p - 1))}
                      >
                        Previous
                      </button>
                      {paginationTokens.map((token, index) =>
                        token === -1 ? (
                          <span key={`ellipsis-${index}`} className="user-tx-page-ellipsis">
                            …
                          </span>
                        ) : (
                          <button
                            key={token}
                            type="button"
                            className={`user-tx-page-btn ${safeTxPage + 1 === token ? "active" : ""}`}
                            onClick={() => setTxPage(token - 1)}
                          >
                            {token}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        className="user-tx-page-btn"
                        disabled={safeTxPage + 1 >= totalTxPages}
                        onClick={() => setTxPage((p) => Math.min(totalTxPages - 1, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </section>
              </main>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
