import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import userIcon from "@/assets/user.png";
import "../pages/adminTransactionsPage.css";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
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

const GlobalTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function loadTransactions() {
      setLoading(true);
      setError("");

      try {
        const res = await getApiClient().request("/api/admin/transactions?page=0&size=3", {
          method: "GET",
        });

        const body = await res.json();
        const rows = body?.data || [];

        if (!cancelled) setTransactions(rows);
      } catch (err) {
        if (!cancelled) {
          setTransactions([]);
          setError(err.message || "Failed to fetch transactions.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTransactions();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="admin-tx-card">
      <div className="admin-tx-card-header">
        <h2>Global Transactions</h2>
        <button
          type="button"
          className="admin-tx-link"
          onClick={() => navigate("/admin/transactions")}
        >
          View all
        </button>
      </div>

      <div className="admin-tx-table-wrap">
        <table className="admin-tx-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Borrower</th>
              <th>Item</th>
              <th>Borrowed</th>
              <th>Status</th>
              <th>Proof</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="6" className="empty-cell">Loading transactions...</td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan="6" className="empty-cell">{error}</td>
              </tr>
            )}

            {!loading && !error && transactions.length === 0 && (
              <tr>
                <td colSpan="6" className="empty-cell">No transactions found.</td>
              </tr>
            )}

            {!loading &&
              !error &&
              transactions.map((tx) => {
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
                          <span>{formatDate(tx.borrowDate)}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="admin-tx-item-cell">
                        <strong>{tx.itemName || "—"}</strong>
                        <span>{tx.assetTag || "—"}</span>
                      </div>
                    </td>
                    <td>{formatDate(tx.borrowDate)}</td>
                    <td><StatusBadge tx={tx} /></td>
                    <td>
                      {tx.returnProofImageUrl ? (
                        <a
                          href={resolveFileUrl(tx.returnProofImageUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-tx-proof-btn"
                        >
                          <IconProof />
                          Proof
                        </a>
                      ) : (
                        <span className="admin-tx-proof-empty">—</span>
                      )}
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

export default GlobalTransactions;
