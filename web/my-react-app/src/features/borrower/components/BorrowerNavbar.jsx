import React, { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import * as auth from "@/shared/security/auth";
import { getApiClient } from "@/shared/api/client/ApiClientSingleton";
import logo from "@/assets/logo.png";
import userIcon from "@/assets/user.png"; // replace with borrower icon if you have one
import chevronDown from "@/assets/down-chevron.png";
import "./BorrowerNavbar.css";

const resolveAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return "";
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
  return `${base.replace(/\/$/, "")}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

const Navbar = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [displayName, setDisplayName] = useState("Borrower");
  const [avatarUrl, setAvatarUrl] = useState("");
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const handleLogout = () => {
    auth.logout();
    setDropdownOpen(false);
    navigate("/login");
  };

  const handleOpenProfile = () => {
    setDropdownOpen(false);
    navigate("/borrower/profile");
  };

  useEffect(() => {
    const onClickOutside = (event) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const onEsc = (event) => {
      if (event.key === "Escape") setDropdownOpen(false);
    };

    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        const res = await getApiClient().request("/api/user/me", { method: "GET" });
        const body = await res.json();
        if (cancelled) return;
        const data = body?.data || null;
        const name = `${data?.firstname || ""} ${data?.lastname || ""}`.trim();
        setDisplayName(name || "Borrower");
        setAvatarUrl(resolveAvatarUrl(data?.avatarUrl));
      } catch {
        if (cancelled) return;
        setDisplayName("Borrower");
        setAvatarUrl("");
      }
    }
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <nav className="borrower-navbar">
      <div className="borrower-nav-left">
        <div className="borrower-logo-section">
          <img className="borrower-nav-icon borrower-nav-logo" src={logo} alt="CircuLend logo" />
          <span className="borrower-logo-text">CircuLend</span>
        </div>
      </div>

      <div className="borrower-nav-right">
        <div className="borrower-nav-links">
          <NavLink
            to="/borrower"
            end
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Home
          </NavLink>

          <NavLink
            to="/borrower/dashboard"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Dashboard
          </NavLink>
        </div>

        <div className="borrower-profile-section" ref={dropdownRef}>
          <button
            className="borrower-dropdown-btn"
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
          >
            <img
              className="borrower-nav-icon borrower-nav-user"
              src={avatarUrl || userIcon}
              alt={displayName}
            />
            <span>{displayName}</span>
            <img className="borrower-nav-icon borrower-nav-chevron" src={chevronDown} alt="Open menu" />
          </button>

          {dropdownOpen && (
            <div className="borrower-menu">
              <button type="button" className="borrower-profile-btn" onClick={handleOpenProfile}>
                Profile
              </button>
              <button type="button" className="borrower-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;