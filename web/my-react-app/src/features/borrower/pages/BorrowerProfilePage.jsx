import React, { useEffect, useMemo, useState } from "react";
import BorrowerNavbar from "@/features/borrower/components/BorrowerNavbar";
import Footer from "@/shared/layout/Footer";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import userIcon from "@/assets/user.png";
import "./BorrowerProfilePage.css";

const resolveAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return "";
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

export default function BorrowerProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [summary, setSummary] = useState({
    active: 0,
    overdue: 0,
    completed: 0,
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const isLocalAuth = String(profile?.authProvider || "").toUpperCase() === "LOCAL";
  const fullName = useMemo(
    () => `${profile?.firstname || ""} ${profile?.lastname || ""}`.trim() || "—",
    [profile]
  );
  const avatarSrc = useMemo(() => resolveAvatarUrl(profile?.avatarUrl), [profile?.avatarUrl]);
  const parseDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getApiClient().request("/api/user/me", { method: "GET" });
      const body = await res.json();
      setProfile(body?.data || null);
    } catch (err) {
      setProfile(null);
      setError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  const loadActivitySummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await getApiClient().request("/api/transactions/user", {
        method: "GET",
      });
      const body = await res.json();
      const transactions = Array.isArray(body?.data) ? body.data : [];
      const activeRows = transactions.filter(
        (tx) => String(tx?.status).toUpperCase() === "ACTIVE"
      );
      const completedRows = transactions.filter(
        (tx) => String(tx?.status).toUpperCase() === "COMPLETED"
      );
      const overdueRows = activeRows.filter((tx) => {
        const due = parseDate(tx?.dueDate);
        return due && due.getTime() < Date.now();
      });

      setSummary({
        active: activeRows.length,
        overdue: overdueRows.length,
        completed: completedRows.length,
      });
    } catch {
      setSummary({ active: 0, overdue: 0, completed: 0 });
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    loadActivitySummary();
  }, []);

  const onAvatarFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await getApiClient().request("/api/user/me/avatar", {
        method: "PATCH",
        body: data,
      });
      const body = await res.json();
      if (!res.ok || body?.success === false) {
        throw new Error(body?.error?.message || `Upload failed (${res.status})`);
      }
      setProfile(body?.data || profile);
      await loadActivitySummary();
    } catch (err) {
      setError(err.message || "Failed to upload avatar.");
    } finally {
      event.target.value = "";
      setUploading(false);
    }
  };

  const onRemoveAvatar = async () => {
    setRemoving(true);
    setError("");
    try {
      const res = await getApiClient().request("/api/user/me/avatar", { method: "DELETE" });
      const body = await res.json();
      if (!res.ok || body?.success === false) {
        throw new Error(body?.error?.message || `Remove failed (${res.status})`);
      }
      setProfile(body?.data || profile);
      await loadActivitySummary();
    } catch (err) {
      setError(err.message || "Failed to remove avatar.");
    } finally {
      setRemoving(false);
    }
  };

  const onSavePassword = async () => {
    setPasswordFeedback("");
    setPasswordError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await getApiClient().request("/api/user/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const body = await res.json();
      if (!res.ok || body?.success === false) {
        throw new Error(body?.error?.message || `Update failed (${res.status})`);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback(body?.data || "Password updated successfully.");
    } catch (err) {
      setPasswordError(err.message || "Failed to update password.");
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <div className="borrower-profile-page">
      <BorrowerNavbar />
      <main className="borrower-profile-container">
        <h1 className="borrower-profile-title">Profile Management</h1>

        {loading && <div className="borrower-profile-alert">Loading profile...</div>}
        {error && <div className="borrower-profile-alert borrower-profile-alert-error">{error}</div>}

        {!loading && profile && (
          <>
            <section className="borrower-profile-card">
              <div className="borrower-profile-detail-wrap">
                <div className="borrower-profile-left-col">
                  <img
                    src={avatarSrc || userIcon}
                    alt="Profile avatar"
                    className="borrower-profile-avatar"
                  />
                  <div className="borrower-profile-avatar-actions">
                    <label className="borrower-btn borrower-btn-secondary">
                      {uploading ? "Uploading..." : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={onAvatarFileChange}
                        disabled={uploading || removing}
                        hidden
                      />
                    </label>

                    <button
                      type="button"
                      className="borrower-btn borrower-btn-danger"
                      onClick={onRemoveAvatar}
                      disabled={uploading || removing || !profile?.avatarUrl}
                    >
                      {removing ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>

                <div className="borrower-profile-right-col">
                  <div className="borrower-profile-header-row">
                    <label className="borrower-profile-field borrower-profile-field-full">
                      <span>FULL NAME</span>
                      <input type="text" value={fullName} readOnly />
                    </label>
                    <button type="button" className="borrower-btn borrower-btn-light" disabled>
                      Edit Profile
                    </button>
                  </div>

                  <div className="borrower-profile-grid">
                    <label className="borrower-profile-field">
                      <span>ROLE</span>
                      <input type="text" value={profile?.role || "—"} readOnly />
                    </label>

                    <label className="borrower-profile-field">
                      <span>EMAIL ADDRESS</span>
                      <input type="text" value={profile?.email || "—"} readOnly />
                    </label>
                  </div>
                </div>
              </div>

              <div className="borrower-profile-summary-row">
                <span className="borrower-summary-chip borrower-summary-chip-active">
                  Active Borrowings: {summaryLoading ? "..." : summary.active}
                </span>
                <span className="borrower-summary-chip borrower-summary-chip-overdue">
                  Overdue: {summaryLoading ? "..." : summary.overdue}
                </span>
                <span className="borrower-summary-chip borrower-summary-chip-completed">
                  Completed: {summaryLoading ? "..." : summary.completed}
                </span>
              </div>
            </section>

            <section className="borrower-profile-card">
              <h2 className="borrower-profile-section-title">Security &amp; Password</h2>

              {!isLocalAuth ? (
                <p className="borrower-profile-note">
                  Password is managed by Google for this account.
                </p>
              ) : (
                <div className="borrower-password-wrap">
                  <label className="borrower-profile-field">
                    <span>Current Password</span>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                    />
                  </label>

                  <label className="borrower-profile-field">
                    <span>New Password</span>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                    />
                  </label>

                  <label className="borrower-profile-field">
                    <span>Confirm New Password</span>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                  </label>

                  {passwordError && (
                    <div className="borrower-profile-alert borrower-profile-alert-error">
                      {passwordError}
                    </div>
                  )}
                  {passwordFeedback && (
                    <div className="borrower-profile-alert borrower-profile-alert-success">
                      {passwordFeedback}
                    </div>
                  )}

                  <button
                    type="button"
                    className="borrower-btn borrower-btn-primary"
                    onClick={onSavePassword}
                    disabled={passwordBusy}
                  >
                    {passwordBusy ? "Saving..." : "Save Password"}
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
