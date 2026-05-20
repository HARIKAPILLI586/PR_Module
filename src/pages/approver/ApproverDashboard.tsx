import React, { useState, useEffect } from 'react';
import {
  Box,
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
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { PurchaseRequisition, DashboardStats } from '../../types';
import { apiService } from '../../services/apiService';
import { ReactComponent as PRICON } from "../../Pending_Approvals.svg";
import { ReactComponent as DoneIcon } from "../../Done.svg";

interface ApproverDashboardProps {
  embedded?: boolean;
  searchTerm?: string;
}

const ApproverDashboard: React.FC<ApproverDashboardProps> = ({ searchTerm = "", embedded }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats>({
    totalPRs: 0, pendingPRs: 0, approvedPRs: 0, rejectedPRs: 0, totalAmount: 0
  });
  const [pendingPRs, setPendingPRs] = useState<PurchaseRequisition[]>([]);
  const [approvedPRs, setApprovedPRs] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeCard, setActiveCard] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>('PENDING_APPROVAL');
  const [actionDialog, setActionDialog] = useState<{
    open: boolean; type: 'approve' | 'reject' | null; pr: PurchaseRequisition | null;
  }>({ open: false, type: null, pr: null });
  const [comments, setComments] = useState('');

  useEffect(() => { loadDashboardData(); }, []);

  const loadDashboardData = async () => {
    try {
      const [statsData, pendingData] = await Promise.all([
        apiService.getApproverStats(),
        apiService.getPendingPRs()
      ]);
      setStats(statsData);
      const username = user?.name;
      const pendingForApprover = pendingData.filter(pr =>
        pr.status === 'PENDING_APPROVAL' &&
        pr.nextApprover &&
        username &&
        pr.nextApprover.trim().toLowerCase() === username.trim().toLowerCase()
      );
      setPendingPRs(pendingForApprover.slice(0, 10));
      const userApprovedPrs = pendingData.filter(pr =>
        Array.isArray(pr.approvers) && username && pr.approvers.includes(username)
      );
      setApprovedPRs(userApprovedPrs);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = (type: 'approve' | 'reject', pr: PurchaseRequisition) => {
    setActionDialog({ open: true, type, pr });
    setComments('');
  };

  const confirmAction = async () => {
    if (!actionDialog.pr || !user) return;
    setDetailLoading(true);
    try {
      if (actionDialog.type === 'approve') {
        await apiService.approvePR(actionDialog.pr.id!, user.name, comments);
      } else {
        await apiService.rejectPR(actionDialog.pr.id!, user.name, comments);
      }
      setActionDialog({ open: false, type: null, pr: null });
      setSelectedPR(null);
      await loadDashboardData();
    } catch (error) {
      console.error('Error processing action:', error);
    } finally {
      setDetailLoading(false);
    }
  };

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
      const pr = [...pendingPRs, ...approvedPRs].find(pr => pr.id === prId);
      if (pr) setSelectedPR({ ...pr, items: pr.lines ?? [] });
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredPRs = (filterStatus === 'APPROVED' ? approvedPRs : pendingPRs)
    .filter(pr => {
      if (filterStatus !== 'APPROVED' && pr.status === 'APPROVED') return false;
      return pr.prNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             pr.documentNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    });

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

  const content = (
    <DashboardLayout showSearch={!selectedPR}>
      <Box sx={{ minHeight: '100vh' }}>
        {!selectedPR && (
          <>
            {/* Stats Cards */}
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '24px',
              maxWidth: '700px',
              margin: '0 auto 40px',
            }}>
              <div
                className="status-card"
                onClick={() => { setFilterStatus('PENDING_APPROVAL'); setActiveCard('PENDING_APPROVAL'); }}
                style={statCardSx('#ffc107', activeCard === 'PENDING_APPROVAL')}
              >
                <PRICON style={{ width: '36px', height: 'auto', fill: activeCard === 'PENDING_APPROVAL' ? '#ffc107' : '#555', marginBottom: '10px' }} />
                <div style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1 }}>{pendingPRs.length}</div>
                <div style={{ color: '#888', fontSize: '13px', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pending Approvals</div>
              </div>

              <div
                className="status-card"
                onClick={() => { setFilterStatus('APPROVED'); setActiveCard('APPROVED'); }}
                style={statCardSx('#4caf50', activeCard === 'APPROVED')}
              >
                <DoneIcon style={{ width: '36px', height: 'auto', fill: activeCard === 'APPROVED' ? '#4caf50' : '#555', marginBottom: '10px' }} />
                <div style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1 }}>{approvedPRs.length}</div>
                <div style={{ color: '#888', fontSize: '13px', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Approved</div>
              </div>
            </Box>

            {/* Table */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography sx={{ color: '#fff', fontSize: '18px', fontWeight: 600 }}>
                {filterStatus === 'APPROVED' ? 'Approved Purchase Requisitions' : 'Pending Purchase Requisitions'}
              </Typography>
            </Box>

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <CircularProgress sx={{ color: '#f44336' }} />
                <Typography sx={{ color: '#666', mt: 2 }}>Loading...</Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px', boxShadow: 'none' }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ background: '#111' }}>
                      {['Date', 'Document Number', 'Location', 'Total Amount', 'Status', 'Action'].map(h => (
                        <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '1px solid #1a1a1a', py: 1.5 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredPRs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} sx={{ textAlign: 'center', py: 5, color: '#444', fontSize: '14px', borderBottom: 'none' }}>
                          {filterStatus === 'APPROVED' ? 'No approved records' : 'No pending approval records'}
                        </TableCell>
                      </TableRow>
                    ) : filteredPRs.map((pr) => (
                      <TableRow key={pr.id} sx={{ '&:hover': { background: '#111' } }}>
                        <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>
                          {new Date(pr.requestedDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 500, borderBottom: '1px solid #0d0d0d' }}>{pr.prNumber}</TableCell>
                        <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{pr.locationName}</TableCell>
                        <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 600, borderBottom: '1px solid #0d0d0d' }}>{pr.totalAmount}</TableCell>
                        <TableCell sx={{ borderBottom: '1px solid #0d0d0d' }}>{getStatusChip(pr.status)}</TableCell>
                        <TableCell sx={{ borderBottom: '1px solid #0d0d0d' }}>
                          {pr.status !== 'APPROVED' && (
                            <Button
                              variant="outlined"
                              size="small"
                              onClick={() => handleViewPR(pr.id)}
                              sx={{
                                color: '#ccc', borderColor: '#333', borderRadius: '6px',
                                textTransform: 'none', fontSize: '12px', fontWeight: 600,
                                '&:hover': { borderColor: '#f44336', color: '#f44336', background: 'rgba(244,67,54,0.06)' },
                              }}
                            >
                              View
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}

        {selectedPR && (
          <Box>
            {/* Header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Button
                variant="outlined"
                size="small"
                onClick={() => setSelectedPR(null)}
                sx={{ color: '#ccc', borderColor: '#333', borderRadius: '8px', textTransform: 'none', '&:hover': { borderColor: '#f44336', color: '#f44336' } }}
              >
                ← Back
              </Button>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Button
                  variant="contained"
                  size="small"
                  sx={{
                    background: 'linear-gradient(135deg, #4caf50, #388e3c)', borderRadius: '8px',
                    textTransform: 'none', fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(76,175,80,0.3)',
                    '&:hover': { background: 'linear-gradient(135deg, #66bb6a, #43a047)' },
                  }}
                  onClick={() => handleAction('approve', selectedPR)}
                >
                  ✓ Approve
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  sx={{
                    background: 'linear-gradient(135deg, #f44336, #c62828)', borderRadius: '8px',
                    textTransform: 'none', fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(244,67,54,0.3)',
                    '&:hover': { background: 'linear-gradient(135deg, #ff5252, #d32f2f)' },
                  }}
                  onClick={() => handleAction('reject', selectedPR)}
                >
                  ✕ Reject
                </Button>
              </Box>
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
                        {['Date', 'Subsidiary', 'Department'].map(h => (
                          <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.requestedDate ? new Date(selectedPR.requestedDate).toLocaleDateString() : '-'}</TableCell>
                        <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.subsidiaryName || '-'}</TableCell>
                        <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.department || '-'}</TableCell>
                      </TableRow>
                      <TableRow>
                        {['Location', 'Total', 'Date Required'].map(h => (
                          <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.locationName || '-'}</TableCell>
                        <TableCell sx={{ color: '#4caf50', fontSize: '14px', fontWeight: 700, borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.totalAmount ?? '-'}</TableCell>
                        <TableCell sx={{ color: '#fff', fontSize: '14px', borderBottom: '1px solid #1a1a1a', pb: 2 }}>{selectedPR.requestedDate ? new Date(selectedPR.requiredDate).toLocaleDateString() : '-'}</TableCell>
                      </TableRow>
                      <TableRow>
                        {['Status', 'Purpose', ''].map((h, i) => (
                          <TableCell key={i} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #111', pb: 0.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ borderBottom: 'none', pb: 2 }}>{getStatusChip(selectedPR.status)}</TableCell>
                        <TableCell sx={{ color: '#ccc', fontSize: '14px', borderBottom: 'none', pb: 2 }}>{selectedPR.businessJustification || '-'}</TableCell>
                        <TableCell sx={{ borderBottom: 'none' }} />
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>

                <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: '15px', mb: 1.5 }}>Line Items</Typography>
                {(selectedPR.items ?? []).length > 0 ? (
                  <TableContainer component={Paper} sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '12px', boxShadow: 'none' }}>
                    <Table>
                      <TableHead>
                        <TableRow sx={{ background: '#111' }}>
                          {['Item Name', 'Description', 'Rate', 'Quantity', 'Amount'].map(h => (
                            <TableCell key={h} sx={{ color: '#666', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #1a1a1a' }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(selectedPR.items ?? []).map((item, idx) => (
                          <TableRow key={item.id ?? idx} sx={{ '&:hover': { background: '#111' } }}>
                            <TableCell sx={{ color: '#fff', fontSize: '13px', fontWeight: 500, borderBottom: '1px solid #0d0d0d' }}>{item.item_name || '-'}</TableCell>
                            <TableCell sx={{ color: '#888', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.item_description || '-'}</TableCell>
                            <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.unit_price ?? '-'}</TableCell>
                            <TableCell sx={{ color: '#ccc', fontSize: '13px', borderBottom: '1px solid #0d0d0d' }}>{item.quantity ?? '-'}</TableCell>
                            <TableCell sx={{ color: '#4caf50', fontSize: '13px', fontWeight: 700, borderBottom: '1px solid #0d0d0d' }}>{item.total_amount ?? '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Typography sx={{ color: '#444', fontSize: '14px', py: 3, textAlign: 'center' }}>No items available</Typography>
                )}
              </>
            )}
          </Box>
        )}
      </Box>

      {/* Action Dialog */}
      <Dialog
        open={actionDialog.open}
        onClose={() => setActionDialog({ open: false, type: null, pr: null })}
        PaperProps={{
          sx: {
            background: '#111',
            border: '1px solid #222',
            borderRadius: '16px',
            minWidth: 420,
            boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
          }
        }}
        BackdropProps={{ sx: { backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' } }}
      >
        <DialogTitle sx={{
          color: '#fff', fontWeight: 700, fontSize: '16px',
          borderBottom: '1px solid #1a1a1a',
          pb: 2,
        }}>
          {actionDialog.type === 'approve' ? '✓ Approve' : '✕ Reject'} Purchase Requisition
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Typography variant="body2" sx={{ mb: 2.5, color: '#888', fontSize: '14px' }}>
            Are you sure you want to {actionDialog.type} PR <strong style={{ color: '#ccc' }}>{actionDialog.pr?.prNumber}</strong>?
          </Typography>
          <TextField
            fullWidth
            label={actionDialog.type === 'approve' ? 'Comments (Optional)' : 'Rejection Reason'}
            multiline
            rows={3}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            required={actionDialog.type === 'reject'}
            placeholder={actionDialog.type === 'approve' ? 'Add any approval comments...' : 'Please provide reason for rejection...'}
            InputProps={{
              sx: {
                background: 'rgba(255,255,255,0.03)',
                color: '#fff',
                borderRadius: '10px',
                '& fieldset': { borderColor: '#222' },
                '&:hover fieldset': { borderColor: '#444' },
                '&.Mui-focused fieldset': { borderColor: actionDialog.type === 'approve' ? '#4caf50' : '#f44336' },
              }
            }}
            InputLabelProps={{ sx: { color: '#666', '&.Mui-focused': { color: actionDialog.type === 'approve' ? '#4caf50' : '#f44336' } } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <Button
            onClick={() => setActionDialog({ open: false, type: null, pr: null })}
            disabled={detailLoading}
            sx={{ color: '#888', borderRadius: '8px', textTransform: 'none', '&:hover': { background: '#1a1a1a', color: '#ccc' } }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmAction}
            variant="contained"
            disabled={detailLoading || (actionDialog.type === 'reject' && !comments.trim())}
            sx={{
              background: actionDialog.type === 'approve' ? 'linear-gradient(135deg, #4caf50, #388e3c)' : 'linear-gradient(135deg, #f44336, #c62828)',
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              '&:hover': { opacity: 0.9 },
              '&:disabled': { background: '#1a1a1a', color: '#444' },
            }}
          >
            {detailLoading ? 'Processing...' : actionDialog.type === 'approve' ? 'Approve' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );

  return content;
};

export default ApproverDashboard;
