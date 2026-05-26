import React, { useState } from "react";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import ItemFormModal, { EMPTY_ITEM_FORM } from "./ItemFormModal";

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
    throw new Error(message);
  }

  return body;
}

export default function AddItemModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_ITEM_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onFormChange = (event) => {
    if (event?.name === "imageFile") {
      setForm((prev) => ({ ...prev, imageFile: event.value }));
      return;
    }

    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleClose = () => {
    if (submitting) return;
    setForm(EMPTY_ITEM_FORM);
    setError("");
    onClose?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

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

      const body = await requestJson("/api/admin/items", { method: "POST", body: fd });

      setForm(EMPTY_ITEM_FORM);
      setError("");
      onClose?.();
      onCreated?.(body?.data);
    } catch (err) {
      setError(err.message || "Failed to add item.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ItemFormModal
      isOpen={isOpen}
      mode="create"
      title="Add New Item"
      subtitle="Create a new inventory item with name, tag, category, and optional image."
      submitLabel="Add Item"
      form={form}
      onChange={onFormChange}
      onSubmit={handleSubmit}
      onClose={handleClose}
      submitting={submitting}
      error={error}
    />
  );
}
