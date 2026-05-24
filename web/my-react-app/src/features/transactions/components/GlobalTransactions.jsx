import React, { useEffect, useState } from "react";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import transaction from "@/assets/black-transaction.png"
import userIcon from "@/assets/user.png";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

const isOverdue = (tx) => {
  if (String(tx?.status).toUpperCase() !== "ACTIVE" || !tx?.dueDate) return false;
  const due = new Date(tx.dueDate);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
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

const formatCondition = (value) => {
  if (!value) return "—";
  return String(value)
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const GlobalTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTransactions() {
      setLoading(true);
      setError("");

      try {
        const res = await getApiClient().request("/api/admin/transactions", {
          method: "GET",
        });

        const body = await res.json();
        const rows = (body?.data || []).slice(0, 3); // remove .slice(...) if you want all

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
    <section className="admin-card">
      <div className="card-header">
        <img className="card-header-icon-img" src={transaction} alt="" />
        <span>Global Transactions</span>
      </div>

      <div className="table-responsive-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Borrower</th>
              <th>Item Name</th>
              <th>Borrow Date</th>
              <th>Due Date</th>
              <th>Return Date</th>
              <th>Status</th>
              <th>Condition</th>
              <th>Proof</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan="8">Loading transactions...</td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan="8">{error}</td>
              </tr>
            )}

            {!loading && !error && transactions.length === 0 && (
              <tr>
                <td colSpan="8">No transactions found.</td>
              </tr>
            )}

            {!loading &&
              !error &&
              transactions.map((tx) => (
                <tr key={tx.transactionId}>
                  <td>
                    <div className="admin-user-cell">
                      <img
                        src={resolveAvatarUrl(tx.borrowerAvatarUrl) || userIcon}
                        alt={tx.borrowerName || tx.borrowerEmail || "Borrower"}
                        className="admin-user-avatar"
                      />
                      <span>{tx.borrowerName || tx.borrowerEmail || "—"}</span>
                    </div>
                  </td>
                  <td>{tx.itemName}</td>
                  <td>{formatDate(tx.borrowDate)}</td>
                  <td>{formatDate(tx.dueDate)}</td>
                  <td>{formatDate(tx.returnDate)}</td>
                  <td>
                    <span className={`badge ${isOverdue(tx) ? "overdue" : (tx.status || "").toLowerCase()}`}>
                      {isOverdue(tx) ? "OVERDUE" : tx.status}
                    </span>
                  </td>
                  <td>{formatCondition(tx.returnCondition)}</td>
                  <td>
                    {tx.returnProofImageUrl ? (
                      <a
                        href={resolveFileUrl(tx.returnProofImageUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="proof-link"
                      >
                        View proof
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default GlobalTransactions;