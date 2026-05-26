import React, { useEffect, useMemo, useRef, useState } from "react";
import { getCategoryIcon } from "@/shared/constants/categoryIcons";
import "./ItemFormModal.css";

export const ITEM_CATEGORY_OPTIONS = [
  { id: 1, label: "Electronics" },
  { id: 2, label: "Sports" },
  { id: 3, label: "Technology" },
  { id: 4, label: "Exercise" },
  { id: 5, label: "Instruments" },
];

export const EMPTY_ITEM_FORM = {
  name: "",
  description: "",
  assetTag: "",
  categoryId: "",
  imageFile: null,
};

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 7l10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 16V8m0 0l-3 3m3-3l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function resolveFileUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function ItemFormModal({
  isOpen,
  mode = "create",
  title,
  subtitle,
  submitLabel,
  form,
  onChange,
  onSubmit,
  onClose,
  submitting = false,
  error = "",
  existingImageUrl = "",
}) {
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!form.imageFile) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(form.imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [form.imageFile]);

  const displayImage = previewUrl || (existingImageUrl ? resolveFileUrl(existingImageUrl) : "");
  const selectedCategory = ITEM_CATEGORY_OPTIONS.find(
    (option) => String(option.id) === String(form.categoryId)
  );

  const uploadHint = useMemo(() => {
    if (mode === "edit") return "PNG, JPEG, or WEBP up to 5MB. Leave empty to keep current image.";
    return "PNG, JPEG, or WEBP up to 5MB.";
  }, [mode]);

  if (!isOpen) return null;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose?.();
  };

  const handleFileChange = (file) => {
    onChange?.({ name: "imageFile", value: file });
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleFileChange(file);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="item-form-modal-backdrop" onClick={handleBackdropClick} role="presentation">
      <div className="item-form-modal" role="dialog" aria-modal="true" aria-labelledby="item-form-modal-title">
        <div className="item-form-modal-header">
          <div className="item-form-modal-header-text">
            <h2 id="item-form-modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="item-form-modal-close"
            aria-label="Close modal"
            disabled={submitting}
            onClick={onClose}
          >
            <IconClose />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="item-form-modal-body">
            <div className="item-form-modal-form">
            <div className="item-form-modal-upload">
              <span className="item-form-modal-upload-label">
                {mode === "edit" ? "Item Image" : "Upload Image"}
              </span>
              <div
                className={`item-form-modal-dropzone ${displayImage ? "has-preview" : ""} ${dragActive ? "drag-active" : ""}`}
                onClick={openFilePicker}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openFilePicker();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                aria-label="Upload item image"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  name="imageFile"
                  accept="image/png,image/jpeg,image/webp"
                  className="item-form-modal-file-input"
                  onChange={(event) => handleFileChange(event.target.files?.[0] || null)}
                />
                {displayImage ? (
                  <>
                    <img src={displayImage} alt="Item preview" className="item-form-modal-preview" />
                    <div className="item-form-modal-preview-overlay">
                      <span>Click or drop to replace image</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="item-form-modal-dropzone-icon">
                      <IconUpload />
                    </div>
                    <p className="item-form-modal-dropzone-title">Drop an image here or click to browse</p>
                    <p className="item-form-modal-dropzone-hint">{uploadHint}</p>
                  </>
                )}
              </div>
            </div>

            <div className="item-form-modal-grid">
              <label className="item-form-modal-field item-form-modal-field-full">
                <span>
                  Item Name <span className="required">*</span>
                </span>
                <input
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  placeholder="e.g. DSLR Camera Kit"
                  required
                />
              </label>

              <label className="item-form-modal-field">
                <span>
                  Asset Tag <span className="required">*</span>
                </span>
                <input
                  name="assetTag"
                  value={form.assetTag}
                  onChange={onChange}
                  placeholder="e.g. CAM-001"
                  required
                />
              </label>

              <label className="item-form-modal-field">
                <span>
                  Category <span className="required">*</span>
                </span>
                <select name="categoryId" value={form.categoryId} onChange={onChange} required>
                  <option value="">Select category</option>
                  {ITEM_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              {selectedCategory && getCategoryIcon(selectedCategory.label) && (
                <div className="item-form-modal-field item-form-modal-field-full">
                  <span>Category Preview</span>
                  <div className="item-form-modal-category-preview">
                    <img
                      src={getCategoryIcon(selectedCategory.label)}
                      alt=""
                    />
                    {selectedCategory.label}
                  </div>
                </div>
              )}

              <label className="item-form-modal-field item-form-modal-field-full">
                <span>Description</span>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={onChange}
                  rows={4}
                  placeholder="Brief details about the item, condition, or included accessories..."
                />
              </label>
            </div>

            {error && <div className="item-form-modal-error">{error}</div>}
            </div>
          </div>

          <div className="item-form-modal-footer">
            <button
              type="button"
              className="item-form-modal-cancel-btn"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="item-form-modal-submit-btn" disabled={submitting}>
              {submitting ? "Saving..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
