import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";
import BorrowerNavbar from "@/features/borrower/components/BorrowerNavbar";
import ActiveBorrowedItems from "@/features/borrower/components/ActiveBorrowedItems";
import TransactionHistory from "@/features/borrower/components/TransactionHistory";
import Footer from "@/shared/layout/Footer";
import { apiFetch } from "@/shared/utils/apiFetch";
import { getAuthHeader } from "@/shared/security/auth";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const RETURN_CONDITIONS = [
  { value: "GOOD", label: "Good" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "MISSING_PARTS", label: "Missing Parts" },
];

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const resolveFileUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE.replace(/\/$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
};

const ConditionIcon = ({ condition }) => {
  if (condition === "GOOD") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8.8 12.4l2.1 2.2 4.4-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (condition === "DAMAGED") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4.7 20 18.3a1.1 1.1 0 0 1-.95 1.7H4.95A1.1 1.1 0 0 1 4 18.3L12 4.7Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M12 9.5v4.8M12 16.9h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9.8 10a2.2 2.2 0 1 1 3.8 1.5c-.95.85-1.5 1.35-1.5 2.35" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 17.2h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

const isPastDue = (value) => {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
};

export default function BorrowerDashboard() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [itemMeta, setItemMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [returningTxId, setReturningTxId] = useState(null);
  const [historyPage, setHistoryPage] = useState(0);
  const pageSize = 5;

  // Return modal states
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [returnAssetTag, setReturnAssetTag] = useState("");
  const [returnCondition, setReturnCondition] = useState("GOOD");
  const [returnProofFile, setReturnProofFile] = useState(null);
  const [isProofDragActive, setIsProofDragActive] = useState(false);
  const [returnError, setReturnError] = useState("");
  const [returnSuccess, setReturnSuccess] = useState("");
  const proofInputRef = useRef(null);

  const loadTransactions = async () => {
    setLoading(true);
    setError("");

    try {
      const body = await apiFetch(`${API_BASE}/api/transactions/user`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
      });

      const tx = Array.isArray(body?.data) ? body.data : [];
      setTransactions(tx);

      const uniqueItemIds = [...new Set(tx.map((t) => t.itemId).filter(Boolean))];
      const detailPairs = await Promise.all(
        uniqueItemIds.map(async (itemId) => {
          try {
            const itemRes = await apiFetch(`${API_BASE}/api/items/${itemId}`, {
              method: "GET",
              headers: { ...getAuthHeader() },
            });
            return [itemId, itemRes?.data || null];
          } catch {
            return [itemId, null];
          }
        })
      );

      setItemMeta(Object.fromEntries(detailPairs));
    } catch (err) {
      if (err.code === "AUTH-002" || err.status === 401) {
        setError("Session expired. Please log in again.");
        navigate("/login", { replace: true });
      } else {
        setError(err.message || "Failed to load dashboard data.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optional: auto-hide success after 3s
  useEffect(() => {
    if (!returnSuccess) return;
    const timer = setTimeout(() => setReturnSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [returnSuccess]);

  const activeItems = useMemo(
    () =>
      transactions
        .filter((t) => String(t.status).toUpperCase() === "ACTIVE")
        .map((t) => ({
          ...t,
          imageFileUrl: itemMeta[t.itemId]?.imageFileUrl || "",
          categoryName: itemMeta[t.itemId]?.categoryName || "",
          borrowedLabel: formatDate(t.borrowDate),
          dueLabel: formatDate(t.dueDate),
          isOverdue: isPastDue(t.dueDate),
        })),
    [transactions, itemMeta]
  );

  const historyItems = useMemo(
    () =>
      transactions.map((t) => ({
        ...t,
        imageFileUrl: itemMeta[t.itemId]?.imageFileUrl || "",
        categoryName: itemMeta[t.itemId]?.categoryName || "",
        borrowedLabel: formatDate(t.borrowDate),
        dueLabel: formatDate(t.dueDate),
        isOverdue: String(t.status).toUpperCase() === "ACTIVE" && isPastDue(t.dueDate),
        returnedLabel: formatDate(t.returnDate),
      })),
    [transactions, itemMeta]
  );

  const openReturnModal = (tx) => {
    setSelectedTx(tx);
    setReturnAssetTag("");
    setReturnCondition("GOOD");
    setReturnProofFile(null);
    setIsProofDragActive(false);
    setReturnError("");
    setShowReturnModal(true);
  };

  const closeReturnModal = () => {
    if (returningTxId) return;
    setShowReturnModal(false);
    setSelectedTx(null);
    setReturnAssetTag("");
    setReturnCondition("GOOD");
    setReturnProofFile(null);
    setIsProofDragActive(false);
    setReturnError("");
  };

  const confirmReturn = async () => {
    if (!selectedTx) return;

    if (!returnAssetTag.trim()) {
      setReturnError("Please enter the item asset tag.");
      return;
    }

    setReturningTxId(selectedTx.transactionId);
    setReturnError("");
    setReturnSuccess("");

    try {
      const payload = new FormData();
      payload.append("assetTag", returnAssetTag.trim());
      payload.append("condition", returnCondition);
      if (returnProofFile) {
        payload.append("proofImage", returnProofFile);
      }

      await apiFetch(`${API_BASE}/api/transactions/return/${selectedTx.transactionId}`, {
        method: "POST",
        headers: {
          ...getAuthHeader(),
        },
        body: payload,
      });

      setReturnSuccess("Item returned successfully.");
      alert("Return Successfuly!");
      closeReturnModal();
      await loadTransactions();
    } catch (err) {
      if (err.code === "VALID-001") {
        setReturnError("Asset tag mismatch. Please check the physical tag and try again.");
      } else if (err.code === "BUSINESS-002") {
        setReturnError("You cannot return an item you did not borrow.");
      } else if (err.code === "BUSINESS-001") {
        setReturnError("This transaction is not active anymore.");
      } else if (err.code === "DB-001") {
        setReturnError("Transaction not found.");
      } else {
        setReturnError(err.message || "Return failed.");
      }
    } finally {
      setReturningTxId(null);
    }
  };

  const pickProofFile = (file) => {
    if (!file) return;
    setReturnProofFile(file);
  };

  return (
    <div className="dashboard-wrapper">
      <BorrowerNavbar />

      <main className="dashboard-container">
        <h1 className="dashboard-title">Dashboard</h1>

        {loading && <div className="dashboard-alert">Loading dashboard...</div>}
        {error && <div className="dashboard-alert dashboard-alert-error">{error}</div>}
        {returnSuccess && <div className="dashboard-alert dashboard-alert-success">{returnSuccess}</div>}

        {!loading && !error && (
          <>
            <section className="dashboard-section">
              <h2 className="section-title">Active Borrowed Items</h2>
              <ActiveBorrowedItems
                items={activeItems}
                returningTxId={returningTxId}
                onReturn={openReturnModal}
              />
            </section>

            <section className="dashboard-section">
              <h2 className="section-title">Transaction History</h2>
              <TransactionHistory
                items={historyItems}
                currentPage={historyPage}
                pageSize={pageSize}
                onPageChange={setHistoryPage}
              />
            </section>
          </>
        )}
      </main>

      <Footer />

      {showReturnModal && selectedTx && (
        <div className="return-modal-overlay" onClick={closeReturnModal}>
          <div className="return-modal" onClick={(e) => e.stopPropagation()}>
            <div className="return-modal-header">
              <h3>Confirm return</h3>
              <button
                type="button"
                className="return-close-btn"
                onClick={closeReturnModal}
                disabled={Boolean(returningTxId)}
                aria-label="Close return modal"
              >
                ×
              </button>
            </div>

            <div className="return-modal-body">
              <div className="return-item-summary">
                <div className="return-item-media-wrap">
                  <img
                    src={resolveFileUrl(selectedTx.imageFileUrl)}
                    alt={selectedTx.itemName}
                    className="return-item-image"
                  />
                  <span className="return-item-label">ITEM</span>
                </div>

                <div className="return-item-meta">
                  <h4>{selectedTx.itemName}</h4>
                  <p>Borrowed: {formatDate(selectedTx.borrowDate)}</p>
                  <p>Due date: {formatDate(selectedTx.dueDate)}</p>
                </div>
              </div>

              <label htmlFor="returnAssetTag">Asset Tag</label>
              <input
                id="returnAssetTag"
                type="text"
                value={returnAssetTag}
                onChange={(e) => setReturnAssetTag(e.target.value)}
                placeholder="DSLR-001"
                disabled={Boolean(returningTxId)}
              />
              <p className="return-field-help">Enter the physical asset tag from the item</p>

              <label>Condition on Return</label>
              <div className="return-condition-options">
                {RETURN_CONDITIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`return-condition-btn ${returnCondition === option.value ? "active" : ""}`}
                    onClick={() => setReturnCondition(option.value)}
                    disabled={Boolean(returningTxId)}
                  >
                    <span className="return-condition-icon">
                      <ConditionIcon condition={option.value} />
                    </span>
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>

              <label htmlFor="returnProofImage">Return Photo <span className="return-optional">(Optional)</span></label>
              <input
                id="returnProofImage"
                ref={proofInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="return-proof-input-hidden"
                onChange={(e) => pickProofFile(e.target.files?.[0] || null)}
                disabled={Boolean(returningTxId)}
              />
              <div
                className={`return-photo-dropzone ${isProofDragActive ? "drag-active" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => !returningTxId && proofInputRef.current?.click()}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !returningTxId) {
                    e.preventDefault();
                    proofInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsProofDragActive(true);
                }}
                onDragLeave={() => setIsProofDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsProofDragActive(false);
                  pickProofFile(e.dataTransfer.files?.[0] || null);
                }}
              >
                <span className="return-upload-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 16.2V8.7M8.9 11.9 12 8.7l3.1 3.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M7.1 17.8a3.4 3.4 0 0 1-2.9-3.5 3.5 3.5 0 0 1 3.5-3.4h.3A4.9 4.9 0 0 1 17.6 9a3.9 3.9 0 0 1 2.3 7.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <p className="return-drop-main">
                  Click to upload <span>or drag and drop</span>
                </p>
                <p className="return-drop-sub">SVG, PNG, JPG or GIF (max. 800x400px)</p>
              </div>

              {returnProofFile && (
                <div className="return-proof-file">
                  <span>{returnProofFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setReturnProofFile(null)}
                    disabled={Boolean(returningTxId)}
                  >
                    Remove
                  </button>
                </div>
              )}

              {returnError && <div className="dashboard-alert dashboard-alert-error">{returnError}</div>}
            </div>

            <div className="return-modal-footer">
              <span className="return-recorded-label">
                Return recorded on {formatDate(new Date())}
              </span>
              <div className="return-modal-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={closeReturnModal}
                  disabled={Boolean(returningTxId)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-confirm"
                  onClick={confirmReturn}
                  disabled={Boolean(returningTxId)}
                >
                  {returningTxId ? "Returning..." : "Confirm Return"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}