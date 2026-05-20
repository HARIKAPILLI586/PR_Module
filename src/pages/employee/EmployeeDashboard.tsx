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
  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(
    null
  );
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
      setAllPRs(prsData); // instead of setRecentPRs(prsData.slice(0, 10));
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
      const pr = allPRs.find((pr) => pr.id === prId);
      if (pr) {
        setSelectedPR({
          ...pr,
          items: pr.lines ?? [],
        });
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

      if (!selectedPR?.id) {
        console.error("PR ID is missing");
        return;
      }
      console.log("Submitting PR with ID:", selectedPR);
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

      // reuse your existing update API service
      await apiService.updatePR(selectedPR.id, prData);

      // update local state
      setSelectedPR((prev) =>
        prev ? { ...prev, status: "PENDING_APPROVAL" } : prev
      );

      setSnackbar({
        open: true,
        message: "Purchase Requisition submitted for approval!",
        severity: "success",
      });
        setSelectedPR(null);
        await loadDashboardData();
    } catch (error) {
      console.error("Error submitting PR:", error);
      setSnackbar({
        open: true,
        message: "Error submitting PR. Please try again.",
        severity: "error",
      });
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          backgroundColor: '#000',
          padding: '20px',
        }}
      >
    <DashboardLayout showSearch ={!selectedPR}>
       <div style={{ marginBottom: "40px" }}>
        {!selectedPR ? (
          <>
            {/* Status Cards */}
            <div style={{ marginBottom: '30px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '50px',
                  marginBottom: '50px',
                  maxWidth: '1000px',
                  margin: '0 auto',
                  padding: '20px',
                  boxSizing: 'border-box',
                
                }}
              >
                {/* Card 1 */}
                <div
                  className="status-card"
                    onClick={() => {
                      setFilterStatus('OPEN');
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
                  }}
                >
                    <PRICON style={{ width: '40px', height: 'auto', fill: activeCard === 'PENDING_APPROVAL' ? '#f44336' : '#fff', display: 'block', margin: '0 auto' }} />
                    <h3 style={{ color: '#fff', margin: '0 0 8px 0', fontSize: '16px' }}>
                      Purchase Request
                    </h3>
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                    {pendingPRs.length}
                  </div>
                </div>
                {/* Card 2 */}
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
                    textAlign: 'center', 
                    boxShadow:  '0 2px 8px rgba(49, 32, 32, 0.5)',
                  }}
                >
                  <DoneIcon style={{ width: '40px', height: 'auto', fill: activeCard === 'APPROVED' ? '#f44336' : '#fff', display: 'block', margin: '0 auto' }} />
                  <h3 style={{ color: '#fff', margin: '0 0 8px 0', fontSize: '16px' }}>
                    Approved
                  </h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                    {approvedPRs.length}
                  </div>
                </div>

                {/* Card 3 */}
                <div
                  className="status-card"
                  onClick={() =>{setFilterStatus('REJECTED');setActiveCard('REJECTED');}}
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
                  }}
                >
                  <RejectIcon style={{ width: '35px', height: 'auto', fill: activeCard === 'REJECTED' ? '#f44336' : '#fff', display: 'block', margin: '0 auto' }} />
                  <h3 style={{ color: '#fff', margin: '0 0 8px 0', fontSize: '16px' }}>
                    Rejected
                  </h3>
                  <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                    {rejectedPRs.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Purchase Requisitions Table */}
            <div>
              <h2 style={{ color: '#fff', margin: '0 0 10px 0', fontSize: '22px' }}>
                Purchase Requisitions
              </h2>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <CircularProgress />
                  <Typography sx={{ color: '#fff', marginTop: '10px' }}>
                    Loading...
                  </Typography>
                </div>
              ) : allPRs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <Inbox sx={{ fontSize: 60, color: '#777' }} />
                  <Typography variant="h6" sx={{ color: '#fff' }}>
                    No Purchase Requisitions Found
                  </Typography>
                  <Typography sx={{ color: '#aaa' }}>
                    You haven't created any purchase requisitions yet.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/employee/create-pr')}
                    sx={{ mt: 2 }}
                  >
                    Create Your First PR
                  </Button>
                </div>
              ) : (
                <TableContainer
                  component={Paper}
                  sx={{
                    backgroundColor: '#111',
                    color: '#fff',
                    border: '1px solid #333',
                    borderRadius: '12px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                  }}
                >
                  <Table>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#222' }}>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Date</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Document Number</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Location</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>TotalAmount</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Next Approver</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Status</TableCell>
                        {/* Only show Info column if not Approved or Rejected */}
                        {filterStatus !== 'APPROVED' && filterStatus !== 'REJECTED' && (
                        <TableCell sx={{ color: '#fff', fontWeight: 'bold' }}>Info</TableCell>
                        )}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredPRs.length > 0 ? (
                        filteredPRs.map((pr) => (
                          <TableRow
                            key={pr.id}
                            sx={{
                              backgroundColor: '#111',
                              '&:hover': { backgroundColor: '#222' },
                            }}
                          >
                            <TableCell sx={{ color: '#fff' }}>
                              {pr.requestedDate ? new Date(pr.requestedDate).toLocaleDateString() : '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff' }}>
                              {pr.documentNumber || pr.prNumber || '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.locationName || '-'}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.totalAmount || '-'}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{pr.nextApprover || '-'}</TableCell>
                            <TableCell sx={{ color: '#fff' }}>{formatStatus(pr.status)}</TableCell>
                            {/* Only show View button if not Approved or Rejected */}
                            {pr.status !== 'APPROVED' && pr.status !== 'REJECTED' && (
                            <TableCell>
                              <Button
                                variant="contained"
                                size="small"
                                onClick={() => handleViewPR(pr.id!)}
                                sx={{
                                  color: '#fff',
                                  backgroundColor: '#444',
                                  '&:hover': { backgroundColor: '#666' },
                                }}
                              >
                                VIEW
                              </Button>
                            </TableCell>
                            )}
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={filterStatus !== 'APPROVED' && filterStatus !== 'REJECTED' ? 7 : 6} style={{ textAlign: 'center', padding: '20px', color: '#ccc' }}>
                            {filterStatus === 'PENDING_APPROVAL' && 'No Pending Approval Records'}
                            {filterStatus === 'APPROVED' && 'No Approved Records'}
                            {filterStatus === 'REJECTED' && 'No Rejected Records'}
                            {!filterStatus && 'No Records Found'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </div>
          </>
        ) : (
          <div>
            {/* PR Details Section */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 2,
              }}
            >
              <Button
                variant="outlined"
                size="small"
                onClick={() => setSelectedPR(null)}
                sx={{ color: '#fff', borderColor: '#777' }}
              >
                 Back
              </Button>
               {selectedPR?.status === 'DRAFT' && (
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => navigate("/employee/create-pr", {
                    state: { isEditMode: true, id: selectedPR?.id }
                  })}
                  sx={{
                    color: '#fff',
                    backgroundColor: '#2196f3',
                    '&:hover': {
                      backgroundColor: '#64b5f6',
                    },
                  }}
                >
                  Edit
                </Button>
              )}
            </Box>
            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <CircularProgress />
                <Typography sx={{ color: '#fff', marginTop: '10px' }}>
                  Loading PR details...
                </Typography>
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
                        Document Number
                      </TableCell>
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
                        {selectedPR.documentNumber || selectedPR.prNumber || '-'}
                      </TableCell>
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
                      <TableCell colSpan={4} sx={{ borderBottom: '1px solid #333', py: 1 }} />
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
                        Next Approver
                      </TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}>
                        Requested Date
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
                        {selectedPR.nextApprover || '-'}
                      </TableCell>
                      <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
                        {selectedPR.requestedDate
                          ? new Date(selectedPR.requestedDate).toLocaleDateString()
                          : '-'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell colSpan={4} sx={{ borderBottom: '1px solid #333', py: 1 }} />
                    </TableRow>
                  {/* Section 3 */}
<TableRow>
  <TableCell
    sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}
  >
    Status
  </TableCell>
  <TableCell
    sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}
  >
    Notes
  </TableCell>

  {/* ✅ Conditional Column Header */}
  {selectedPR.status === 'REJECTED' ? (
    <TableCell
      sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}
    >
      Rejected Comments
    </TableCell>
  ) : (
    <TableCell
      sx={{ color: '#fff', fontWeight: 'bold', fontSize: 18, borderBottom: 'none' }}
    >
      Netsuite PR Number
    </TableCell>
  )}
  <TableCell sx={{ borderBottom: 'none' }} />
</TableRow>

<TableRow>
  <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
    {formatStatus(selectedPR.status)}
  </TableCell>
  <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
    {selectedPR.purpose || selectedPR.comments || '-'}
  </TableCell>

  {/* ✅ Conditional Column Value */}
  {selectedPR.status === 'REJECTED' ? (
    <TableCell
      sx={{
        color: '#f44336',
        fontSize: 16,
        borderBottom: 'none',
      }}
    >
      {selectedPR.rejectNotes || '-'}
    </TableCell>
  ) : (
    <TableCell sx={{ color: '#fff', fontSize: 16, borderBottom: 'none' }}>
      {selectedPR.netsuiteDocNumber || '-'}
    </TableCell>
  )}
  <TableCell sx={{ borderBottom: 'none' }} />
</TableRow>
                      
                    <TableRow>
                      <TableCell colSpan={4} sx={{ borderBottom: '1px solid #333', py: 1 }} />
                    </TableRow>
                  </TableBody>
                </Table>
                </TableContainer>

                {/* Items */}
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
                          <TableCell sx={{ color: '#fff' }}>Quantity</TableCell>
                          <TableCell sx={{ color: '#fff' }}>Unit Price</TableCell>
                          <TableCell sx={{ color: '#fff' }}>Total Amount</TableCell>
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
                              {item.quantity ?? '-'}
                            </TableCell>
                            <TableCell sx={{ color: '#fff' }}>
                              {item.unit_price ?? '-'}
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
                  <Typography sx={{ color: '#fff' }}>
                    No line items found.
                  </Typography>
                )}
              </>
            )}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end', // change to 'center' if you want it centered
                mt: 3,
              }}
            >
              {selectedPR?.status === 'DRAFT' && (
                <Button
                  variant="contained"
                  color="success"
                  size="large"
                  onClick={() => handleSubmitPR()} // implement this function
                  sx={{
                    borderRadius: '8px',
                    px: 4,
                  }}
                >
                  Submit Approval
                </Button>
              )}
            </Box>
          </div>
        )}
        </div>
        <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
              >
                <Alert
                  onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
                  severity={snackbar.severity}
                  sx={{ width: '100%' }}
                >
                  {snackbar.message}
                </Alert>
          </Snackbar>
        </DashboardLayout>
      </div>
    
  );
};

export default EmployeeDashboard;
