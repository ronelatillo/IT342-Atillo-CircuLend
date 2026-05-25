import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "@/features/admin/components/AdminNavbar";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import { getCategoryIcon } from "@/shared/constants/categoryIcons";
import "@/features/admin/pages/AdminDashboard.css";
import "./InventoryManagementPage.css";
import AddItemModal from "@/features/inventory/components/AddItemModal";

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

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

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

export default function InventoryManagementPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const body = await requestJson("/api/items?page=0&size=200", { method: "GET" });
      setItems(body?.data?.content || []);
    } catch (err) {
      setItems([]);
      setError(err.message || "Failed to load inventory items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = [
        item.itemId,
        formatItemCode(item.itemId),
        item.name,
        item.categoryName,
        item.assetTag,
        item.status,
        item.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, search]);

  const stats = useMemo(() => {
    const available = items.filter((i) => String(i.status).toUpperCase() === "AVAILABLE").length;
    const borrowed = items.filter((i) => String(i.status).toUpperCase() === "BORROWED").length;
    const maintenance = items.filter((i) => String(i.status).toUpperCase() === "MAINTENANCE").length;
    return { total: items.length, available, borrowed, maintenance };
  }, [items]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = filteredItems.length === 0 ? 0 : safePage * pageSize + 1;
  const pageEnd = Math.min((safePage + 1) * pageSize, filteredItems.length);
  const paginatedItems = filteredItems.slice(safePage * pageSize, safePage * pageSize + pageSize);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const handleDelete = async (item) => {
    const ok = window.confirm(`Delete "${item.name}"?`);
    if (!ok) return;

    setActionError("");
    setSuccessMessage("");

    try {
      await requestJson(`/api/admin/items/${item.itemId}`, { method: "DELETE" });
      setSuccessMessage("Item deleted successfully.");
      await loadItems();
    } catch (err) {
      setActionError(err.message || "Failed to delete item.");
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <div className="admin-main-content">
        <AdminNavbar />

        <div className="admin-inv-page">
          <header className="admin-inv-header">
            <div className="admin-inv-header-text">
              <h1>Inventory Management</h1>
              <p>Manage items, categories, asset tags, and availability.</p>
            </div>
            <div className="admin-inv-header-actions">
              <div className="admin-inv-stats">
                <div className="admin-inv-stat-chip">
                  <span>Total</span>
                  <strong>{stats.total}</strong>
                </div>
                <div className="admin-inv-stat-chip">
                  <span>Available</span>
                  <strong>{stats.available}</strong>
                </div>
                <div className="admin-inv-stat-chip">
                  <span>Borrowed</span>
                  <strong>{stats.borrowed}</strong>
                </div>
                <div className="admin-inv-stat-chip">
                  <span>Maintenance</span>
                  <strong>{stats.maintenance}</strong>
                </div>
              </div>
              <button
                className="admin-inv-add-btn"
                type="button"
                onClick={() => setIsAddModalOpen(true)}
              >
                <IconPlus />
                Add New Item
              </button>
            </div>
          </header>

          {loading && <div className="alert">Loading inventory...</div>}
          {successMessage && <div className="alert-success">{successMessage}</div>}
          {actionError && <div className="alert-error">{actionError}</div>}
          {!loading && error && <div className="alert-error">{error}</div>}

          {!loading && !error && (
            <section className="admin-inv-card">
              <div className="admin-inv-card-header">
                <h2>All Inventory Items</h2>
                <span>{filteredItems.length} items</span>
              </div>

              <div className="admin-inv-toolbar">
                <div className="admin-inv-search-wrap">
                  <IconSearch />
                  <input
                    className="admin-inv-search"
                    type="text"
                    placeholder="Search by name, category, tag, or status..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                  />
                </div>
                <label className="admin-inv-rows-select">
                  Rows
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(0);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </label>
              </div>

              <div className="admin-inv-table-wrap">
                <table className="admin-inv-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Item ID</th>
                      <th>Category</th>
                      <th>Asset Tag</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-cell">
                          {search.trim()
                            ? "No items match your search."
                            : "No inventory items found."}
                        </td>
                      </tr>
                    ) : (
                      paginatedItems.map((item) => {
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
                                  <span>{item.description?.slice(0, 48) || "No description"}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="admin-inv-id">{formatItemCode(item.itemId)}</span>
                            </td>
                            <td>
                              <span className="admin-inv-category">
                                {categoryIcon && (
                                  <img
                                    src={categoryIcon}
                                    alt=""
                                    className="admin-inv-category-icon"
                                  />
                                )}
                                {item.categoryName || "Uncategorized"}
                              </span>
                            </td>
                            <td>
                              {item.assetTag ? (
                                <span className="admin-inv-tag">{item.assetTag}</span>
                              ) : (
                                <span className="admin-inv-empty">—</span>
                              )}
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
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="admin-inv-footer">
                <span>
                  {filteredItems.length === 0
                    ? "Showing 0 of 0 items"
                    : `Showing ${pageStart} to ${pageEnd} of ${filteredItems.length} items`}
                </span>
                <div className="admin-inv-pagination">
                  <button
                    type="button"
                    className="admin-inv-page-btn"
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <button type="button" className="admin-inv-page-btn active">
                    {safePage + 1}
                  </button>
                  <button
                    type="button"
                    className="admin-inv-page-btn"
                    disabled={safePage + 1 >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <AddItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={async () => {
          setIsAddModalOpen(false);
          setActionError("");
          setSuccessMessage("Item added successfully.");
          await loadItems();
        }}
      />
    </div>
  );
}
