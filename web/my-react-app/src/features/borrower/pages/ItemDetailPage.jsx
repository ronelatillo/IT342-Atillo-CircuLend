import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BorrowerNavbar from "@/features/borrower/components/BorrowerNavbar";
import Footer from "@/shared/layout/Footer";
import SimilarItemCard from "@/features/borrower/components/ItemDetailCard"
import Camera from "@/assets/camera.jpg"
import "./ItemDetailPage.css";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import { getItemStatusMeta } from "@/shared/constants/itemStatusMeta";
import rightArrow from "@/assets/next.png";

import electronics from "@/assets/electronics.png"
import exercise from "@/assets/exercise.png"
import sports from "@/assets/sports.png"
import technology from "@/assets/technology.png"
import instruments from "@/assets/instruments.png"


const CATEGORY_ICONS = {
  electronics,
  exercise,
  sports,
  technology,
  instruments,
};

export default function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [similarItems, setSimilarItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Borrow modal states
  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [assetTagInput, setAssetTagInput] = useState("");
  const [borrowPurpose, setBorrowPurpose] = useState("");
  const [borrowAgreementChecked, setBorrowAgreementChecked] = useState(false);
  const [borrowSubmitting, setBorrowSubmitting] = useState(false);
  const [borrowMessage, setBorrowMessage] = useState("");

  const isAvailable = useMemo(
    () => String(item?.status || "").toUpperCase() === "AVAILABLE",
    [item]
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const itemRes = await getApiClient().request(`/api/items/${id}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (cancelled) return;
        const itemData = await itemRes.json();
        const detail = itemData.data;
        setItem(detail);

        // Fetch a page of items to simulate "Similar Items"
        const listRes = await getApiClient().request("/api/items?page=0&size=20", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (cancelled) return;
        const listdata = await listRes.json();
        const content = listdata?.data?.content || [];
        const sameCategory = content.filter(
          (x) => x.itemId !== detail.itemId && x.categoryId === detail.categoryId
        );
        setSimilarItems(sameCategory.slice(0, 8));
      } catch (err) {
        if (cancelled) return;
        setError(err.message || "Failed to load item details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const openBorrowModal = () => {
    setBorrowMessage("");
    setAssetTagInput("");
    setBorrowPurpose("");
    setBorrowAgreementChecked(false);
    setShowBorrowModal(true);
  };

  const closeBorrowModal = () => {
    setShowBorrowModal(false);
    setBorrowSubmitting(false);
  };

  const handleConfirmBorrow = async () => {
    if (!item) return;
    if (!assetTagInput.trim()) {
      setBorrowMessage("Please enter the asset tag.");
      return;
    }
    if (!borrowAgreementChecked) {
      setBorrowMessage("Please confirm that you agree to return the item.");
      return;
    }

    setBorrowSubmitting(true);
    setBorrowMessage("");
    try {
      const borrowRes = await getApiClient().request("/api/transactions/borrow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.itemId,
          assetTag: assetTagInput.trim(),
        }),
      });
      const borrowBody = await borrowRes.json();
      if (!borrowRes.ok || borrowBody?.success === false) {
        throw new Error(borrowBody?.error?.message || `Borrow failed (${borrowRes.status})`);
      }

      setBorrowMessage("Borrow successful!");
      alert("Successful Borrow");
      setShowBorrowModal(false);

      // Refresh item status
      const refreshed = await getApiClient().request(`/api/items/${item.itemId}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      const refreshedData = await refreshed.json();
      setItem(refreshedData.data);
    } catch (err) {
      setBorrowMessage(err.message || "Borrow failed.");
    } finally {
      setBorrowSubmitting(false);
    }
  };


  function normalizeCategoryKey(categoryName) {
      // handles "Electronics", "electornics", "electronic items", etc.
      const raw = String(categoryName || "").toLowerCase().trim();
      if (raw.includes("electornic")) return "electronics"; // typo-safe
      if (raw.includes("electronic")) return "electronics";
      if (raw.includes("exercise") || raw.includes("fitness") || raw.includes("gym")) return "exercise";
      if (raw.includes("sport")) return "sports";
      if (raw.includes("instrument")) return "instruments";
      if (raw.includes("tech") || raw.includes("gadget")) return "technology";
      return "technology"; // fallback
    }
    function getCategoryIcon(categoryName) {
      const key = normalizeCategoryKey(categoryName);
      return CATEGORY_ICONS[key] || technology;
    }

  if (loading) {
    return (
      <div className="detail-page">
        <BorrowerNavbar />
        <main className="detail-main"><div className="detail-alert">Loading item details...</div></main>
        <Footer />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="detail-page">
        <BorrowerNavbar />
        <main className="detail-main">
          <div className="detail-alert detail-error">{error || "Item not found."}</div>
        </main>
        <Footer />
      </div>
    );
  }

  const statusMeta = getItemStatusMeta(item.status);
  const borrowAt = new Date();
  const dueAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const borrowAtText = borrowAt.toLocaleString();
  const dueAtText = dueAt.toLocaleString();
  const dueDateShort = dueAt.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="detail-page">
      <BorrowerNavbar />

      <main className="detail-main">
        <div className="breadcrumb">
          <Link to="/borrower">Home</Link>
          <span>&gt;</span>
          <span>{item.categoryName || "Category"}</span>
          <span>&gt;</span>
          <strong>{item.name}</strong>
        </div>

        <h1 className="detail-title">Item Details</h1>

        <section className="detail-top">
          <div className="detail-image-wrap">
            <img
              src={item.imageFileUrl}
              alt={item.name}
              className="detail-image"
            />
          </div>

          <aside className="detail-panel">
            <h2>{item.name}</h2>
            
            <p className="detail-category"> 
              <img
                src={getCategoryIcon(item.categoryName)}
                alt={item.categoryName || "Category"}
                className="inline-icon"
              />
              <span>{item.categoryName || "Uncategorized"}</span>
              </p>

            <div className={`details-status ${statusMeta.className}`}>
              <img src={statusMeta.icon} alt="" className="details-status-icon" />
              <span>{statusMeta.label}</span>
            </div>

            <hr />

            <h3>Description</h3>
            <p className="detail-description">
              {item.description || "No description available for this item."}
            </p>

            <button
              className="borrow-btn"
              onClick={openBorrowModal}
              disabled={!isAvailable}
              type="button"
            >
              {isAvailable ? "Confirm Borrow" : "Item Unavailable"}
            </button>
          </aside>
        </section>

        <section className="similar-section">
          <div className="similar-header">
            <h3>Similar Items</h3>
            <button
              type="button"
              className="see-all-link"
              onClick={() => navigate("/borrower")}
            >
              <span>See All</span>
              <img src={rightArrow} alt="" className="see-all-icon" />
            </button>
          </div>

            <div className="similar-grid">
                {similarItems.length > 0 ? (
                    similarItems.map((s) => <SimilarItemCard key={s.itemId} item={s} />)
                ) : (
                    <div className="detail-alert">No similar items found.</div>
                )}
            </div>
        </section>
      </main>

      <Footer />

      {showBorrowModal && (
        <div className="modal-overlay" onClick={closeBorrowModal}>
          <div className="borrow-modal" onClick={(e) => e.stopPropagation()}>
            <div className="borrow-modal-header">
              <h3>Borrow summary</h3>
              <p>Review details below and confirm to reserve this item.</p>
            </div>

            <div className="borrow-item-summary">
              <img
                src={item.imageFileUrl || Camera}
                alt={item.name}
                className="borrow-item-image"
              />
              <div className="borrow-item-details">
                <h4>{item.name}</h4>
                <div className="borrow-item-meta-row">
                  <span className="borrow-item-category-chip">{item.categoryName || "Uncategorized"}</span>
                  <span className="borrow-item-status-dot">•</span>
                  <span>{isAvailable ? "Available" : "Unavailable"}</span>
                </div>
                <div className="borrow-time-row">
                  <span className="borrow-time-label">Borrow time:</span>
                  <strong>{borrowAtText}</strong>
                </div>
                <div className="borrow-time-row">
                  <span className="borrow-time-label borrow-time-label-due">Due date:</span>
                  <strong className="borrow-due-highlight">{dueAtText}</strong>
                </div>
              </div>
            </div>

            <label htmlFor="assetTagInput">Asset tag</label>
            <input
              id="assetTagInput"
              type="text"
              value={assetTagInput}
              onChange={(e) => setAssetTagInput(e.target.value)}
              placeholder="Enter item asset tag (e.g. DSLR-001)"
            />

            <label htmlFor="borrowPurpose">Purpose</label>
            <select
              id="borrowPurpose"
              value={borrowPurpose}
              onChange={(e) => setBorrowPurpose(e.target.value)}
            >
              <option value="">Select purpose</option>
              <option value="academic">Academic</option>
              <option value="project">Project</option>
              <option value="personal">Personal Use</option>
              <option value="event">Event/Activity</option>
            </select>

            <div className="borrow-agreement-box">
              <label className="borrow-agreement-row">
                <input
                  type="checkbox"
                  checked={borrowAgreementChecked}
                  onChange={(e) => setBorrowAgreementChecked(e.target.checked)}
                />
                <span>I agree to return this item by <strong>{dueDateShort}</strong>.</span>
              </label>
              <p className="borrow-friendly-note">
                Overdue returns are still accepted. Please return when available.
              </p>
            </div>

            {borrowMessage && <div className="detail-alert detail-error">{borrowMessage}</div>}

            <div className="modal-actions">
              <button type="button" onClick={closeBorrowModal} className="ghost-btn">Back</button>
              <button
                type="button"
                onClick={handleConfirmBorrow}
                className="primary-btn"
                disabled={borrowSubmitting}
              >
                {borrowSubmitting ? "Submitting..." : "Confirm Borrow"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}