import React, { useState, useEffect, useCallback } from 'react';
import {
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Box,
  Chip,
  Snackbar,
  Alert
} from '@mui/material';
import {
  Add,
  Inbox,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PurchaseRequisition, DashboardStats } from '../../types';
import { apiService } from '../../services/apiService';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {ReactComponent as DoneIcon} from "../../Done.svg";
import {ReactComponent as RejectIcon} from "../../Reject.svg";
import { ReactComponent as PRICON } from "../../Pending_Approvals.svg";

const EmployeeDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats>({
    totalPRs: 0,
    pendingPRs: 0,
    approvedPRs: 0,
    rejectedPRs: 0,
    totalAmount: 0,
  });
  const [allPRs, setAllPRs] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>('OPEN');
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error'
  });
  const [activeCard, setActiveCard] = useState<string | null>(null);

  const pendingPRs = allPRs.filter(pr => pr.status === 'PENDING_APPROVAL');
  const approvedPRs = allPRs.filter(pr => pr.status === 'APPROVED');
  const rejectedPRs = allPRs.filter(pr => pr.status === 'REJECTED');

  const filteredPRs = allPRs
    .filter((pr) => {
      if (!filterStatus || filterStatus === 'OPEN') {
        return pr.status === 'DRAFT' || pr.status === 'PENDING_APPROVAL';
      }
      if (filterStatus === 'PENDING_APPROVAL') return pr.status === 'PENDING_APPROVAL';
      if (filterStatus === 'APPROVED') return pr.status === 'APPROVED';
      if (filterStatus === 'REJECTED') return pr.status === 'REJECTED';
      return true;
    })
    .filter(
      (pr) =>
        pr.prNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pr.documentNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pr.locationName?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    try {
      const [statsData, prsData] = await Promise.all([
        apiService.getEmployeeStats(user.id),
        apiService.getEmployeePRs(user.id),
      ]);
      setStats(statsData);
      setAllPRs(prsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const formatStatus = (status: string) => {
    if (status === 'PENDING' || status === 'PENDING_APPROVAL') return 'Pending Approval';
    if (status === 'APPROVED') return 'Approved';
    if (status === 'REJECTED') return 'Rejected';
    return status;
  };

  const getStatusChip = (status: string) => {
    const label = formatStatus(status);
    if (status === 'APPROVED') return <Chip label={label} size="small" sx={{ background: 'rgba(76,175,80,0.12)', color: '#4caf50', border: '1px solid rgba(76,175,80,0.25)', fontWeight: 600, fontSize: '11px' }} />;
    if (status === 'REJECTED') return <Chip label={label} size="small" sx={{ background: 'rgba(244,67,54,0.12)', color: '#f44336', border: '1px solid rgba(244,67,54,0.25)', fontWeight: 600, fontSize: '11px' }} />;
    return <Chip label={label} size="small" sx={{ background: 'rgba(255,193,7,0.12)', color: '#ffc107', border: '1px solid rgba(255,193,7,0.25)', fontWeight: 600, fontSize: '11px' }} />;
  };

  const handleViewPR = async (prId?: string) => {
    if (!prId) return;
    setDetailLoading(true);
    try {
      const pr = allPRs.find((pr) => pr.id === prId);
      if (pr) {
        setSelectedPR({ ...pr, items: pr.lines ?? [] });
      }
    } catch (error) {
      console.error('Error fetching PR details:', error);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmitPR = async () => {
    if (!selectedPR) return;
    try {
      setDetailLoading(true);
      if (!selectedPR?.id) { console.error("PR ID is missing"); return; }
      const prData = {
        employeeId: selectedPR.employeeId,
        employeeName: selectedPR.employeeName,
        department: selectedPR.department,
        location: selectedPR.locationName,
        subsidiary: selectedPR.subsidiaryName,
        requestedDate: selectedPR.requestedDate,
        requiredDate: selectedPR.requiredDate,
        purpose: selectedPR.businessJustification,
        totalAmount: Number(selectedPR.totalAmount) || 0,
        items: selectedPR.items ?? [],
        status: "PENDING_APPROVAL",
      };
      await apiService.updatePR(selectedPR.id, prData);
      setSelectedPR((prev) => prev ? { ...prev, status: "PENDING_APPROVAL" } : prev);
      setSnackbar({ open: true, message: "Purchase Requisition submitted for approval!", severity: "success" });
      setSelectedPR(null);
      await loadDashboardData();
    } catch (error) {
      console.error("Error submitting PR:", error);
      setSnackbar({ open: true, message: "Error submitting PR. Please try again.", severity: "error" });
    } finally {
      setDetailLoading(false);
    }
  };

  const statCardSx = (color: string, active: boolean) => ({
    backgroundColor: '#111',
    padding: '20px 16px',
    borderRadius: '16px',
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    alignItems: 'center',
    color: '#fff',
    border: active ? `1px solid ${color}` : '1px solid #1e1e1e',
    height: '140px',
    boxShadow: active ? `0 4px 20px ${color}33` : '0 2px 12px rgba(0,0,0,0.4)',
    textAlign: 'center' as const,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#000', padding: '20px' }}>
      <DashboardLayout showSearch={!selectedPR}>
        <div style={{ marginBottom: '40px' }}>
          {!selectedPR ? (
            <>
              {/* Stats Cards */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '24px',
                maxWidth: '900px',
                margin: '0 auto 40px',
              }}>
                {/* Pending Card */}
                <div
                  className="status-card"
                  onClick={() => { setFilterStatus('OPEN'); setActiveCard('PENDING_APPROVAL'); }}
                  style={statCardSx('#ffc107', activeCard === 'PENDING_APPROVAL')}
                >
                  <PRICON style={{ width: '36px', height: 'auto', fill: activeCard === 'PENDING_APPROVAL' ? '#ffc107' : '#555', marginBottom: '10px' }} />
                  <div style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1 }}>{pendingPRs.length}</div>
                  <div style={{ color: '#888', fontSize: '13px', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Purchase Requests</div>
                </div>

                {/* Approved Card */}
                <div
                  className="status-card"
                  onClick={() => { setFilterStatus('APPROVED'); setActiveCard('APPROVED'); }}
                  style={statCardSx('#4caf50', activeCard === 'APPROVED')}
                >
                  <DoneIcon style={{ width: '36px', height: 'auto', fill: activeCard === 'APPROVED' ? '#4caf50' : '#555', marginBottom: '10px' }} />
                  <div style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1 }}>{approvedPRs.length}</div>
                  <div style={{ color: '#888', fontSize: '13px', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Approved</div>
                </div>

                {/* Rejected Card */}
                <div
                  className="status-card"
                  onClick={() => { setFilterStatus('REJECTED'); setActiveCard('REJECTED'); }}
                  style={statCardSx('#f44336', activeCard === 'REJECTED')}
                >
                  <RejectIcon style={{ width: '32px', height: 'auto', fill: activeCard === 'REJECTED' ? '#f44336' : '#555', marginBottom: '10px' }} />
                  <div style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1 }}>{rejectedPRs.length}</div>
                  <div style={{ color: '#888', fontSize: '13px', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rejected</div>
                </div>
              </div>

              {/* Table */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography sx={{ color: '#fff', fontSize: '18px', fontWeight: 600 }}>
                  Purchase Requisitions
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<Add />}
                  onClick={() => navigate('/employee/create-pr')}
                  sx={{
                    background: '#f44336',
                    borderRadius: '8px',
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '13px',
                    '&:hover': { background: '#d32f2f' },
                  }}
                >
                  New PR
                </Button>
              </Box>

              {loading ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <CircularProgress sx={{ color: '#f44336' }} />
                  <Typography sx={{ color: '#666', mt: 2 }}>Loading...</Typography>
                </Box>
              ) : allPRs.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 8, border: '1px solid #1e1e1e', borderRadius: '16px', background: '#0a0a0a' }}>
                  <Inbox sx={{ fontSize: 56, color: '#333', mb: 2 }} />
                  <Typography variant="h6" sx={{ color: '#666', mb: 1 }}>No Purchase Requisitions Found</Typography>
                  <Typography sx={{ color: '#444', mb: 3, fontSize: '14px' }}>You haven't created any purchase requisitions yet.</Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/employee/create-pr')}
                    sx={{ background: '#f44336', textTransform: 'none', borderRadius: '8px', '&:hover': { background: '#d32f2f' } }}
                  >
                    Create Your First PR
                  </Button>
                </Box>
              ) : (
                <TableContainer component={Paper} sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px', boxShadow: 'none' }}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ background: '#111' }}>
                        {['Date', 'Document Number', 'Location', 'Total Amount', 'Next Approver', 'Status',
                          ...(filterStatus !== 'APPROVED' && filterStatus !== 'REJECTED' ? ['Action'] : [])
                        ].map(h => (
                          <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '1px solid #1a1a1a', py: 1.5 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredPRs.length > 0 ? filteredPRs.map((pr) => (
                        <TableRow key={pr.id} sx={{ '&:hover': { background: '#111' }, borderBottom: '1px solid #111' }}>
                          <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>
                            {pr.requestedDate ? new Date(pr.requestedDate).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 500, borderBottom: '1px solid #0d0d0d' }}>
                            {pr.documentNumber || pr.prNumber || '-'}
                          </TableCell>
                          <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{pr.locationName || '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 600, borderBottom: '1px solid #0d0d0d' }}>{pr.totalAmount || '-'}</TableCell>
                          <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{pr.nextApprover || '-'}</TableCell>
                          <TableCell sx={{ borderBottom: '1px solid #0d0d0d' }}>{getStatusChip(pr.status)}</TableCell>
                          {pr.status !== 'APPROVED' && pr.status !== 'REJECTED' && (
                            <TableCell sx={{ borderBottom: '1px solid #0d0d0d' }}>
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => handleViewPR(pr.id!)}
                                sx={{
                                  color: '#ccc',
                                  borderColor: '#333',
                                  borderRadius: '6px',
                                  textTransform: 'none',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  '&:hover': { borderColor: '#f44336', color: '#f44336', background: 'rgba(244,67,54,0.06)' },
                                }}
                              >
                                View
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      )) : (
                        <TableRow>
                          <TableCell colSpan={filterStatus !== 'APPROVED' && filterStatus !== 'REJECTED' ? 7 : 6}
                            sx={{ textAlign: 'center', py: 5, color: '#444', fontSize: '14px', borderBottom: 'none' }}>
                            {filterStatus === 'APPROVED' ? 'No approved records' : filterStatus === 'REJECTED' ? 'No rejected records' : 'No records found'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </>
          ) : (
            <div>
              {/* PR Detail View */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setSelectedPR(null)}
                  sx={{ color: '#ccc', borderColor: '#333', borderRadius: '8px', textTransform: 'none', '&:hover': { borderColor: '#f44336', color: '#f44336' } }}
                >
                  ← Back
                </Button>
                {selectedPR?.status === 'DRAFT' && (
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => navigate("/employee/create-pr", { state: { isEditMode: true, id: selectedPR?.id } })}
                    sx={{ background: '#1565c0', borderRadius: '8px', textTransform: 'none', fontWeight: 600, '&:hover': { background: '#1976d2' } }}
                  >
                    Edit
                  </Button>
                )}
              </Box>

              {detailLoading ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <CircularProgress sx={{ color: '#f44336' }} />
                  <Typography sx={{ color: '#666', mt: 2 }}>Loading PR details...</Typography>
                </Box>
              ) : (
                <>
                  <TableContainer component={Paper} sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '16px', mb: 3, boxShadow: 'none' }}>
                    <Table>
                      <TableBody>
                        <TableRow>
                          {['Document Number', 'Date', 'Subsidiary', 'Department'].map(h => (
                            <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                        <TableRow>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.documentNumber || selectedPR.prNumber || '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.requestedDate ? new Date(selectedPR.requestedDate).toLocaleDateString() : '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.subsidiaryName || '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.department || '-'}</TableCell>
                        </TableRow>
                        <TableRow>
                          {['Location', 'Total', 'Next Approver', 'Requested Date'].map(h => (
                            <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                        <TableRow>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.locationName || '-'}</TableCell>
                          <TableCell sx={{ color: '#4caf50', fontSize: '14px', fontWeight: 700, borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.totalAmount ?? '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.nextApprover || '-'}</TableCell>
                          <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.requestedDate ? new Date(selectedPR.requestedDate).toLocaleDateString() : '-'}</TableCell>
                        </TableRow>
                        <TableRow>
                          {['Status', 'Notes', selectedPR.status === 'REJECTED' ? 'Rejected Comments' : 'Netsuite PR Number', ''].map((h, i) => (
                            <TableCell key={i} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                        <TableRow>
                          <TableCell sx={{ borderBottom: 'none', pb: 2 }}>{getStatusChip(selectedPR.status)}</TableCell>
                          <TableCell sx={{ color: '#ccc', fontSize: '14px', borderBottom: 'none', pb: 2 }}>{selectedPR.purpose || selectedPR.comments || '-'}</TableCell>
                          <TableCell sx={{ color: selectedPR.status === 'REJECTED' ? '#f44336' : '#ccc', fontSize: '14px', borderBottom: 'none', pb: 2 }}>
                            {selectedPR.status === 'REJECTED' ? (selectedPR.rejectNotes || '-') : (selectedPR.netsuiteDocNumber || '-')}
                          </TableCell>
                          <TableCell sx={{ borderBottom: 'none' }} />
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: '15px', mb: 1.5, letterSpacing: '0.02em' }}>
                    Line Items
                  </Typography>
                  {(selectedPR.items ?? []).length > 0 ? (
                    <TableContainer component={Paper} sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px', boxShadow: 'none' }}>
                      <Table>
                        <TableHead>
                          <TableRow sx={{ background: '#111' }}>
                            {['Item Name', 'Description', 'Quantity', 'Unit Price', 'Total Amount'].map(h => (
                              <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #1a1a1a' }}>{h}</TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(selectedPR.items ?? []).map((item, idx) => (
                            <TableRow key={item.id ?? idx} sx={{ '&:hover': { background: '#111' } }}>
                              <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 500, borderBottom: '1px solid #0d0d0d' }}>{item.item_name || '-'}</TableCell>
                              <TableCell sx={{ color: '#888', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.item_description || '-'}</TableCell>
                              <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.quantity ?? '-'}</TableCell>
                              <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.unit_price ?? '-'}</TableCell>
                              <TableCell sx={{ color: '#4caf50', fontSize: '13px', fontWeight: 700, borderBottom: '1px solid #0d0d0d' }}>{item.total_amount ?? '-'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography sx={{ color: '#444', fontSize: '14px', py: 3, textAlign: 'center' }}>No line items found.</Typography>
                  )}
                </>
              )}

              {selectedPR?.status === 'DRAFT' && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleSubmitPR}
                    sx={{
                      background: 'linear-gradient(135deg, #4caf50, #388e3c)',
                      borderRadius: '10px',
                      px: 4,
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '15px',
                      boxShadow: '0 4px 16px rgba(76,175,80,0.3)',
                      '&:hover': { background: 'linear-gradient(135deg, #66bb6a, #43a047)', boxShadow: '0 6px 20px rgba(76,175,80,0.4)' },
                    }}
                  >
                    Submit for Approval
                  </Button>
                </Box>
              )}
            </div>
          )}
        </div>

        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity} sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </DashboardLayout>
    </div>
  );
};

export default EmployeeDashboard;
