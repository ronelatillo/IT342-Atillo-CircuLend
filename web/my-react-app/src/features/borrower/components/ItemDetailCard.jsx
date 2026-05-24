import React from "react";
import { useNavigate } from "react-router-dom";
import "./ItemDetailCard.css";
import { getItemStatusMeta } from "@/shared/constants/itemStatusMeta";

export default function SimilarItemCard({ item }) {
  const navigate = useNavigate();
  const statusMeta = getItemStatusMeta(item?.status);

  return (
    <div className="similar-card">
      <img className="main-image"
        src={item.imageFileUrl}
        alt={item.name}
      />

      <div className="similar-content">
        <h4>{item.name || "Unnamed Item"}</h4>
        <p>{item.categoryName || "Uncategorized"}</p>

        <span className={`mini-status ${statusMeta.className}`}>
          <img src={statusMeta.icon} alt="" className="mini-status-icon" />
          <span>{statusMeta.label}</span>
        </span>

        <button
          type="button"
          onClick={() => navigate(`/borrower/items/${item.itemId}`)}
        >
          View Details
        </button>
      </div>
    </div>
  );
}