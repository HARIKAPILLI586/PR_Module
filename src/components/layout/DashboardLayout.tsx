import React, { ReactNode, useState } from "react";
import { Box, Tooltip } from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Add as AddIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  Badge as BadgeIcon,
  Menu as MenuIcon,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import TracknowLogo from "../../Tracknow_logo.svg";

const SIDEBAR_W = 220;

interface DashboardLayoutProps {
  children: ReactNode;
  showSearch?: boolean;
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, active, onClick }) => (
  <Box
    onClick={onClick}
    sx={{
      display: "flex", alignItems: "center", gap: 1.5,
      px: 2, py: 1.1,
      borderRadius: "8px",
      mx: 1, mb: 0.5,
      cursor: "pointer",
      color: active ? "#ffffff" : "#9ca3af",
      background: active ? "#4263eb" : "transparent",
      fontSize: "14px", fontWeight: active ? 600 : 400,
      transition: "all 0.15s ease",
      userSelect: "none",
      "&:hover": {
        background: active ? "#4263eb" : "rgba(255,255,255,0.06)",
        color: active ? "#fff" : "#e5e7eb",
      },
    }}
  >
    <Box sx={{ fontSize: 18, display: "flex", alignItems: "center", color: active ? "#fff" : "#6b7280" }}>
      {icon}
    </Box>
    <span>{label}</span>
  </Box>
);

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, showSearch }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const handleLogout = async () => {
    try { await logout(); navigate("/login", { replace: true }); }
    catch { navigate("/login", { replace: true }); }
  };

  const activeTab = () => {
    if (location.pathname.includes("create-pr")) return "create-pr";
    if (location.pathname.includes("employee/dashboard")) return "dashboard";
    if (location.pathname.includes("pending-approvals")) return "pending-approvals";
    if (location.pathname.includes("approved-pr")) return "approved-pr";
    if (location.pathname.includes("approver/dashboard")) return "approver-dashboard";
    return "";
  };

  const isEmployee = user?.role === "EMPLOYEE";
  const isBuyer = user?.role === "BUYER";
  const isOtherRole = !isEmployee && !isBuyer;

  const brandColor = isEmployee ? "#6366f1" : isBuyer ? "#0ea5e9" : "#10b981";
  const brandLabel = isEmployee ? "Employee Portal" : isBuyer ? "Buyer Portal" : "Management";
  const brandInitial = brandLabel[0];

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", background: "#f4f5f7" }}>
      {/* ── Sidebar ── */}
      {sidebarOpen && (
        <Box sx={{
          width: SIDEBAR_W, minHeight: "100vh",
          background: "#1a1d2e",
          display: "flex", flexDirection: "column",
          position: "fixed", left: 0, top: 0, bottom: 0,
          zIndex: 200,
          boxShadow: "2px 0 12px rgba(0,0,0,0.15)",
        }}>
          {/* Brand header */}
          <Box sx={{
            px: 2, pt: 2.5, pb: 2,
            borderBottom: "1px solid rgba(255,255,255,0.06)",
          }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{
                width: 34, height: 34, borderRadius: "8px",
                background: brandColor,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "14px", fontWeight: 800, color: "#fff", flexShrink: 0,
              }}>
                {brandInitial}
              </Box>
              <Box>
                <Box sx={{ color: brandColor, fontSize: "13px", fontWeight: 700, lineHeight: 1.2 }}>
                  {brandLabel}
                </Box>
                <Box sx={{ color: "#4b5563", fontSize: "11px" }}>TrackNow</Box>
              </Box>
            </Box>
          </Box>

          {/* Nav label */}
          <Box sx={{ px: 3, pt: 2, pb: 0.5 }}>
            <Box sx={{ color: "#374151", fontSize: "10px", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Navigation
            </Box>
          </Box>

          {/* Nav items */}
          <Box sx={{ flex: 1, pt: 0.5 }}>
            {isEmployee && (
              <>
                <NavItem icon={<DashboardIcon fontSize="small" />} label="Dashboard"
                  active={activeTab() === "dashboard"} onClick={() => navigate("/employee/dashboard")} />
                {!location.pathname.includes("pr-details") && (
                  <NavItem icon={<AddIcon fontSize="small" />} label="New PR"
                    active={activeTab() === "create-pr"}
                    onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })} />
                )}
              </>
            )}
            {isBuyer && (
              <>
                <NavItem icon={<DashboardIcon fontSize="small" />} label="Dashboard"
                  active={activeTab() === "dashboard"} onClick={() => navigate("/employee/dashboard")} />
                <NavItem icon={<AddIcon fontSize="small" />} label="New PR"
                  active={activeTab() === "create-pr"}
                  onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })} />
                <NavItem icon={<DashboardIcon fontSize="small" />} label="Approver Dashboard"
                  active={activeTab() === "approver-dashboard"} onClick={() => navigate("/approver/dashboard")} />
              </>
            )}
            {isOtherRole && (
              <NavItem icon={<DashboardIcon fontSize="small" />} label="Dashboard"
                active={activeTab() === "approver-dashboard"} onClick={() => navigate("/approver/dashboard")} />
            )}
          </Box>

          {/* User profile strip */}
          <Box sx={{ borderTop: "1px solid rgba(255,255,255,0.06)", p: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
              <Box sx={{
                width: 36, height: 36, borderRadius: "50%",
                background: brandColor,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "14px", fontWeight: 700, color: "#fff", flexShrink: 0,
              }}>
                {(user?.name || user?.username || "U")[0].toUpperCase()}
              </Box>
              <Box sx={{ overflow: "hidden" }}>
                <Box sx={{ color: "#e5e7eb", fontSize: "13px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.name || user?.username || "—"}
                </Box>
                <Box sx={{ color: "#6b7280", fontSize: "11px" }}>{user?.role || "—"}</Box>
              </Box>
            </Box>
            <Box
              onClick={handleLogout}
              sx={{
                display: "flex", alignItems: "center", gap: 1,
                color: "#ef4444", fontSize: "13px", fontWeight: 500,
                cursor: "pointer", px: 1, py: 0.5, borderRadius: "6px",
                "&:hover": { background: "rgba(239,68,68,0.08)" },
              }}
            >
              <LogoutIcon sx={{ fontSize: 16 }} />
              Logout
            </Box>
          </Box>
        </Box>
      )}

      {/* ── Main content ── */}
      <Box sx={{
        flex: 1,
        ml: sidebarOpen ? `${SIDEBAR_W}px` : 0,
        transition: "margin-left 0.2s ease",
        minHeight: "100vh",
        display: "flex", flexDirection: "column",
        background: "#f4f5f7",
      }}>
        {/* Top bar */}
        <Box sx={{
          height: 56,
          background: "#ffffff",
          borderBottom: "1px solid #e8eaed",
          display: "flex", alignItems: "center",
          px: 3, gap: 2,
          position: "sticky", top: 0, zIndex: 100,
          boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
        }}>
          <Tooltip title={sidebarOpen ? "Collapse" : "Expand"}>
            <Box
              onClick={() => setSidebarOpen(p => !p)}
              sx={{
                width: 32, height: 32, borderRadius: "8px",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", color: "#6b7280",
                "&:hover": { background: "#f3f4f6", color: "#1a1d2e" },
              }}
            >
              <MenuIcon fontSize="small" />
            </Box>
          </Tooltip>

          {showSearch && (
            <Box sx={{ position: "relative", flex: 1, maxWidth: 340 }}>
              <input
                type="text" placeholder="Search requisitions..."
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                style={{
                  width: "100%", padding: "7px 14px 7px 36px",
                  borderRadius: "8px", border: "1px solid #e5e7eb",
                  background: "#f9fafb", color: "#374151", fontSize: "14px",
                  outline: "none",
                }}
                onFocus={e => e.target.style.borderColor = "#4263eb"}
                onBlur={e => e.target.style.borderColor = "#e5e7eb"}
              />
              <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", fontSize: 15 }}>⌕</span>
            </Box>
          )}

          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{
              width: 32, height: 32, borderRadius: "50%",
              background: brandColor,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "13px", fontWeight: 700, color: "#fff",
            }}>
              {(user?.name || "U")[0].toUpperCase()}
            </Box>
            <Box sx={{ display: { xs: "none", sm: "block" } }}>
              <Box sx={{ fontSize: "13px", fontWeight: 600, color: "#1a1d2e" }}>
                {user?.name || "—"}
              </Box>
              <Box sx={{ fontSize: "11px", color: "#9ca3af" }}>
                {user?.role || "—"}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Page content */}
        <Box sx={{ flex: 1, p: "28px 32px" }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
