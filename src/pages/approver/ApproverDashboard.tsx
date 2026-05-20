import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, CircularProgress,
  Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField
} from '@mui/material';
import { CheckCircle, HourglassEmpty, Assignment } from '@mui/icons-material';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { PurchaseRequisition, DashboardStats } from '../../types';
import { apiService } from '../../services/apiService';
import { ReactComponent as PRICON } from '../../Pending_Approvals.svg';
import { ReactComponent as DoneIcon } from '../../Done.svg';

interface ApproverDashboardProps { embedded?: boolean; searchTerm?: string; }

const StatusChip: React.FC<{ status: string }> = ({ status }) => {
  const s = status?.toUpperCase();
  if (s === 'APPROVED') return <Chip label="Approved" size="small" sx={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', fontWeight: 600, fontSize: '11px' }} />;
  if (s === 'REJECTED') return <Chip label="Rejected" size="small" sx={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontWeight: 600, fontSize: '11px' }} />;
  return <Chip label="Pending Approval" size="small" sx={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', fontWeight: 600, fontSize: '11px' }} />;
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; iconBg: string; active?: boolean; onClick?: () => void }> =
  ({ label, value, icon, iconBg, active, onClick }) => (
    <Box onClick={onClick} sx={{
      background: '#fff', border: active ? '2px solid #4263eb' : '1px solid #e8eaed',
      borderRadius: '12px', p: '20px 24px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      boxShadow: active ? '0 0 0 3px rgba(66,99,235,0.1)' : '0 1px 4px rgba(0,0,0,0.06)',
      cursor: onClick ? 'pointer' : 'default', transition: 'all 0.15s ease',
      '&:hover': onClick ? { boxShadow: '0 4px 16px rgba(0,0,0,0.1)', transform: 'translateY(-1px)' } : {},
    }}>
      <Box>
        <Typography sx={{ fontSize: '13px', color: '#6b7280', fontWeight: 500, mb: 0.5 }}>{label}</Typography>
        <Typography sx={{ fontSize: '32px', fontWeight: 800, color: '#1a1d2e', lineHeight: 1 }}>{value}</Typography>
      </Box>
      <Box sx={{ width: 48, height: 48, borderRadius: '10px', background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </Box>
    </Box>
  );

const PIE_COLORS = ['#4263eb', '#22c55e', '#f97316', '#ef4444'];

const ApproverDashboard: React.FC<ApproverDashboardProps> = ({ searchTerm = "", embedded }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats>({ totalPRs: 0, pendingPRs: 0, approvedPRs: 0, rejectedPRs: 0, totalAmount: 0 });
  const [pendingPRs, setPendingPRs] = useState<PurchaseRequisition[]>([]);
  const [approvedPRs, setApprovedPRs] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeCard, setActiveCard] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>('PENDING_APPROVAL');
  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: 'approve' | 'reject' | null; pr: PurchaseRequisition | null }>({ open: false, type: null, pr: null });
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
        pr.status === 'PENDING_APPROVAL' && pr.nextApprover && username &&
        pr.nextApprover.trim().toLowerCase() === username.trim().toLowerCase()
      );
      setPendingPRs(pendingForApprover.slice(0, 10));
      const userApprovedPrs = pendingData.filter(pr =>
        Array.isArray(pr.approvers) && username && pr.approvers.includes(username)
      );
      setApprovedPRs(userApprovedPrs);
    } catch (error) { console.error('Error loading dashboard data:', error); }
    finally { setLoading(false); }
  };

  const handleAction = (type: 'approve' | 'reject', pr: PurchaseRequisition) => {
    setActionDialog({ open: true, type, pr }); setComments('');
  };

  const confirmAction = async () => {
    if (!actionDialog.pr || !user) return;
    setDetailLoading(true);
    try {
      if (actionDialog.type === 'approve') await apiService.approvePR(actionDialog.pr.id!, user.name, comments);
      else await apiService.rejectPR(actionDialog.pr.id!, user.name, comments);
      setActionDialog({ open: false, type: null, pr: null });
      setSelectedPR(null);
      await loadDashboardData();
    } catch (error) { console.error('Error processing action:', error); }
    finally { setDetailLoading(false); }
  };

  const formatStatus = (status: string) => {
    if (status === 'PENDING' || status === 'PENDING_APPROVAL') return 'Pending Approval';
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
    } finally { setDetailLoading(false); }
  };

  const filteredPRs = (filterStatus === 'APPROVED' ? approvedPRs : pendingPRs)
    .filter(pr => {
      if (filterStatus !== 'APPROVED' && pr.status === 'APPROVED') return false;
      return pr.prNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             pr.documentNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    });

  // Mock timeline for the line chart (last 6 months)
  const months = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
  const timelineData = months.map((month, i) => ({
    month,
    approved: i < months.length - 1 ? Math.max(0, approvedPRs.length - (months.length - 1 - i) * 0.7) : approvedPRs.length,
    pending: i < months.length - 1 ? Math.max(0, pendingPRs.length - (months.length - 1 - i) * 0.5) : pendingPRs.length,
  }));

  const pieData = [
    { name: 'Pending', value: pendingPRs.length || 0 },
    { name: 'Approved', value: approvedPRs.length || 0 },
  ].filter(d => d.value > 0);

  const thCellSx = { color: '#6b7280', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase' as const, letterSpacing: '0.06em', background: '#f8f9fa', borderBottom: '1px solid #e8eaed', py: 1.5 };
  const tdCellSx = { fontSize: '14px', color: '#374151', borderBottom: '1px solid #f3f4f6', py: 1.5 };

  return (
    <DashboardLayout showSearch={!selectedPR}>
      {!selectedPR ? (
        <Box>
          {/* Header */}
          <Box sx={{ mb: 3 }}>
            <Typography sx={{ fontSize: '26px', fontWeight: 800, color: '#1a1d2e', mb: 0.3 }}>
              Management Dashboard
            </Typography>
            <Typography sx={{ color: '#6b7280', fontSize: '14px' }}>
              Logged in as {user?.role} · {user?.name}
            </Typography>
          </Box>

          {/* Stat cards */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2, mb: 3 }}>
            <StatCard label="Pending Review" value={pendingPRs.length} iconBg="#fff7ed"
              icon={<HourglassEmpty sx={{ color: '#f97316', fontSize: 22 }} />}
              active={activeCard === 'PENDING_APPROVAL'}
              onClick={() => { setFilterStatus('PENDING_APPROVAL'); setActiveCard('PENDING_APPROVAL'); }} />
            <StatCard label="Total Approved" value={approvedPRs.length} iconBg="#f0fdf4"
              icon={<CheckCircle sx={{ color: '#22c55e', fontSize: 22 }} />}
              active={activeCard === 'APPROVED'}
              onClick={() => { setFilterStatus('APPROVED'); setActiveCard('APPROVED'); }} />
            <StatCard label="Total Projects" value={pendingPRs.length + approvedPRs.length} iconBg="#eff6ff"
              icon={<Assignment sx={{ color: '#3b82f6', fontSize: 22 }} />} />
          </Box>

          {/* Charts row */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 320px' }, gap: 2, mb: 3 }}>
            {/* Timeline line chart */}
            <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', p: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e', mb: 2 }}>
                Approval Timeline (Last 6 Months)
              </Typography>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={timelineData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <RTooltip contentStyle={{ border: '1px solid #e8eaed', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Line type="monotone" dataKey="approved" stroke="#22c55e" strokeWidth={2.5} dot={{ fill: '#22c55e', r: 3 }} name="Approved" />
                  <Line type="monotone" dataKey="pending" stroke="#ef4444" strokeWidth={2.5} dot={{ fill: '#ef4444', r: 3 }} name="Pending" />
                </LineChart>
              </ResponsiveContainer>
            </Box>

            {/* Pie chart */}
            <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', p: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e', mb: 1 }}>By Status</Typography>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                      {pieData.map((_, index) => <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                    </Pie>
                    <Legend iconType="circle" iconSize={8} formatter={(value) => <span style={{ color: '#6b7280', fontSize: '12px' }}>{value}</span>} />
                    <RTooltip contentStyle={{ border: '1px solid #e8eaed', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: '14px' }}>
                  No data yet
                </Box>
              )}
            </Box>
          </Box>

          {/* PRs Table */}
          <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <Box sx={{ p: '18px 24px', borderBottom: '1px solid #f3f4f6' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>
                {filterStatus === 'APPROVED' ? 'Approved Requisitions' : 'Pending Approval Queue'}
              </Typography>
            </Box>
            {loading ? (
              <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress size={28} sx={{ color: '#4263eb' }} /></Box>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    {['Date', 'Document Number', 'Location', 'Total Amount', 'Status', ''].map(h => (
                      <TableCell key={h} sx={thCellSx}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredPRs.length === 0 ? (
                    <TableRow><TableCell colSpan={6} sx={{ textAlign: 'center', py: 4, color: '#9ca3af', fontSize: '14px', borderBottom: 'none' }}>
                      {filterStatus === 'APPROVED' ? 'No approved records' : 'No pending approval records'}
                    </TableCell></TableRow>
                  ) : filteredPRs.map(pr => (
                    <TableRow key={pr.id} sx={{ '&:hover td': { background: '#fafbfc' } }}>
                      <TableCell sx={tdCellSx}>{new Date(pr.requestedDate).toLocaleDateString()}</TableCell>
                      <TableCell sx={{ ...tdCellSx, fontWeight: 600, color: '#1a1d2e' }}>{pr.prNumber}</TableCell>
                      <TableCell sx={{ ...tdCellSx, color: '#6b7280' }}>{pr.locationName}</TableCell>
                      <TableCell sx={{ ...tdCellSx, fontWeight: 600 }}>{pr.totalAmount}</TableCell>
                      <TableCell sx={tdCellSx}><StatusChip status={pr.status} /></TableCell>
                      <TableCell sx={tdCellSx}>
                        {pr.status !== 'APPROVED' && (
                          <Button size="small" onClick={() => handleViewPR(pr.id)}
                            sx={{ textTransform: 'none', color: '#4263eb', fontWeight: 600, fontSize: '13px', '&:hover': { background: '#eff3ff' }, minWidth: 0, px: 1.5 }}>
                            View →
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Box>
        </Box>
      ) : (
        /* ── PR Detail ── */
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
            <Box>
              <Button onClick={() => setSelectedPR(null)} sx={{ color: '#6b7280', textTransform: 'none', fontWeight: 600, '&:hover': { background: '#f3f4f6' }, mb: 0.5 }}>
                ← Back to Dashboard
              </Button>
              <Typography sx={{ fontSize: '22px', fontWeight: 800, color: '#1a1d2e' }}>
                PR Review — {selectedPR.prNumber || selectedPR.documentNumber}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button variant="contained" onClick={() => handleAction('approve', selectedPR)}
                sx={{ background: '#22c55e', textTransform: 'none', fontWeight: 700, borderRadius: '8px', '&:hover': { background: '#16a34a' } }}>
                ✓ Approve
              </Button>
              <Button variant="contained" onClick={() => handleAction('reject', selectedPR)}
                sx={{ background: '#ef4444', textTransform: 'none', fontWeight: 700, borderRadius: '8px', '&:hover': { background: '#dc2626' } }}>
                ✕ Reject
              </Button>
            </Box>
          </Box>

          {detailLoading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress sx={{ color: '#4263eb' }} /></Box>
          ) : (
            <>
              <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', p: 3, mb: 2, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 3 }}>
                  {[
                    { label: 'Date', value: selectedPR.requestedDate ? new Date(selectedPR.requestedDate).toLocaleDateString() : '—' },
                    { label: 'Subsidiary', value: selectedPR.subsidiaryName || '—' },
                    { label: 'Department', value: selectedPR.department || '—' },
                    { label: 'Location', value: selectedPR.locationName || '—' },
                    { label: 'Total', value: selectedPR.totalAmount ?? '—' },
                    { label: 'Date Required', value: selectedPR.requiredDate ? new Date(selectedPR.requiredDate).toLocaleDateString() : '—' },
                    { label: 'Status', value: <StatusChip status={selectedPR.status} /> },
                    { label: 'Purpose', value: selectedPR.businessJustification || '—' },
                  ].map(({ label, value }) => (
                    <Box key={label}>
                      <Typography sx={{ fontSize: '11px', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.5 }}>{label}</Typography>
                      <Typography sx={{ fontSize: '14px', color: '#1a1d2e', fontWeight: 500 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <Box sx={{ p: '16px 24px', borderBottom: '1px solid #f3f4f6' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>Line Items</Typography>
                </Box>
                {(selectedPR.items ?? []).length > 0 ? (
                  <Table>
                    <TableHead>
                      <TableRow>
                        {['Item Name', 'Description', 'Rate', 'Quantity', 'Amount'].map(h => (
                          <TableCell key={h} sx={thCellSx}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(selectedPR.items ?? []).map((item, idx) => (
                        <TableRow key={item.id ?? idx} sx={{ '&:hover td': { background: '#fafbfc' } }}>
                          <TableCell sx={{ ...tdCellSx, fontWeight: 600, color: '#1a1d2e' }}>{item.item_name || '—'}</TableCell>
                          <TableCell sx={{ ...tdCellSx, color: '#6b7280' }}>{item.item_description || '—'}</TableCell>
                          <TableCell sx={tdCellSx}>{item.unit_price ?? '—'}</TableCell>
                          <TableCell sx={tdCellSx}>{item.quantity ?? '—'}</TableCell>
                          <TableCell sx={{ ...tdCellSx, fontWeight: 700, color: '#15803d' }}>{item.total_amount ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4, color: '#9ca3af', fontSize: '14px' }}>No items available</Box>
                )}
              </Box>
            </>
          )}
        </Box>
      )}

      {/* Action Dialog */}
      <Dialog open={actionDialog.open} onClose={() => setActionDialog({ open: false, type: null, pr: null })}
        PaperProps={{ sx: { borderRadius: '16px', minWidth: 420, boxShadow: '0 24px 64px rgba(0,0,0,0.15)' } }}>
        <DialogTitle sx={{ fontWeight: 700, fontSize: '17px', color: '#1a1d2e', pb: 1 }}>
          {actionDialog.type === 'approve' ? '✓ Approve' : '✕ Reject'} Purchase Requisition
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ color: '#6b7280', fontSize: '14px', mb: 2.5 }}>
            Are you sure you want to {actionDialog.type} PR <strong style={{ color: '#1a1d2e' }}>{actionDialog.pr?.prNumber}</strong>?
          </Typography>
          <TextField fullWidth label={actionDialog.type === 'approve' ? 'Comments (Optional)' : 'Rejection Reason *'}
            multiline rows={3} value={comments} onChange={e => setComments(e.target.value)}
            required={actionDialog.type === 'reject'}
            placeholder={actionDialog.type === 'approve' ? 'Add approval comments...' : 'Please provide reason for rejection...'}
            sx={{
              '& .MuiOutlinedInput-root': { borderRadius: '10px', '& fieldset': { borderColor: '#e5e7eb' }, '&.Mui-focused fieldset': { borderColor: actionDialog.type === 'approve' ? '#22c55e' : '#ef4444' } },
              '& .MuiInputLabel-root.Mui-focused': { color: actionDialog.type === 'approve' ? '#22c55e' : '#ef4444' },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <Button onClick={() => setActionDialog({ open: false, type: null, pr: null })} disabled={detailLoading}
            sx={{ color: '#6b7280', textTransform: 'none', borderRadius: '8px', '&:hover': { background: '#f3f4f6' } }}>
            Cancel
          </Button>
          <Button variant="contained" onClick={confirmAction}
            disabled={detailLoading || (actionDialog.type === 'reject' && !comments.trim())}
            sx={{
              background: actionDialog.type === 'approve' ? '#22c55e' : '#ef4444',
              textTransform: 'none', fontWeight: 700, borderRadius: '8px', px: 3,
              '&:hover': { background: actionDialog.type === 'approve' ? '#16a34a' : '#dc2626' },
              '&:disabled': { background: '#e5e7eb', color: '#9ca3af' },
            }}>
            {detailLoading ? 'Processing...' : actionDialog.type === 'approve' ? 'Approve' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default ApproverDashboard;
