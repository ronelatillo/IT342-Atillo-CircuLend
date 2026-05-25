import React, { useEffect, useState } from "react";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import { useNavigate } from "react-router-dom";
import { getCategoryIcon } from "@/shared/constants/categoryIcons";
import "../pages/InventoryManagementPage.css";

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

const formatItemCode = (id) => `ITM-${String(id).padStart(4, "0")}`;

const getStatusClass = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "available") return "available";
  if (normalized === "borrowed") return "borrowed";
  if (normalized === "maintenance") return "maintenance";
  return "default";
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

function StatusBadge({ status }) {
  const label = String(status || "—").toUpperCase();
  return <span className={`admin-inv-status ${getStatusClass(status)}`}>{label}</span>;
}

const InventoryManagement = () => {
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadInventory = async () => {
    setLoading(true);
    setError("");

    try {
      const body = await requestJson("/api/items?page=0&size=3", { method: "GET" });
      setInventoryItems(body?.data?.content || []);
    } catch (err) {
      setInventoryItems([]);
      setError(err.message || "Failed to fetch inventory items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleDelete = async (item) => {
    const ok = window.confirm(`Delete "${item.name}"?`);
    if (!ok) return;

    setActionError("");
    setSuccessMessage("");

    try {
      await requestJson(`/api/admin/items/${item.itemId}`, { method: "DELETE" });
      setSuccessMessage("Item deleted successfully.");
      await loadInventory();
    } catch (err) {
      setActionError(err.message || "Failed to delete item.");
    }
  };

  return (
    <section className="admin-inv-card">
      <div className="admin-inv-card-header">
        <h2>Inventory Management</h2>
        <button
          type="button"
          className="admin-inv-link"
          onClick={() => navigate("/admin/inventory")}
        >
          View all
        </button>
      </div>

      {successMessage && <div className="alert-success">{successMessage}</div>}
      {actionError && <div className="alert-error">{actionError}</div>}

      <div className="admin-inv-table-wrap">
        <table className="admin-inv-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="4" className="empty-cell">Loading inventory...</td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan="4" className="empty-cell">{error}</td>
              </tr>
            )}

            {!loading && !error && inventoryItems.length === 0 && (
              <tr>
                <td colSpan="4" className="empty-cell">No inventory items found.</td>
              </tr>
            )}

            {!loading &&
              !error &&
              inventoryItems.map((item) => {
                const categoryIcon = getCategoryIcon(item.categoryName);
                return (
                  <tr key={item.itemId}>
                    <td>
                      <div className="admin-inv-item-cell">
                        <img
                          src={resolveFileUrl(item.imageFileUrl) || "https://via.placeholder.com/52"}
                          alt={item.name}
                          className="admin-inv-thumb"
                        />
                        <div className="admin-inv-item-meta">
                          <strong>{item.name}</strong>
                          <span>{formatItemCode(item.itemId)}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="admin-inv-category">
                        {categoryIcon && (
                          <img src={categoryIcon} alt="" className="admin-inv-category-icon" />
                        )}
                        {item.categoryName || "Uncategorized"}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <div className="admin-inv-actions">
                        <button
                          type="button"
                          className="admin-inv-edit-btn"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => navigate(`/admin/items/${item.itemId}`)}
                        >
                          <IconEdit />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-inv-delete-btn"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => handleDelete(item)}
                        >
                          <IconTrash />
                          Delete
                        </button>
                      </div>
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

export default InventoryManagement;
