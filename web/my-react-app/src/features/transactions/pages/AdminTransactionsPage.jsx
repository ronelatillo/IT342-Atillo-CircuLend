import React, { useEffect, useMemo, useState } from "react";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import "@/features/admin/pages/AdminDashboard.css";
import userIcon from "@/assets/user.png";
import "./adminTransactionsPage.css";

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

const formatTxCode = (id) => `TRX-${id}`;

const formatCondition = (value) => {
  if (!value) return null;
  return String(value)
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const getConditionClass = (value) => {
  const normalized = String(value || "").toUpperCase();
  if (normalized === "GOOD") return "good";
  if (normalized === "DAMAGED") return "damaged";
  if (normalized === "MISSING_PARTS") return "missing";
  return "none";
};

const resolveAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return "";
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

const resolveFileUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
};

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconProof() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9" cy="10" r="1.5" fill="currentColor" />
      <path d="M4 16l4.5-4.5 3 3L20 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatusBadge({ tx }) {
  const status = getDisplayStatus(tx);
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`admin-tx-status ${status}`}>{label}</span>;
}

function ConditionBadge({ value }) {
  const label = formatCondition(value);
  if (!label) return <span className="admin-tx-proof-empty">—</span>;
  return (
    <span className={`admin-tx-condition ${getConditionClass(value)}`}>
      {label}
    </span>
  );
}

function DateCell({ value }) {
  if (!value) return <span className="admin-tx-proof-empty">—</span>;
  return (
    <div className="admin-tx-date">
      <strong>{formatDate(value)}</strong>
      <span>{formatTime(value)}</span>
    </div>
  );
}

export default function AdminTransactionsPage() {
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
        const res = await getApiClient().request(`/api/admin/transactions?page=${page}&size=${size}`, {
          method: "GET",
        });
        const body = await res.json();
        if (!cancelled) setRows(body?.data || []);
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setError(err.message || "Failed to fetch transactions.");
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
    return rows.filter((tx) => {
      const haystack = [
        tx.transactionId,
        formatTxCode(tx.transactionId),
        tx.borrowerName,
        tx.borrowerEmail,
        tx.itemName,
        tx.assetTag,
        tx.status,
        tx.returnCondition,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search]);

  const stats = useMemo(() => {
    const active = rows.filter((tx) => getDisplayStatus(tx) === "active").length;
    const overdue = rows.filter((tx) => getDisplayStatus(tx) === "overdue").length;
    const completed = rows.filter((tx) => getDisplayStatus(tx) === "completed").length;
    return { total: rows.length, active, overdue, completed };
  }, [rows]);

  const hasPrev = page > 0;
  const hasNext = rows.length === size;

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main-content">
        <AdminNavbar />

        <div className="admin-tx-page">
          <header className="admin-tx-header">
            <div className="admin-tx-header-text">
              <h1>Global Transactions</h1>
              <p>Track all borrow and return activity across the system.</p>
            </div>
            <div className="admin-tx-stats">
              <div className="admin-tx-stat-chip">
                <span>On Page</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="admin-tx-stat-chip">
                <span>Active</span>
                <strong>{stats.active}</strong>
              </div>
              <div className="admin-tx-stat-chip">
                <span>Overdue</span>
                <strong>{stats.overdue}</strong>
              </div>
              <div className="admin-tx-stat-chip">
                <span>Completed</span>
                <strong>{stats.completed}</strong>
              </div>
            </div>
          </header>

          {loading && <div className="alert">Loading transactions...</div>}
          {!loading && error && <div className="alert-error">{error}</div>}

          {!loading && !error && (
            <section className="admin-tx-card">
              <div className="admin-tx-card-header">
                <h2>All Transactions</h2>
                <span>Page {page + 1}</span>
              </div>

              <div className="admin-tx-toolbar">
                <div className="admin-tx-search-wrap">
                  <IconSearch />
                  <input
                    className="admin-tx-search"
                    type="text"
                    placeholder="Search by ID, borrower, item, tag, or status..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="admin-tx-toolbar-actions">
                  <label className="admin-tx-rows-select">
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

              <div className="admin-tx-table-wrap">
                <table className="admin-tx-table">
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Borrower</th>
                      <th>Item</th>
                      <th>Asset Tag</th>
                      <th>Borrow Date</th>
                      <th>Due Date</th>
                      <th>Return Date</th>
                      <th>Status</th>
                      <th>Condition</th>
                      <th>Proof</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan="10" className="empty-cell">
                          {search.trim()
                            ? "No transactions match your search on this page."
                            : "No transactions found."}
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((tx) => {
                        const borrowerName = tx.borrowerName || tx.borrowerEmail || "—";
                        return (
                          <tr key={tx.transactionId}>
                            <td>
                              <span className="admin-tx-id">{formatTxCode(tx.transactionId)}</span>
                            </td>
                            <td>
                              <div className="admin-tx-borrower-cell">
                                <img
                                  src={resolveAvatarUrl(tx.borrowerAvatarUrl) || userIcon}
                                  alt={borrowerName}
                                  className="admin-tx-avatar"
                                />
                                <div className="admin-tx-borrower-meta">
                                  <strong>{borrowerName}</strong>
                                  <span>{tx.borrowerEmail || `User #${tx.userId ?? "—"}`}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="admin-tx-item-cell">
                                <strong>{tx.itemName || "—"}</strong>
                                <span>Item #{tx.itemId ?? "—"}</span>
                              </div>
                            </td>
                            <td>
                              {tx.assetTag ? (
                                <span className="admin-tx-tag">{tx.assetTag}</span>
                              ) : (
                                <span className="admin-tx-proof-empty">—</span>
                              )}
                            </td>
                            <td><DateCell value={tx.borrowDate} /></td>
                            <td><DateCell value={tx.dueDate} /></td>
                            <td><DateCell value={tx.returnDate} /></td>
                            <td><StatusBadge tx={tx} /></td>
                            <td><ConditionBadge value={tx.returnCondition} /></td>
                            <td>
                              {tx.returnProofImageUrl ? (
                                <a
                                  href={resolveFileUrl(tx.returnProofImageUrl)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="admin-tx-proof-btn"
                                >
                                  <IconProof />
                                  View proof
                                </a>
                              ) : (
                                <span className="admin-tx-proof-empty">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="admin-tx-footer">
                <span>
                  Showing {filteredRows.length} of {rows.length} transactions on this page
                </span>
                <div className="admin-tx-pagination">
                  <button
                    type="button"
                    className="admin-tx-page-btn"
                    disabled={!hasPrev || loading}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <button type="button" className="admin-tx-page-btn active">
                    {page + 1}
                  </button>
                  <button
                    type="button"
                    className="admin-tx-page-btn"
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
