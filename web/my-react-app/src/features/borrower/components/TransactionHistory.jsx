import React, { useMemo } from "react";
import "./transactionHistory.css";
import { getCategoryIcon } from "@/shared/constants/categoryIcons";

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

export default function TransactionHistory({
  items = [],
  currentPage = 0,
  pageSize = 5,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  const pageItems = useMemo(() => {
    const start = currentPage * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, currentPage, pageSize]);

  return (
    <div className="card no-padding">
      <div className="card-header">Transaction History</div>

      <table className="transaction-table">
        <thead>
          <tr>
            <th>Item Name</th>
            <th>Date Borrowed</th>
            <th>Due Date</th>
            <th>Date Returned</th>
            <th>Status</th>
            <th>Condition</th>
            <th>Proof</th>
          </tr>
        </thead>

        <tbody>
          {pageItems.length === 0 ? (
            <tr>
              <td colSpan="7" className="empty-cell">No transaction history yet.</td>
            </tr>
          ) : (
            pageItems.map((tx) => (
              <tr key={tx.transactionId}>
                <td>
                  <div className="td-item">
                    <img
                      src={tx.imageFileUrl}
                      alt={tx.itemName}
                    />
                    <div>
                      <p className="bold">{tx.itemName}</p>
                      <p className="item-category">
                        <img
                          src={getCategoryIcon(tx.categoryName)}
                          alt={tx.categoryName || "Uncategorized"}
                          className="category-icon"
                        />
                        <span>{tx.categoryName || "Uncategorized"}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td>{tx.borrowedLabel}</td>
                <td>{tx.dueLabel}</td>
                <td>{tx.returnedLabel}</td>
                <td>
                  <span
                    className={`status-badges ${
                      String(tx.status).toUpperCase() === "COMPLETED"
                        ? "completed"
                        : tx.isOverdue
                        ? "overdue"
                        : "active"
                    }`}
                  >
                    {String(tx.status).toUpperCase() === "COMPLETED"
                      ? "Completed"
                      : tx.isOverdue
                      ? "Overdue"
                      : "Active"}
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
            ))
          )}
        </tbody>
      </table>

      {items.length > pageSize && (
        <div className="pagination">
          <button
            className="page-btn nav-arrow"
            onClick={() => onPageChange(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
            type="button"
          >
            &lt;
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              className={`page-btn ${idx === currentPage ? "active" : ""}`}
              onClick={() => onPageChange(idx)}
              type="button"
            >
              {idx + 1}
            </button>
          ))}

          <button
            className="page-btn nav-arrow"
            onClick={() => onPageChange(Math.min(totalPages - 1, currentPage + 1))}
            disabled={currentPage >= totalPages - 1}
            type="button"
          >
            &gt;
          </button>
        </div>
      )}
    </div>
  );
}