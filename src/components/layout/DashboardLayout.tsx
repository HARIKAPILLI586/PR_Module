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

  const isEmployee = user?.role === "EMPLOYEE" ;
  const isBuyer =  user?.role === "BUYER";
  const isOtherRole = !isEmployee && !isBuyer;
  

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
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
            background: "#181818",
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            borderRight: "none",
          },
        }}
      >
        {/* Top Section */}
        <Box>
          <Box sx={{ width: "100%", textAlign: "center", mt: 2, mb: 1 }}>
            <img
              src={TracknowLogo}
              alt="TrackNow Logo"
              style={{
                width: "210px",
                height: "auto",
                margin: "0 auto",
                display: "block",
              }}
            />
          </Box>

          {/* Navigation */}
          <List>
            {isEmployee && (
              <>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/employee/dashboard")}
                    sx={{
                      bgcolor:
                        activeTab() === "dashboard"
                          ? "#f44336"
                          : "transparent",
                      borderRadius: "10px",
                      "&:hover": {
                        backgroundColor:
                          activeTab() === "dashboard"
                            ? "#f44336"
                            : "transparent",
                        borderRadius: "10px",
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color:
                          activeTab() === "dashboard" ? "#fff" : "#ccc",
                          minWidth: 'auto',   
                          mr: 1,   
                      }}
                    >
                      <DashboardIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary="Dashboard"
                      sx={{
                        color:
                          activeTab() === "dashboard" ? "#fff" : "#ccc",
                      }}
                    />
                  </ListItemButton>
                </ListItem>

                {/* Render Create PR only if NOT in PR Details */}
                {!location.pathname.includes("pr-details") && (
                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })}
                      sx={{
                        bgcolor:
                          activeTab() === "create-pr"
                            ? "#f44336"
                            : "transparent",
                        borderRadius: "10px",
                        "&:hover": {
                          backgroundColor:
                            activeTab() === "create-pr"
                              ? "#f44336"
                              : "transparent",
                          borderRadius: "10px",
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          color:
                            activeTab() === "create-pr" ? "#fff" : "#ccc",
                            minWidth: 'auto',   
                            mr: 1,
                        }}
                      >
                        <AddIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary="Create PR"
                        sx={{
                          color:
                            activeTab() === "create-pr" ? "#fff" : "#ccc",
                        }}
                      />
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
                    sx={{
                      bgcolor:
                        activeTab() === "dashboard" ? "#f44336" : "transparent",borderRadius: "10px",
                        '&:hover': {
                      backgroundColor: activeTab() === 'dashboard' ? '#f44336' : 'transparent', borderRadius: '10px',
                    },
                    }} >
                    <ListItemIcon sx={{ color: activeTab() === "dashboard" ? "#fff" : "#ccc",minWidth: 'auto', mr: 1, }} >
                      <DashboardIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary="Dashboard"
                      sx={{ color: activeTab() === "dashboard" ? "#fff" : "#ccc" }}
                    />
                  </ListItemButton>
                </ListItem>

                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => navigate("/employee/create-pr", { state: { isEditMode: false, id: null } })}
                      sx={{
                        bgcolor: activeTab() === "create-pr" ? "#f44336" : "transparent",
                        borderRadius: "10px",
                        "&:hover": {
                          backgroundColor:
                            activeTab() === "create-pr" ? "#f44336" : "transparent",
                          borderRadius: "10px",
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{ color: activeTab() === "create-pr" ? "#fff" : "#ccc",minWidth: 'auto', mr: 1, }}
                      >
                        <AddIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary="Create PR"
                        sx={{ color: activeTab() === "create-pr" ? "#fff" : "#ccc" }}
                      />
                    </ListItemButton>
                  </ListItem>

                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => navigate("/approver/dashboard")}
                      sx={{
                        bgcolor: activeTab() === "approver-dashboard" ? "#f44336" : "transparent",
                        borderRadius: "10px",
                        "&:hover": {
                          backgroundColor:
                            activeTab() === "approver-dashboard" ? "#f44336" : "transparent",
                          borderRadius: "10px",
                        },
                      }}
                    >
                      <ListItemIcon sx={{ color: activeTab() === "approver-dashboard" ? "#fff" : "#ccc",minWidth: 'auto', mr: 1, }} >
                      <DashboardIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary="Approver Dashboard"
                        sx={{ color: activeTab() === "approver-dashboard" ? "#fff" : "#ccc" }}
                      />
                    </ListItemButton>
                  </ListItem>
              </>
            )}
              {isOtherRole && (
              <>
                {/* Dashboard Tab for other roles */}
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => navigate("/approver/dashboard")}
                    sx={{
                      bgcolor:
                        activeTab() === "approver-dashboard"
                          ? "#f44336"
                          : "transparent",
                      borderRadius: "10px",
                      "&:hover": {
                        backgroundColor:
                          activeTab() === "approver-dashboard"
                            ? "#f44336"
                            : "transparent",
                        borderRadius: "10px",
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color:
                          activeTab() === "approver-dashboard" ? "#fff" : "#ccc",
                          minWidth: 'auto',   
                          mr: 1,
                      }}
                    >
                      <DashboardIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary="Dashboard"
                      sx={{
                        color:
                          activeTab() === "approver-dashboard" ? "#fff" : "#ccc",
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              </>
            )}
          </List>
        </Box>

        {/* Bottom Section - Logout */}
        <Box sx={{ mb: 2 }}>
          <Divider sx={{ bgcolor: "rgba(255,255,255,0.1)" }} />
          <List>
            <ListItem disablePadding>
              <ListItemButton onClick={handleLogout} sx={{ color: "#f44336" }}>
                <ListItemIcon sx={{ color: "#f44336", minWidth: 'auto', mr: 1 }}>
                  <LogoutIcon />
                </ListItemIcon>
                <ListItemText primary="Logout" sx={{ color: "#f44336" }} />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flex: 1,
          transition: "margin-left 0.3s",
          p: "20px 40px",
          backgroundColor: "#000",
        }}
      >
        {/* Top Bar */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            mb: 5,
            justifyContent: "space-between",
          }}
        >
          {/* Sidebar toggle + search */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
            {/* Toggle */}
            <Box
              sx={{
                width: 36,
                height: 36,
                backgroundColor: "#111",
                borderRadius: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <span style={{ color: "#fff", fontSize: "20px" }}>☰</span>
            </Box>

            {/* ✅ Search only on Dashboard */}
            {showSearch && (
              <input
                type="text"
                placeholder="Search"
                style={{
                  flex: 1,
                  maxWidth: "320px",
                  padding: "10px 14px",
                  borderRadius: "20px",
                  border: "1px solid #333",
                  backgroundColor: "#111",
                  color: "#fff",
                  fontSize: "15px",
                }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            )}
          </Box>

          {/* User info */}
          <Box
            sx={{
              color: "#f5efefff",
              background: "#222",
              borderRadius: "20px",
              p: "8px 18px",
              fontSize: "16px",
              fontWeight: 500,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              minWidth: "120px",
              gap: 1,
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <PersonIcon sx={{ fontSize: 20, marginRight: "6px", color: "#2196f3" }} />
              {user?.name || user?.username || "-"}
            </span>
            <span
              style={{
                color: "#f5efefff",
                fontSize: "13px",
                fontWeight: 400,
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginTop: "4px",
              }}
            >
              <BadgeIcon sx={{ fontSize: 18, marginRight: "6px", color: "#ff9800" }} />
              {user?.role || "-"}
            </span>
          </Box>
        </Box>

        {/* Page Content */}
        {children}
      </Box>
    </Box>
  );
};

export default DashboardLayout;
