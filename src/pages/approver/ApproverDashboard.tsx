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
    totalPRs: 0,
    pendingPRs: 0,
    approvedPRs: 0,
    rejectedPRs: 0,
    totalAmount: 0
  });

  const [pendingPRs, setPendingPRs] = useState<PurchaseRequisition[]>([]);
  const [approvedPRs, setApprovedPRs] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeCard, setActiveCard] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>('PENDING_APPROVAL');

  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    type: 'approve' | 'reject' | null;
    pr: PurchaseRequisition | null;
  }>({ open: false, type: null, pr: null });

  const [comments, setComments] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsData, pendingData] = await Promise.all([
        apiService.getApproverStats(),
        apiService.getPendingPRs()
      ]);
      setStats(statsData);

      // Filter only PRs that are pending approval
      const username = user?.name;
     

      const pendingForApprover = pendingData.filter(pr =>
          pr.status === 'PENDING_APPROVAL' &&
          pr.nextApprover &&
          username &&
          pr.nextApprover.trim().toLowerCase() === username.trim().toLowerCase()
        );
      setPendingPRs(pendingForApprover.slice(0, 10));
        
      // Filter PRs that the user has approved
      const userApprovedPrs = pendingData.filter(pr => {
        return Array.isArray(pr.approvers) &&
              username &&
              pr.approvers.includes(username);
      });
      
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
    if (actionDialog.type === 'approve' && actionDialog.pr) {
      await apiService.approvePR(actionDialog.pr.id!, user.name, comments);
    } else {
      await apiService.rejectPR(actionDialog.pr.id!, user.name, comments);
    }
    setActionDialog({ open: false, type: null, pr: null });
    setSelectedPR(null);
    await loadDashboardData(); // <-- reload data from backend
  } catch (error) {
    console.error('Error processing action:', error);
  } finally {
    setDetailLoading(false);
  }
};

  const formatStatus = (status: string) => {
    if (status === 'PENDING' || status === 'PENDING_APPROVAL')
      return 'Pending Approval';
    if (status === 'APPROVED') return 'Approved';
    if (status === 'REJECTED') return 'Rejected';
    return status;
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

  //const displayedPRs = filterStatus === 'APPROVED' ? approvedPRs : pendingPRs;

  const filteredPRs = (filterStatus === 'APPROVED' ? approvedPRs : pendingPRs)
  .filter(pr => {
    if (filterStatus !== 'APPROVED' && pr.status === 'APPROVED') return false;

    return pr.prNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           pr.documentNumber?.toLowerCase().includes(searchTerm.toLowerCase());
  });
  

  const content = (
    <DashboardLayout showSearch={!selectedPR}>
      <div style={{ backgroundColor: '#000', minHeight: '100vh', padding: '20px' }}>
        {!selectedPR && (
          <>
            {/* Status Cards */}
            <div style={{ marginBottom: '30px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '50px',
                  maxWidth: '800px',
                  margin: '0 auto',
                  padding: '20px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  className="status-card"
                  onClick={() => {
                    setFilterStatus('PENDING_APPROVAL');
                    setActiveCard('PENDING_APPROVAL');
                  }}
                  style={{
                    backgroundColor: '#111',
                    padding: '16px',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#fff',
                    border: '1px solid #333',
                    height: '130px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                    textAlign: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <PRICON style={{ width: '40px', height: 'auto', fill: activeCard === 'PENDING_APPROVAL' ? '#f44336' : '#fff', display: 'block', margin: '0 auto' }} />
                  <h3 style={{ color: '#fff', margin: '8px 0', fontSize: '16px' }}>
                    Pending Approvals
                  </h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {pendingPRs.length}
              </div>
                </div>

                <div
                  className="status-card"
                  onClick={() => {
                    setFilterStatus('APPROVED');
                    setActiveCard('APPROVED');
                  }}
                  style={{
                    backgroundColor: '#111',
                    padding: '16px',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#fff',
                    border: '1px solid #333',
                    height: '130px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                    textAlign: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <DoneIcon style={{ width: '40px', height: 'auto', fill: activeCard === 'APPROVED' ? '#f44336' : '#fff', display: 'block', margin: '0 auto' }} />
                  <h3 style={{ color: '#fff', margin: '8px 0', fontSize: '16px' }}>
                    Approved
                  </h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                  {approvedPRs.length}
                </div>
                </div>
              </div>
            </div>

            {/* Table */}
            <div>
              <h2 style={{ color: '#fff', margin: '0 0 10px 0', fontSize: '22px' }}>
                {filterStatus === 'APPROVED' ? 'Approved Purchase Requisitions' : 'Pending Purchase Requisitions'}
              </h2>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <CircularProgress />
                  <Typography sx={{ color: '#fff', marginTop: '10px' }}>Loading...</Typography>
                </div>
              ) : (
                <TableContainer
                  component={Paper}
                  sx={{
                    backgroundColor: '#333',
                    color: '#fff',
                    border: '1px solid #444',
                    borderRadius: '8px',
                  }}
                >
                  <Table>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#222' }}>
                        <TableCell sx={{ color: '#fff' }}><strong>Date</strong></TableCell>
                        <TableCell sx={{ color: '#fff' }}><strong>Document Number</strong></TableCell>
                        <TableCell sx={{ color: '#fff' }}><strong>Location</strong></TableCell>
                        <TableCell sx={{ color: '#fff' }}><strong>Total Amount</strong></TableCell>
                        <TableCell sx={{ color: '#fff' }}><strong>Status</strong></TableCell>
                        <TableCell sx={{ color: '#fff' }}><strong>Info</strong></TableCell>
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {filteredPRs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} sx={{ textAlign: 'center', color: '#aaa', padding: '20px' }}>
                            {filterStatus === 'APPROVED'
                              ? 'No Approved Records'
                              : 'No Pending Approval Records'}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredPRs.map((pr) => (
                          <TableRow
                            key={pr.id}
                            sx={{
                              backgroundColor: '#111',
                              '&:hover': { backgroundColor: '#222' },
                            }}
                          >
                            <TableCell sx={{ color: '#fff' }}>
                              {new Date(pr.requestedDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.prNumber}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.locationName}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.totalAmount}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{formatStatus(pr.status)}</TableCell>
                            <TableCell>
                              {pr.status !== 'APPROVED' && (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() => handleViewPR(pr.id)}
                                  sx={{
                                    color: '#fff',
                                    backgroundColor: '#444',
                                    '&:hover': { backgroundColor: '#666' },
                                  }}
                                >
                                  View
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </div>
          </>
        )}

        {selectedPR && (
          <div>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Button
                variant="outlined"
                size="small"
                onClick={() => setSelectedPR(null)}
                sx={{ color: '#fff', borderColor: '#777' }}
              >
                Back
              </Button>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  size="small"
                  sx={{ backgroundColor: '#4caf50', '&:hover': { backgroundColor: '#43a047' } }}
                  onClick={() => handleAction('approve', selectedPR)}
                >
                  Approve
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  sx={{ backgroundColor: '#f44336', '&:hover': { backgroundColor: '#e53935' } }}
                  onClick={() => handleAction('reject', selectedPR)}
                >
                  Reject
                </Button>
              </Box>
            </Box>

            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <CircularProgress />
                <Typography sx={{ color: '#fff', marginTop: '10px' }}>Loading PR details...</Typography>
              </div>
            ) : (
              <>
              {/* PR Info */}
                
                   <TableContainer
                      component={Paper}
                      sx={{
                        backgroundColor: '#111',
                        color: '#fff',
                        border: '1px solid #333',
                        borderRadius: '16px',
                        marginBottom: '20px',
                        boxShadow: '0 2px 8px #0004',
                      }}
                    >
                      <Table>
                        <TableBody>
                          {/* Section 1 */}
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Date
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Subsidiary
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Department
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.requestedDate
                                ? new Date(selectedPR.requestedDate).toLocaleDateString()
                                : '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.subsidiaryName || '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.department || '-'}
                            </TableCell>
                          </TableRow>

                          <TableRow>
                            <TableCell colSpan={3} sx={{ borderBottom: '1px solid #333', py: 1 }} />
                          </TableRow>

                          {/* Section 2 */}
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Location
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Total
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Date Required
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.locationName || '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.totalAmount ?? '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.requestedDate
                                ? new Date(selectedPR.requiredDate).toLocaleDateString()
                                : '-'}
                            </TableCell>
                          </TableRow>

                          <TableRow>
                            <TableCell colSpan={3} sx={{ borderBottom: '1px solid #333', py: 1 }} />
                          </TableRow>

                          {/* Section 3 */}
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Status
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                              Purpose
                            </TableCell>
                            <TableCell sx={{ borderBottom: 'none' }}></TableCell>
                          </TableRow>

                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {formatStatus(selectedPR.status)}
                            </TableCell>
                            <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                              {selectedPR.businessJustification || '-'}
                            </TableCell>
                            <TableCell sx={{ borderBottom: 'none' }}></TableCell>
                          </TableRow>

                          <TableRow>
                            <TableCell colSpan={3} sx={{ borderBottom: '1px solid #333', py: 1 }} />
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>

                    <Typography variant="h6" sx={{ mb: 1, color: '#fff' }}>
                      Items
                    </Typography>

                    {(selectedPR.items ?? []).length > 0 ? (
                      <TableContainer
                        component={Paper}
                        sx={{
                          backgroundColor: '#222',
                          color: '#fff',
                          border: '1px solid #333',
                          borderRadius: '12px',
                        }}
                      >
                        <Table>
                          <TableHead>
                            <TableRow sx={{ backgroundColor: '#444' }}>
                              <TableCell sx={{ color: '#fff' }}>Item Name</TableCell>
                              <TableCell sx={{ color: '#fff' }}>Description</TableCell>
                              <TableCell sx={{ color: '#fff' }}>Rate</TableCell>
                              <TableCell sx={{ color: '#fff' }}>Quantity</TableCell>
                              <TableCell sx={{ color: '#fff' }}>Amount</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {(selectedPR.items ?? []).map((item, idx) => (
                              <TableRow key={item.id ?? idx}>
                                <TableCell sx={{ color: '#fff' }}>
                                  {item.item_name || '-'}
                                </TableCell>
                                <TableCell sx={{ color: '#aaa' }}>
                                  {item.item_description || '-'}
                                </TableCell>
                                <TableCell sx={{ color: '#fff' }}>
                                  {item.unit_price ?? '-'}
                                </TableCell>
                                <TableCell sx={{ color: '#fff' }}>
                                  {item.quantity ?? '-'}
                                </TableCell>
                                <TableCell sx={{ color: '#fff' }}>
                                  {item.total_amount ?? '-'}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : (
                      <Typography sx={{ color: '#aaa', mt: 2 }}>No items available</Typography>
                    )}
              </>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={actionDialog.open}
        onClose={() => setActionDialog({ open: false, type: null, pr: null })}
        PaperProps={{
          elevation: 0,
          sx: {
            backgroundColor: '#1e1e1e',
            color: '#ffffff',
            borderRadius: 2,
            minWidth: 400,
            boxShadow: '0px 0px 20px 6px rgba(0,0,0,0.75)', 
            border: '1px solid rgba(255, 255, 255, 0.1)'   
          }
        }}
        BackdropProps={{
          sx: {
            backgroundColor: 'rgba(0, 0, 0, 0.6)', 
            backdropFilter: 'blur(2px)'          
          }
        }}
      >
        <DialogTitle sx={{ color: '#fff' }}>
          {actionDialog.type === 'approve' ? 'Approve' : 'Reject'} Purchase Requisition
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2, color: '#ccc' }}>
            Are you sure you want to {actionDialog.type} PR {actionDialog.pr?.prNumber}?
          </Typography>
          <TextField
            fullWidth
            label={actionDialog.type === 'approve' ? 'Comments (Optional)' : 'Rejection Comments'}
            multiline
            rows={3}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            required={actionDialog.type === 'reject'}
            placeholder={
              actionDialog.type === 'approve'
                ? 'Add any approval comments...'
                : 'Please provide reason for rejection...'
            }
            InputProps={{
              sx: {
                backgroundColor: '#2c2c2c',
                color: '#fff',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#444'
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#666'
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#888'
                }
              }
            }}
            InputLabelProps={{
              sx: {
                color: '#aaa',
                '&.Mui-focused': {
                  color: '#f8f4f4ff'
                }
              }
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setActionDialog({ open: false, type: null, pr: null })}
            disabled={detailLoading}
            sx={{
              color: '#fff',
              backgroundColor: '#555',
              '&:hover': {
                backgroundColor: '#777'
              }
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmAction}
            variant="contained"
            color={actionDialog.type === 'approve' ? 'success' : 'error'}
            disabled={detailLoading || (actionDialog.type === 'reject' && !comments.trim())}
            sx={{ color: '#fff' }}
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
