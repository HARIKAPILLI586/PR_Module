import React, { ReactNode, useState } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Tooltip,
} from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Add as AddIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  Badge as BadgeIcon,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import TracknowLogo from "../../Tracknow_logo.svg";

const drawerWidth = 220;

interface DashboardLayoutProps {
  children: ReactNode;
  showSearch?: boolean;
}

const navItemSx = (active: boolean) => ({
  bgcolor: active ? '#f44336' : 'transparent',
  borderRadius: '10px',
  mx: 1,
  mb: 0.5,
  transition: 'all 0.15s ease',
  '&:hover': {
    backgroundColor: active ? '#f44336' : 'rgba(244,67,54,0.1)',
    borderRadius: '10px',
  },
});

const navIconSx = (active: boolean) => ({
  color: active ? '#fff' : '#888',
  minWidth: 'auto',
  mr: 1.5,
  transition: 'color 0.15s',
});

const navTextSx = (active: boolean) => ({
  color: active ? '#fff' : '#999',
  '& .MuiListItemText-primary': {
    fontSize: '14px',
    fontWeight: active ? 600 : 400,
  },
});

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, showSearch }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      navigate("/login", { replace: true });
    }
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

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", background: "#000" }}>
      {/* Sidebar */}
      <Drawer
        variant={sidebarOpen ? "persistent" : "temporary"}
        open={sidebarOpen}
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: "border-box",
            background: "#0d0d0d",
            borderRight: "1px solid #1a1a1a",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          },
        }}
      >
        {/* Top Section */}
        <Box>
          {/* Logo */}
          <Box sx={{
            px: 2, py: 2.5,
            borderBottom: '1px solid #1a1a1a',
            mb: 1,
          }}>
            <img
              src={TracknowLogo}
              alt="TrackNow Logo"
              style={{ width: "180px", height: "auto", display: "block", margin: "0 auto" }}
            />
          </Box>

          {/* Nav */}
          <List sx={{ px: 0.5, pt: 1 }}>
            {isEmployee && (
              <>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/employee/dashboard")}
                    sx={navItemSx(activeTab() === "dashboard")}
                  >
                    <ListItemIcon sx={navIconSx(activeTab() === "dashboard")}>
                      <DashboardIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Dashboard" sx={navTextSx(activeTab() === "dashboard")} />
                  </ListItemButton>
                </ListItem>

                {!location.pathname.includes("pr-details") && (
                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })}
                      sx={navItemSx(activeTab() === "create-pr")}
                    >
                      <ListItemIcon sx={navIconSx(activeTab() === "create-pr")}>
                        <AddIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary="Create PR" sx={navTextSx(activeTab() === "create-pr")} />
                    </ListItemButton>
                  </ListItem>
                )}
              </>
            )}

            {isBuyer && (
              <>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/employee/dashboard")}
                    sx={navItemSx(activeTab() === "dashboard")}
                  >
                    <ListItemIcon sx={navIconSx(activeTab() === "dashboard")}>
                      <DashboardIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Dashboard" sx={navTextSx(activeTab() === "dashboard")} />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })}
                    sx={navItemSx(activeTab() === "create-pr")}
                  >
                    <ListItemIcon sx={navIconSx(activeTab() === "create-pr")}>
                      <AddIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Create PR" sx={navTextSx(activeTab() === "create-pr")} />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/approver/dashboard")}
                    sx={navItemSx(activeTab() === "approver-dashboard")}
                  >
                    <ListItemIcon sx={navIconSx(activeTab() === "approver-dashboard")}>
                      <DashboardIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Approver Dashboard" sx={navTextSx(activeTab() === "approver-dashboard")} />
                  </ListItemButton>
                </ListItem>
              </>
            )}

            {isOtherRole && (
              <ListItem disablePadding>
                <ListItemButton
                  onClick={() => navigate("/approver/dashboard")}
                  sx={navItemSx(activeTab() === "approver-dashboard")}
                >
                  <ListItemIcon sx={navIconSx(activeTab() === "approver-dashboard")}>
                    <DashboardIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Dashboard" sx={navTextSx(activeTab() === "approver-dashboard")} />
                </ListItemButton>
              </ListItem>
            )}
          </List>
        </Box>

        {/* Bottom — User Strip + Logout */}
        <Box>
          {/* User info strip */}
          <Box sx={{
            mx: 1.5, mb: 1,
            p: 1.5,
            background: 'rgba(244,67,54,0.06)',
            border: '1px solid rgba(244,67,54,0.1)',
            borderRadius: '10px',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <PersonIcon sx={{ fontSize: 16, color: '#f44336' }} />
              <Box sx={{ color: '#ddd', fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name || user?.username || '—'}
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <BadgeIcon sx={{ fontSize: 14, color: '#ff9800' }} />
              <Box sx={{ color: '#666', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {user?.role || '—'}
              </Box>
            </Box>
          </Box>

          <Divider sx={{ bgcolor: "#1a1a1a", mx: 1.5 }} />

          <List sx={{ px: 0.5, pb: 1 }}>
            <ListItem disablePadding>
              <ListItemButton
                onClick={handleLogout}
                sx={{
                  borderRadius: '10px',
                  mx: 1,
                  mt: 0.5,
                  '&:hover': { backgroundColor: 'rgba(244,67,54,0.1)', borderRadius: '10px' },
                }}
              >
                <ListItemIcon sx={{ color: "#f44336", minWidth: 'auto', mr: 1.5 }}>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary="Logout"
                  sx={{ color: "#f44336", '& .MuiListItemText-primary': { fontSize: '14px', fontWeight: 500 } }}
                />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: "#000",
          minHeight: '100vh',
        }}
      >
        {/* Top Bar */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 4,
            py: 2,
            background: '#080808',
            borderBottom: '1px solid #1a1a1a',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            gap: 2,
          }}
        >
          {/* Left: hamburger + search */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
            <Tooltip title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} placement="right">
              <Box
                onClick={() => setSidebarOpen((prev) => !prev)}
                sx={{
                  width: 36, height: 36,
                  background: '#141414',
                  border: '1px solid #222',
                  borderRadius: '8px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  '&:hover': { borderColor: '#f44336', background: 'rgba(244,67,54,0.08)' },
                }}
              >
                <span style={{ color: '#888', fontSize: '16px', lineHeight: 1 }}>☰</span>
              </Box>
            </Tooltip>

            {showSearch && (
              <Box sx={{ position: 'relative', flex: 1, maxWidth: 340 }}>
                <input
                  type="text"
                  placeholder="Search requisitions..."
                  style={{
                    width: '100%',
                    padding: '9px 14px 9px 36px',
                    borderRadius: '10px',
                    border: '1px solid #222',
                    background: '#111',
                    color: '#ccc',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'border-color 0.15s',
                  }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={(e) => { e.target.style.borderColor = '#f44336'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#222'; }}
                />
                <span style={{
                  position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
                  color: '#555', fontSize: '14px', pointerEvents: 'none',
                }}>⌕</span>
              </Box>
            )}
          </Box>

          {/* Right: user chip */}
          <Box sx={{
            display: 'flex', alignItems: 'center', gap: 1.5,
            background: '#111',
            border: '1px solid #1e1e1e',
            borderRadius: '10px',
            px: 2, py: 1,
          }}>
            <Box sx={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg, #f44336, #b71c1c)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px', fontWeight: 700, color: '#fff',
              flexShrink: 0,
            }}>
              {(user?.name || user?.username || '?')[0].toUpperCase()}
            </Box>
            <Box>
              <Box sx={{ color: '#ddd', fontSize: '13px', fontWeight: 600, lineHeight: 1.2 }}>
                {user?.name || user?.username || '—'}
              </Box>
              <Box sx={{ color: '#555', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {user?.role || '—'}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Page Content */}
        <Box sx={{ flex: 1, p: '28px 36px' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
