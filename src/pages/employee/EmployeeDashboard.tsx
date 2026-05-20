import React, { useState, useEffect, useCallback } from 'react';
import {
  Typography, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper,
  CircularProgress, Box, Chip, Snackbar, Alert
} from '@mui/material';
import { Add, Inbox, Assignment, CheckCircle, Cancel, HourglassEmpty } from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PurchaseRequisition, DashboardStats } from '../../types';
import { apiService } from '../../services/apiService';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { ReactComponent as DoneIcon } from '../../Done.svg';
import { ReactComponent as RejectIcon } from '../../Reject.svg';
import { ReactComponent as PRICON } from '../../Pending_Approvals.svg';

const StatusChip: React.FC<{ status: string }> = ({ status }) => {
  const s = status?.toUpperCase();
  if (s === 'APPROVED') return <Chip label="Approved" size="small" sx={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', fontWeight: 600, fontSize: '11px' }} />;
  if (s === 'REJECTED') return <Chip label="Rejected" size="small" sx={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontWeight: 600, fontSize: '11px' }} />;
  if (s === 'DRAFT') return <Chip label="Draft" size="small" sx={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', fontWeight: 600, fontSize: '11px' }} />;
  return <Chip label="Pending Approval" size="small" sx={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', fontWeight: 600, fontSize: '11px' }} />;
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; iconBg: string; active?: boolean; onClick?: () => void }> =
  ({ label, value, icon, iconBg, active, onClick }) => (
    <Box onClick={onClick} sx={{
      background: '#fff', border: active ? '2px solid #4263eb' : '1px solid #e8eaed',
      borderRadius: '12px', p: '20px 24px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      boxShadow: active ? '0 0 0 3px rgba(66,99,235,0.1)' : '0 1px 4px rgba(0,0,0,0.06)',
      cursor: onClick ? 'pointer' : 'default',
      transition: 'all 0.15s ease',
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

const EmployeeDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats>({ totalPRs: 0, pendingPRs: 0, approvedPRs: 0, rejectedPRs: 0, totalAmount: 0 });
  const [allPRs, setAllPRs] = useState<PurchaseRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>('OPEN');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [activeCard, setActiveCard] = useState<string | null>(null);

  const pendingPRs = allPRs.filter(pr => pr.status === 'PENDING_APPROVAL');
  const approvedPRs = allPRs.filter(pr => pr.status === 'APPROVED');
  const rejectedPRs = allPRs.filter(pr => pr.status === 'REJECTED');
  const draftPRs = allPRs.filter(pr => pr.status === 'DRAFT');

  const filteredPRs = allPRs
    .filter(pr => {
      if (!filterStatus || filterStatus === 'OPEN') return pr.status === 'DRAFT' || pr.status === 'PENDING_APPROVAL';
      if (filterStatus === 'PENDING_APPROVAL') return pr.status === 'PENDING_APPROVAL';
      if (filterStatus === 'APPROVED') return pr.status === 'APPROVED';
      if (filterStatus === 'REJECTED') return pr.status === 'REJECTED';
      return true;
    })
    .filter(pr =>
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

  useEffect(() => { loadDashboardData(); }, [loadDashboardData]);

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
      const pr = allPRs.find(pr => pr.id === prId);
      if (pr) setSelectedPR({ ...pr, items: pr.lines ?? [] });
    } catch (error) { console.error('Error fetching PR details:', error); }
    finally { setDetailLoading(false); }
  };

  const handleSubmitPR = async () => {
    if (!selectedPR) return;
    try {
      setDetailLoading(true);
      if (!selectedPR?.id) { console.error("PR ID is missing"); return; }
      const prData = {
        employeeId: selectedPR.employeeId, employeeName: selectedPR.employeeName,
        department: selectedPR.department, location: selectedPR.locationName,
        subsidiary: selectedPR.subsidiaryName, requestedDate: selectedPR.requestedDate,
        requiredDate: selectedPR.requiredDate, purpose: selectedPR.businessJustification,
        totalAmount: Number(selectedPR.totalAmount) || 0, items: selectedPR.items ?? [],
        status: "PENDING_APPROVAL",
      };
      await apiService.updatePR(selectedPR.id, prData);
      setSelectedPR(prev => prev ? { ...prev, status: "PENDING_APPROVAL" } : prev);
      setSnackbar({ open: true, message: "Purchase Requisition submitted for approval!", severity: "success" });
      setSelectedPR(null);
      await loadDashboardData();
    } catch (error) {
      console.error("Error submitting PR:", error);
      setSnackbar({ open: true, message: "Error submitting PR. Please try again.", severity: "error" });
    } finally { setDetailLoading(false); }
  };

  const chartData = [
    { name: 'Draft', count: draftPRs.length, fill: '#e2e8f0' },
    { name: 'Pending', count: pendingPRs.length, fill: '#fed7aa' },
    { name: 'Approved', count: approvedPRs.length, fill: '#4263eb' },
    { name: 'Rejected', count: rejectedPRs.length, fill: '#fecaca' },
  ];

  const thCellSx = { color: '#6b7280', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase' as const, letterSpacing: '0.06em', background: '#f8f9fa', borderBottom: '1px solid #e8eaed', py: 1.5 };
  const tdCellSx = { fontSize: '14px', color: '#374151', borderBottom: '1px solid #f3f4f6', py: 1.5 };

  return (
    <DashboardLayout showSearch={!selectedPR}>
      {!selectedPR ? (
        <Box>
          {/* Page header */}
          <Box sx={{ mb: 3 }}>
            <Typography sx={{ fontSize: '26px', fontWeight: 800, color: '#1a1d2e', mb: 0.5 }}>
              Welcome back, {user?.name?.split(' ')[0] || 'there'} 👋
            </Typography>
            <Typography sx={{ color: '#6b7280', fontSize: '14px' }}>
              Here is an overview of your purchase requisitions.
            </Typography>
          </Box>

          {/* Stat cards */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2, mb: 3 }}>
            <StatCard label="Total PRs" value={allPRs.length} iconBg="#eff6ff"
              icon={<Assignment sx={{ color: '#3b82f6', fontSize: 22 }} />} />
            <StatCard label="Pending Approvals" value={pendingPRs.length} iconBg="#fff7ed"
              icon={<HourglassEmpty sx={{ color: '#f97316', fontSize: 22 }} />}
              active={activeCard === 'PENDING_APPROVAL'}
              onClick={() => { setFilterStatus('OPEN'); setActiveCard('PENDING_APPROVAL'); }} />
            <StatCard label="Approved" value={approvedPRs.length} iconBg="#f0fdf4"
              icon={<CheckCircle sx={{ color: '#22c55e', fontSize: 22 }} />}
              active={activeCard === 'APPROVED'}
              onClick={() => { setFilterStatus('APPROVED'); setActiveCard('APPROVED'); }} />
            <StatCard label="Rejected" value={rejectedPRs.length} iconBg="#fef2f2"
              icon={<Cancel sx={{ color: '#ef4444', fontSize: 22 }} />}
              active={activeCard === 'REJECTED'}
              onClick={() => { setFilterStatus('REJECTED'); setActiveCard('REJECTED'); }} />
          </Box>

          {/* Charts + table row */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 340px' }, gap: 2, mb: 3 }}>
            {/* Recent PRs table */}
            <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
              <Box sx={{ p: '18px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>Recent Projects</Typography>
                <Button size="small" startIcon={<Add />} variant="contained"
                  onClick={() => navigate('/employee/create-pr')}
                  sx={{ background: '#4263eb', textTransform: 'none', fontWeight: 600, borderRadius: '8px', fontSize: '13px', '&:hover': { background: '#3451c7' } }}>
                  New PR
                </Button>
              </Box>

              {loading ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <CircularProgress size={32} sx={{ color: '#4263eb' }} />
                  <Typography sx={{ color: '#9ca3af', mt: 1.5, fontSize: '14px' }}>Loading...</Typography>
                </Box>
              ) : filteredPRs.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Inbox sx={{ fontSize: 44, color: '#d1d5db', mb: 1 }} />
                  <Typography sx={{ color: '#6b7280', fontSize: '14px', mb: 2 }}>No purchase requisitions found.</Typography>
                  <Button variant="outlined" size="small" startIcon={<Add />}
                    onClick={() => navigate('/employee/create-pr')}
                    sx={{ textTransform: 'none', borderColor: '#4263eb', color: '#4263eb', borderRadius: '8px', '&:hover': { background: '#eff3ff' } }}>
                    Create your first PR
                  </Button>
                </Box>
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={thCellSx}>Project / Doc No.</TableCell>
                      <TableCell sx={thCellSx}>Location</TableCell>
                      <TableCell sx={thCellSx}>Amount</TableCell>
                      <TableCell sx={thCellSx}>Status</TableCell>
                      {filterStatus !== 'APPROVED' && filterStatus !== 'REJECTED' && <TableCell sx={thCellSx}></TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredPRs.map(pr => (
                      <TableRow key={pr.id} sx={{ '&:hover td': { background: '#fafbfc' } }}>
                        <TableCell sx={tdCellSx}>
                          <Box sx={{ fontWeight: 600, color: '#1a1d2e', fontSize: '14px' }}>{pr.documentNumber || pr.prNumber || '—'}</Box>
                          <Box sx={{ color: '#9ca3af', fontSize: '12px' }}>{pr.requestedDate ? new Date(pr.requestedDate).toLocaleDateString() : '—'}</Box>
                        </TableCell>
                        <TableCell sx={{ ...tdCellSx, color: '#6b7280' }}>{pr.locationName || '—'}</TableCell>
                        <TableCell sx={{ ...tdCellSx, fontWeight: 600, color: '#1a1d2e' }}>{pr.totalAmount || '—'}</TableCell>
                        <TableCell sx={tdCellSx}><StatusChip status={pr.status} /></TableCell>
                        {pr.status !== 'APPROVED' && pr.status !== 'REJECTED' && (
                          <TableCell sx={tdCellSx}>
                            <Button size="small" onClick={() => handleViewPR(pr.id!)}
                              sx={{ textTransform: 'none', color: '#4263eb', fontWeight: 600, fontSize: '13px', '&:hover': { background: '#eff3ff' }, minWidth: 0, px: 1.5 }}>
                              View →
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>

            {/* Status breakdown chart */}
            <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', p: 3 }}>
              <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e', mb: 2 }}>Status Breakdown</Typography>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <RTooltip contentStyle={{ border: '1px solid #e8eaed', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <rect key={index} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Box>
        </Box>
      ) : (
        /* ── PR Detail View ── */
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
            <Box>
              <Button onClick={() => setSelectedPR(null)} sx={{ color: '#6b7280', textTransform: 'none', fontWeight: 600, '&:hover': { background: '#f3f4f6' }, mb: 0.5 }}>
                ← Back to Dashboard
              </Button>
              <Typography sx={{ fontSize: '22px', fontWeight: 800, color: '#1a1d2e' }}>
                PR Details — {selectedPR.documentNumber || selectedPR.prNumber}
              </Typography>
            </Box>
            {selectedPR?.status === 'DRAFT' && (
              <Button variant="outlined" onClick={() => navigate("/employee/create-pr", { state: { isEditMode: true, id: selectedPR?.id } })}
                sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#4263eb', color: '#4263eb', borderRadius: '8px', '&:hover': { background: '#eff3ff' } }}>
                Edit PR
              </Button>
            )}
          </Box>

          {detailLoading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress sx={{ color: '#4263eb' }} /></Box>
          ) : (
            <>
              {/* Info grid */}
              <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', p: 3, mb: 2, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 3 }}>
                  {[
                    { label: 'Document Number', value: selectedPR.documentNumber || selectedPR.prNumber || '—' },
                    { label: 'Date', value: selectedPR.requestedDate ? new Date(selectedPR.requestedDate).toLocaleDateString() : '—' },
                    { label: 'Subsidiary', value: selectedPR.subsidiaryName || '—' },
                    { label: 'Department', value: selectedPR.department || '—' },
                    { label: 'Location', value: selectedPR.locationName || '—' },
                    { label: 'Total Amount', value: selectedPR.totalAmount ?? '—' },
                    { label: 'Next Approver', value: selectedPR.nextApprover || '—' },
                    { label: 'Status', value: <StatusChip status={selectedPR.status} /> },
                    { label: selectedPR.status === 'REJECTED' ? 'Rejection Notes' : 'Netsuite PR No.', value: selectedPR.status === 'REJECTED' ? (selectedPR.rejectNotes || '—') : (selectedPR.netsuiteDocNumber || '—') },
                    { label: 'Notes', value: selectedPR.purpose || selectedPR.comments || '—' },
                  ].map(({ label, value }) => (
                    <Box key={label}>
                      <Typography sx={{ fontSize: '11px', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.5 }}>{label}</Typography>
                      <Typography sx={{ fontSize: '14px', color: '#1a1d2e', fontWeight: 500 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Line items */}
              <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', overflow: 'hidden', mb: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <Box sx={{ p: '16px 24px', borderBottom: '1px solid #f3f4f6' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>Line Items</Typography>
                </Box>
                {(selectedPR.items ?? []).length > 0 ? (
                  <Table>
                    <TableHead>
                      <TableRow>
                        {['Item Name', 'Description', 'Quantity', 'Unit Price', 'Total'].map(h => (
                          <TableCell key={h} sx={thCellSx}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(selectedPR.items ?? []).map((item, idx) => (
                        <TableRow key={item.id ?? idx} sx={{ '&:hover td': { background: '#fafbfc' } }}>
                          <TableCell sx={{ ...tdCellSx, fontWeight: 600, color: '#1a1d2e' }}>{item.item_name || '—'}</TableCell>
                          <TableCell sx={{ ...tdCellSx, color: '#6b7280' }}>{item.item_description || '—'}</TableCell>
                          <TableCell sx={tdCellSx}>{item.quantity ?? '—'}</TableCell>
                          <TableCell sx={tdCellSx}>{item.unit_price ?? '—'}</TableCell>
                          <TableCell sx={{ ...tdCellSx, fontWeight: 700, color: '#15803d' }}>{item.total_amount ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4, color: '#9ca3af', fontSize: '14px' }}>No line items found.</Box>
                )}
              </Box>

              {selectedPR?.status === 'DRAFT' && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button variant="contained" size="large" onClick={handleSubmitPR}
                    sx={{ background: '#4263eb', textTransform: 'none', fontWeight: 700, borderRadius: '10px', px: 4, '&:hover': { background: '#3451c7' } }}>
                    Submit for Approval →
                  </Button>
                </Box>
              )}
            </>
          )}
        </Box>
      )}

      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(p => ({ ...p, open: false }))}>
        <Alert onClose={() => setSnackbar(p => ({ ...p, open: false }))} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

export default EmployeeDashboard;
