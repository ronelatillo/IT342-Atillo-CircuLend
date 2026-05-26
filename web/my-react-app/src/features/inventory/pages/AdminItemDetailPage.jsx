import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import ItemFormModal, { EMPTY_ITEM_FORM } from "@/features/inventory/components/ItemFormModal";
import { getCategoryIcon } from "@/shared/constants/categoryIcons";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import "@/features/admin/pages/AdminDashboard.css";
import "./adminItemDetailPage.css";

const initialForm = { ...EMPTY_ITEM_FORM };

async function requestJson(path, options = {}) {
  const res = await getApiClient().request(path, options);

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok || body?.success === false) {
    const message = body?.error?.message || body?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.code = body?.error?.code;
    err.status = res.status;
    throw err;
  }

  return body;
}

const resolveFileUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
};

const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
};

const formatItemCode = (id) => `ITM-${String(id).padStart(4, "0")}`;

const normalizeTxStatus = (status) => {
  const s = String(status || "").toUpperCase();
  if (s === "ACTIVE" || s === "BORROWED") return "ACTIVE";
  if (s === "COMPLETED" || s === "RETURNED") return "COMPLETED";
  return s;
};

const getStatusClass = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "available") return "available";
  if (normalized === "borrowed") return "borrowed";
  if (normalized === "maintenance") return "maintenance";
  return "default";
};

const getStatusLabel = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "available") return "Available";
  if (normalized === "borrowed") return "Borrowed";
  if (normalized === "maintenance") return "Maintenance";
  return status || "—";
};

const formatBorrowerLabel = (tx) => {
  const name = tx?.borrowerName || tx?.borrowerEmail || "Unknown";
  const userId = tx?.userId ?? "—";
  return `${name} (ID:${userId})`;
};

const formatTxLine = (tx) => {
  const date = formatShortDate(tx.returnDate || tx.borrowDate);
  const borrower = formatBorrowerLabel(tx);
  if (normalizeTxStatus(tx.status) === "COMPLETED") {
    return `${date}: Returned by ${borrower}`;
  }
  return `${date}: Borrowed by ${borrower}`;
};

