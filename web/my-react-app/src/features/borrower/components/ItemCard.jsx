import React from "react";
import { useNavigate } from "react-router-dom";
import "./ItemCard.css";
import { getItemStatusMeta } from "@/shared/constants/itemStatusMeta";

export default function ItemCard({ item }) {
  const navigate = useNavigate();

  const {
    itemId,
    name,
    categoryName,
    status = "AVAILABLE",
    imageFileUrl,
  } = item || {};

  const statusMeta = getItemStatusMeta(status);

  return (
    <div className="item-card">
      <div className="item-image">
        <img
          src={imageFileUrl}
        
        />
      </div>

      <div className="item-info">
        <div className="item-header">
          <h3>{name || "Unnamed Item"}</h3>
          <p className="item-category">{categoryName || "Uncategorized"}</p>
        </div>
        <div className="item-meta-divider" />

        <div className={`status-badge ${statusMeta.className}`}>
          <img src={statusMeta.icon} alt="" className="status-icon" />
          <span>{statusMeta.label}</span>
        </div>

        <button
          className="view-details-btn"
          type="button"
          onClick={() => navigate(`/borrower/items/${itemId}`)}
          disabled={!itemId}
        >
          View Details
        </button>
      </div>
    </div>
  );
}