function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14.5 5.5l4 4L9 19H5v-4L14.5 5.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 7h12M9 7V5h6v2M8 7l1 12h6l1-12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [similarItems, setSimilarItems] = useState([]);
  const [itemTx, setItemTx] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const currentHolder = useMemo(() => {
    const activeTx = itemTx.find((tx) => normalizeTxStatus(tx.status) === "ACTIVE");
    if (!activeTx) return null;
    return formatBorrowerLabel(activeTx);
  }, [itemTx]);

  const last3 = useMemo(() => itemTx.slice(0, 3), [itemTx]);

  const loadDetail = async () => {
    setLoading(true);
    setError("");
    try {
      const itemBody = await requestJson(`/api/items/${id}`, { method: "GET" });
      const detail = itemBody?.data;
      setItem(detail);

      const listBody = await requestJson("/api/items?page=0&size=20", { method: "GET" });
      const content = listBody?.data?.content || [];
      const sameCategory = content.filter(
        (x) => x.itemId !== detail.itemId && x.categoryId === detail.categoryId
      );
      setSimilarItems(sameCategory.slice(0, 3));

      const txBody = await requestJson("/api/admin/transactions?page=0&size=200", { method: "GET" });
      const txAll = txBody?.data || [];
      const filtered = txAll
        .filter((tx) => Number(tx.itemId) === Number(detail.itemId))
        .sort((a, b) => new Date(b.borrowDate || 0) - new Date(a.borrowDate || 0));

      setItemTx(filtered);
    } catch (err) {
      setError(err.message || "Failed to load item details.");
      setItem(null);
      setSimilarItems([]);
      setItemTx([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const openEditModal = () => {
    if (!item) return;
    setForm({
      name: item.name || "",
      description: item.description || "",
      assetTag: item.assetTag || "",
      categoryId: item.categoryId ? String(item.categoryId) : "",
      imageFile: null,
    });
    setActionError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setForm(initialForm);
    setActionError("");
  };

  const onFormChange = (event) => {
    if (event?.name === "imageFile") {
      setForm((prev) => ({ ...prev, imageFile: event.value }));
      return;
    }

    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setActionError("");

    try {
      if (!form.name.trim() || !form.assetTag.trim() || !String(form.categoryId).trim()) {
        throw new Error("Name, asset tag, and category are required.");
      }

      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("description", form.description || "");
      fd.append("assetTag", form.assetTag.trim());
      fd.append("categoryId", String(form.categoryId).trim());
      if (form.imageFile) fd.append("imageFile", form.imageFile);

      await requestJson(`/api/admin/items/${id}`, { method: "PUT", body: fd });
      closeModal();
      await loadDetail();
    } catch (err) {
      setActionError(err.message || "Failed to update item.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    const ok = window.confirm(`Delete "${item.name}"?`);
    if (!ok) return;

    try {
      await requestJson(`/api/admin/items/${id}`, { method: "DELETE" });
      navigate("/admin/inventory", { replace: true });
    } catch (err) {
      setActionError(err.message || "Failed to delete item.");
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main-content">
        <AdminNavbar />

        <div className="admin-item-page">
          <header className="admin-item-header">
            <div className="admin-item-header-text">
              <h1>Item Details</h1>
              <p>Review item information, borrowing history, and manage inventory records.</p>
            </div>
            <button
              type="button"
              className="admin-item-back-btn"
              onClick={() => navigate("/admin/inventory")}
            >
              Back to Inventory
            </button>
          </header>

          {loading && <div className="alert">Loading item details...</div>}
          {!loading && error && <div className="alert-error">{error || "Item not found."}</div>}

          {!loading && !error && item && (
            <>
              {actionError && !modalOpen && <div className="alert-error">{actionError}</div>}

              <section className="admin-item-top">
                <div className="admin-item-card admin-item-image-wrap">
                  <img
                    src={resolveFileUrl(item.imageFileUrl) || "https://via.placeholder.com/900x560"}
                    alt={item.name}
                    className="admin-item-image"
                  />
                </div>

                <aside className="admin-item-card admin-item-panel">
                  <h2 className="admin-item-name">{item.name}</h2>

                  <p className="admin-item-id-line">
                    <strong>Item ID:</strong> {formatItemCode(item.itemId)}
                  </p>

                  <p className="admin-item-category-line">
                    {getCategoryIcon(item.categoryName) && (
                      <img src={getCategoryIcon(item.categoryName)} alt="" />
                    )}
                    <span>{item.categoryName || "Uncategorized"}</span>
                  </p>

                  <hr className="admin-item-divider" />

                  <div className={`admin-item-status-pill ${getStatusClass(item.status)}`}>
                    <span className="admin-item-status-dot" aria-hidden="true" />
                    {getStatusLabel(item.status)}
                  </div>

                  <hr className="admin-item-divider" />

                  <h3 className="admin-item-desc-heading">Description</h3>
                  <p className="admin-item-description">{item.description || "No description available."}</p>

                  <div className="admin-item-details-box">
                    <h4>Admin Details</h4>
                    <p>
                      <strong>Asset Tag:</strong> {item.assetTag || "—"}
                    </p>
                    <p>
                      <strong>Current Holder:</strong> {currentHolder || "None"}
                    </p>

                    <h5>Last 3 transactions</h5>
                    {last3.length === 0 ? (
                      <p className="admin-item-muted">No transactions yet.</p>
                    ) : (
                      <ul className="admin-item-tx-list">
                        {last3.map((tx) => (
                          <li key={tx.transactionId}>{formatTxLine(tx)}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <hr className="admin-item-divider" />

                  <div className="admin-item-actions">
                    <button type="button" className="admin-item-edit-btn" onClick={openEditModal}>
                      <IconEdit />
                      Edit Item
                    </button>
                    <button type="button" className="admin-item-delete-btn" onClick={handleDelete}>
                      <IconTrash />
                      Delete Item
                    </button>
                  </div>
                </aside>
              </section>

              <section className="admin-item-similar-section">
                <div className="admin-item-similar-header">
                  <h3>Similar Items</h3>
                  <button
                    type="button"
                    className="admin-item-see-all-btn"
                    onClick={() => navigate("/admin/inventory")}
                  >
                    See All
                  </button>
                </div>

                {similarItems.length === 0 ? (
                  <div className="admin-item-similar-empty">No similar items found.</div>
                ) : (
                  <div className="admin-item-similar-grid">
                    {similarItems.map((similar) => (
                      <article key={similar.itemId} className="admin-item-similar-card">
                        <img
                          src={resolveFileUrl(similar.imageFileUrl) || "https://via.placeholder.com/320x200"}
                          alt={similar.name}
                        />
                        <div className="admin-item-similar-body">
                          <h4>{similar.name}</h4>
                          <p>{similar.categoryName || "Uncategorized"}</p>
                          <button type="button" onClick={() => navigate(`/admin/items/${similar.itemId}`)}>
                            View Details
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      <ItemFormModal
        isOpen={modalOpen}
        mode="edit"
        title="Edit Item"
        subtitle="Update item details, category, asset tag, or replace the image."
        submitLabel="Save Changes"
        form={form}
        onChange={onFormChange}
        onSubmit={handleEditSubmit}
        onClose={closeModal}
        submitting={submitting}
        error={actionError}
        existingImageUrl={item?.imageFileUrl || ""}
      />
    </div>
  );
}
