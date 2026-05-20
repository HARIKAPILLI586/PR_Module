import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useLocation } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Alert,
  Snackbar,
  Stack,
  Autocomplete,
  Divider,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { Add, Delete, Send, Cancel } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/apiService';
import { PRItem, Item, Department, Vendor, Location, Subsidiary } from '../../types';
import DashboardLayout from '../../components/layout/DashboardLayout';

interface FormData {
  employeeName: string;
  department: string;
  location: string;
  subsidiary: string;
  requiredDate: Date | null;
  purpose: string;
  items: PRItem[];
  department_netsuite_internal_id?: string;
  location_netsuite_internal_id?: string;
  subsidiary_netsuite_internal_id?: string;
}
interface CreatePRProps { children?: React.ReactNode; }

const initialFormData: FormData = {
  employeeName: "",
  department: "",
  location: "",
  subsidiary: "",
  requiredDate: null,
  purpose: "",
  items: [{
    item_name: "", item_code: "", account_name: "", account_code: "",
    item_description: "", quantity: 1, unit_price: 0, total_amount: 0,
    vendor: "", category: "", item_netsuite_internal_id: ""
  }],
  department_netsuite_internal_id: "",
  location_netsuite_internal_id: "",
  subsidiary_netsuite_internal_id: ""
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    color: '#fff',
    borderRadius: '8px',
    background: 'rgba(255,255,255,0.03)',
    '& fieldset': { borderColor: '#2a2a2a' },
    '&:hover fieldset': { borderColor: '#444' },
    '&.Mui-focused fieldset': { borderColor: '#f44336', borderWidth: 1.5 },
  },
  '& .MuiInputLabel-root': { color: '#666' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#f44336' },
  '& .MuiSelect-icon': { color: '#666' },
};

const SectionLabel: React.FC<{ number: number; title: string }> = ({ number, title }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
    <Box sx={{
      width: 28, height: 28, borderRadius: '50%',
      background: 'rgba(244,67,54,0.12)',
      border: '1px solid rgba(244,67,54,0.3)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#f44336', fontSize: '12px', fontWeight: 700, flexShrink: 0,
    }}>{number}</Box>
    <Typography sx={{ color: '#ccc', fontWeight: 600, fontSize: '15px', letterSpacing: '0.02em' }}>
      {title}
    </Typography>
    <Box sx={{ flex: 1, height: '1px', background: '#1a1a1a' }} />
  </Box>
);

const CreatePR: React.FC<CreatePRProps> = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false, message: '', severity: 'success' as 'success' | 'error'
  });

  const location = useLocation();
  const { isEditMode = false, id = null } = location.state || {};

  const [formData, setFormData] = useState<FormData>({
    employeeName: user?.name || '',
    department: user?.department || '',
    location: user?.location || '',
    subsidiary: user?.subsidiary || '',
    requiredDate: null,
    purpose: '',
    items: [{
      item_name: '', item_code: '', account_name: '', account_code: '',
      item_description: '', quantity: 1, unit_price: 0, total_amount: 0,
      vendor: '', category: '', item_netsuite_internal_id: ''
    }]
  });

  const [itemsList, setItemsList] = useState<Item[]>([]);
  useEffect(() => {
    const fetchItems = async () => {
      try { const data = await apiService.getItems(); setItemsList(data); }
      catch (err) { console.error("Error fetching items:", err); }
    };
    fetchItems();
  }, []);

  const [departments, setDepartments] = useState<Department[]>([]);
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const deptList = await apiService.getDepartments();
        console.log('Fetched departments in CreatePR:', deptList);
        setDepartments(deptList);
        if (deptList.length > 0) {
          const defaultDept = deptList[0];
          setFormData(prev => ({ ...prev, department: defaultDept.name, department_netsuite_internal_id: defaultDept.netsuite_internal_id || '' }));
        }
      } catch (err) { console.error('Error fetching departments:', err); }
    };
    fetchDepartments();
  }, []);

  const [vendors, setVendors] = useState<Vendor[]>([]);
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const vendorList = await apiService.getVendors();
        console.log('Fetched vendors in CreatePR:', vendorList);
        setVendors(vendorList);
      } catch (err) { console.error('Error fetching vendors:', err); }
    };
    fetchVendors();
  }, []);

  const [locations, setLocations] = useState<Location[]>([]);
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const locationList = await apiService.getLocations();
        console.log('Fetched locations in CreatePR:', locationList);
        setLocations(locationList);
        if (locationList.length > 0) {
          const defaultLoc = locationList[0];
          setFormData(prev => ({ ...prev, location: defaultLoc.name, location_netsuite_internal_id: defaultLoc.netsuite_internal_id || '' }));
        }
      } catch (err) { console.error('Error fetching locations:', err); }
    };
    fetchLocations();
  }, []);

  const [subsidiaries, setSubsidiaries] = useState<Subsidiary[]>([]);
  useEffect(() => {
    const fetchSubsidiaries = async () => {
      try {
        const subsidiaryList = await apiService.getSubsidiaries();
        console.log("Fetched subsidiaries:", subsidiaryList);
        setSubsidiaries(subsidiaryList);
        if (subsidiaryList.length > 0) {
          const defaultSub = subsidiaryList[0];
          setFormData(prev => ({ ...prev, subsidiary: defaultSub.name, subsidiary_netsuite_internal_id: defaultSub.netsuite_internal_id || '' }));
        }
      } catch (err) { console.error("Error fetching subsidiaries:", err); }
    };
    fetchSubsidiaries();
  }, []);

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateItem = (index: number, field: keyof PRItem | 'itemObj', value: any) => {
    setFormData(prev => {
      const updatedItems = [...prev.items];
      const currentItem = { ...updatedItems[index] };
      if (field === 'quantity' || field === 'unit_price') {
        currentItem.total_amount = field === 'quantity' ? value * currentItem.unit_price : currentItem.quantity * value;
      }
      if (field === 'itemObj') {
        currentItem.itemObj = value;
        currentItem.item_name = value?.item_name || '';
        currentItem.item_description = value?.item_description || '';
      } else {
        (currentItem as any)[field] = value;
      }
      updatedItems[index] = currentItem;
      return { ...prev, items: updatedItems };
    });
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, {
        item_name: '', item_code: '', item_description: '', account_name: '',
        account_code: '', quantity: 1, unit_price: 0, total_amount: 0, vendor: '', category: '',
      }]
    }));
  };

  const removeItem = (index: number) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));
    }
  };

  const calculateGrandTotal = () => formData.items.reduce((sum, item) => sum + item.total_amount, 0);

  const validateForm = () => {
    if (!formData.purpose.trim()) {
      setSnackbar({ open: true, message: 'Purpose is required', severity: 'error' });
      return false;
    }
    if (!formData.requiredDate) {
      setSnackbar({ open: true, message: 'Required date is mandatory', severity: 'error' });
      return false;
    }
    for (let i = 0; i < formData.items.length; i++) {
      const item = formData.items[i];
      if (!item.item_name.trim() || item.quantity < 1 || item.unit_price <= 0) {
        setSnackbar({ open: true, message: `Please fill all required fields for Item ${i + 1}`, severity: 'error' });
        return false;
      }
    }
    return true;
  };

  useEffect(() => {
    if (isEditMode && id) {
      apiService.getPRById(id).then((data) => {
        const newFormData = {
          employeeName: data.employeeName,
          department: data.department,
          location: data.locationName,
          subsidiary: data.subsidiaryName,
          requiredDate: data.requestedDate ? new Date(data.requestedDate) : null,
          purpose: data.businessJustification,
          items: (data.items || []).map((item: any) => ({
            item_name: item.item_name || '',
            item_code: item.item_code || '',
            item_description: item.item_description || '',
            account_name: item.account_name || '',
            account_code: item.account_code || '',
            quantity: Number(item.quantity || 1),
            unit_price: Number(item.unit_price || 0),
            total_amount: Number(item.total_amount || 0),
            vendor: item.vendor || '',
            account: item.account || '',
          })),
        };
        console.log('Data before setFormData:', newFormData);
        setFormData(newFormData);
      });
    } else if (user) {
      setFormData({
        ...initialFormData,
        employeeName: user.name || "",
        department: user.department || "",
        location: user.location || "",
        subsidiary: user.subsidiary || ""
      });
    }
  }, [isEditMode, id, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !user) return;
    const updatedItems = formData.items.map(item => ({
      ...item,
      item_netsuite_internal_id: item.itemObj?.netsuite_internal_id || '',
      vendor_netsuite_internal_id: item.vendor_netsuite_internal_id || '',
      department_netsuite_internal_id: formData.department_netsuite_internal_id || '',
      location_netsuite_internal_id: formData.location_netsuite_internal_id || '',
      subsidiary_netsuite_internal_id: formData.subsidiary_netsuite_internal_id || ''
    }));
    console.log("Updated Items before submission:", updatedItems);
    try {
      const prData = {
        employeeId: user.id,
        employeeName: formData.employeeName,
        department: formData.department,
        location: formData.location,
        subsidiary: formData.subsidiary,
        requiredDate: formData.requiredDate!,
        purpose: formData.purpose,
        status: 'PENDING_APPROVAL' as const,
        items: formData.items,
        totalAmount: calculateGrandTotal()
      };
      if (isEditMode) {
        await apiService.updatePR(id!, prData);
        setSnackbar({ open: true, message: 'Purchase Requisition updated successfully!', severity: 'success' });
      } else {
        await apiService.createPR(prData);
        setSnackbar({ open: true, message: 'Purchase Requisition created successfully!', severity: 'success' });
      }
      setTimeout(() => { navigate('/employee/dashboard'); }, 2000);
    } catch (error) {
      setSnackbar({ open: true, message: 'Error creating PR. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#000', padding: '20px' }}>
      <DashboardLayout>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          {/* Page Header */}
          <Box mb={4}>
            <Typography variant="h5" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
              {isEditMode ? 'Update Purchase Requisition' : 'Create Purchase Requisition'}
            </Typography>
            <Typography sx={{ color: '#555', fontSize: '14px' }}>
              {isEditMode ? 'Edit the details below to update this purchase requisition' : 'Fill out the form below to submit a new purchase requisition'}
            </Typography>
          </Box>

          <Box component="form" onSubmit={handleSubmit}>
            {/* Section 1: Request Info */}
            <Card sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '16px', mb: 3, boxShadow: 'none' }}>
              <CardContent sx={{ p: 3 }}>
                <SectionLabel number={1} title="Request Information" />
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
                  <TextField
                    label="Employee Name"
                    value={formData.employeeName}
                    onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                    variant="outlined"
                    sx={{ ...fieldSx, minWidth: 220 }}
                    InputProps={{ sx: { color: 'white' } }}
                    InputLabelProps={{ shrink: true, sx: { color: '#666' } }}
                  />

                  <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                    <InputLabel>Department</InputLabel>
                    <Select
                      value={formData.department}
                      label="Department"
                      onChange={(e) => {
                        const selected = departments.find((d) => d.name === e.target.value);
                        updateFormData("department", selected?.name || "");
                        updateFormData("department_netsuite_internal_id", selected?.netsuite_internal_id || "");
                      }}
                      required
                      sx={{ color: 'white' }}
                    >
                      {departments.map((dept) => (
                        <MenuItem key={dept.id} value={dept.name}>{dept.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                    <InputLabel>Location</InputLabel>
                    <Select
                      value={formData.location}
                      label="Location"
                      onChange={(e) => {
                        const selected = locations.find((l) => l.name === e.target.value);
                        updateFormData("location", selected?.name || "");
                        updateFormData("location_netsuite_internal_id", selected?.netsuite_internal_id || "");
                      }}
                      required
                      sx={{ color: 'white' }}
                    >
                      {locations.map((loc) => (
                        <MenuItem key={loc.id} value={loc.name}>{loc.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                    <InputLabel>Subsidiary</InputLabel>
                    <Select
                      value={formData.subsidiary}
                      label="Subsidiary"
                      onChange={(e) => {
                        const selected = subsidiaries.find((s) => s.name === e.target.value);
                        updateFormData("subsidiary", selected?.name || "");
                        updateFormData("subsidiary_netsuite_internal_id", selected?.netsuite_internal_id || "");
                      }}
                      required
                      sx={{ color: 'white' }}
                    >
                      {subsidiaries.map((sub) => (
                        <MenuItem key={sub.id} value={sub.name}>{sub.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <DatePicker
                    label="Required Date"
                    value={formData.requiredDate}
                    onChange={(date) => updateFormData('requiredDate', date)}
                    sx={{ ...fieldSx, minWidth: 200 }}
                  />

                  <TextField
                    label="Purpose / Business Justification"
                    value={formData.purpose}
                    onChange={(e) => updateFormData('purpose', e.target.value)}
                    multiline
                    rows={2}
                    required
                    sx={{ ...fieldSx, minWidth: 320, flex: 1 }}
                    InputProps={{ sx: { color: 'white' } }}
                    InputLabelProps={{ sx: { color: '#666' } }}
                  />
                </Stack>
              </CardContent>
            </Card>

            {/* Section 2: Line Items */}
            <Card sx={{ background: '#0d0d0d', border: '1px solid #1a1a1a', borderRadius: '16px', mb: 3, boxShadow: 'none' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
                  <SectionLabel number={2} title="Line Items" />
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Add />}
                    onClick={addItem}
                    sx={{
                      color: '#f44336', borderColor: 'rgba(244,67,54,0.3)',
                      borderRadius: '8px', textTransform: 'none', fontWeight: 600, fontSize: '13px',
                      '&:hover': { borderColor: '#f44336', background: 'rgba(244,67,54,0.06)' },
                    }}
                  >
                    Add Item
                  </Button>
                </Box>

                {formData.items.map((item, index) => (
                  <Box key={index}>
                    {index > 0 && <Divider sx={{ borderColor: '#1a1a1a', my: 2.5 }} />}

                    {/* Item header */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{
                          width: 24, height: 24, borderRadius: '50%',
                          background: '#1a1a1a', border: '1px solid #333',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#888', fontSize: '11px', fontWeight: 700,
                        }}>{index + 1}</Box>
                        <Typography sx={{ color: '#888', fontSize: '13px', fontWeight: 500 }}>
                          Item {index + 1}
                        </Typography>
                      </Box>
                      {formData.items.length > 1 && (
                        <IconButton
                          onClick={() => removeItem(index)}
                          size="small"
                          sx={{
                            color: '#555', border: '1px solid #222', borderRadius: '6px',
                            '&:hover': { color: '#f44336', borderColor: 'rgba(244,67,54,0.3)', background: 'rgba(244,67,54,0.06)' },
                          }}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      )}
                    </Box>

                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
                      <Autocomplete
                        options={itemsList}
                        getOptionLabel={(option) => option.item_name || ''}
                        value={item.itemObj || null}
                        onChange={(_, val) => updateItem(index, 'itemObj', val)}
                        sx={{ minWidth: 220, flex: 1 }}
                        renderInput={(params) => (
                          <TextField {...params} label="Item Name" required
                            sx={fieldSx}
                            InputLabelProps={{ ...params.InputLabelProps, sx: { color: '#666' } }}
                            InputProps={{ ...params.InputProps, sx: { color: '#fff', ...fieldSx['& .MuiOutlinedInput-root'] } }}
                          />
                        )}
                      />

                      <TextField
                        label="Description"
                        value={item.item_description}
                        onChange={(e) => updateItem(index, 'item_description', e.target.value)}
                        placeholder="Item description..."
                        required
                        sx={{ ...fieldSx, flex: 2, minWidth: 200 }}
                        InputProps={{ sx: { color: 'white' } }}
                        InputLabelProps={{ sx: { color: '#666' } }}
                      />

                      <TextField
                        label="Quantity"
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                        inputProps={{ min: 1 }}
                        required
                        sx={{ ...fieldSx, width: 110 }}
                        InputProps={{ sx: { color: 'white' } }}
                        InputLabelProps={{ sx: { color: '#666' } }}
                      />

                      <TextField
                        label="Rate"
                        type="number"
                        value={item.unit_price}
                        onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                        inputProps={{ min: 0.01, step: 0.01 }}
                        required
                        sx={{ ...fieldSx, width: 130 }}
                        InputProps={{ sx: { color: 'white' } }}
                        InputLabelProps={{ sx: { color: '#666' } }}
                      />

                      <TextField
                        label="Account"
                        multiline rows={1}
                        sx={{ ...fieldSx, width: 150 }}
                        InputProps={{ sx: { color: 'white' } }}
                        InputLabelProps={{ shrink: true, sx: { color: '#666' } }}
                      />

                      <FormControl sx={{ ...fieldSx, width: 160 }}>
                        <InputLabel sx={{ color: '#666' }}>Vendor</InputLabel>
                        <Select
                          value={item.vendor || ''}
                          onChange={(e) => {
                            const selected = vendors.find((d) => d.id === e.target.value);
                            updateItem(index, 'vendor', e.target.value);
                            updateItem(index, 'vendor_netsuite_internal_id', selected?.netsuite_internal_id || '');
                            console.log("Selected Vendor:", selected);
                          }}
                          label="Vendor"
                          sx={{ color: 'white' }}
                        >
                          <MenuItem value=""><em style={{ color: '#555' }}>None</em></MenuItem>
                          {vendors.map((vendor) => (
                            <MenuItem key={vendor.id} value={vendor.id}>{vendor.name}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      {/* Item total */}
                      <Box sx={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        minWidth: 130,
                        background: item.total_amount > 0 ? 'rgba(76,175,80,0.06)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${item.total_amount > 0 ? 'rgba(76,175,80,0.2)' : '#1e1e1e'}`,
                        borderRadius: '8px',
                        px: 2, py: 1,
                      }}>
                        <Typography sx={{ color: item.total_amount > 0 ? '#4caf50' : '#555', fontSize: '14px', fontWeight: 700 }}>
                          ${item.total_amount.toFixed(2)}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                ))}
              </CardContent>
            </Card>

            {/* Grand Total Bar */}
            <Box sx={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'rgba(244,67,54,0.05)',
              border: '1px solid rgba(244,67,54,0.15)',
              borderRadius: '12px',
              px: 3, py: 2,
              mb: 3,
            }}>
              <Typography sx={{ color: '#888', fontSize: '14px', fontWeight: 500 }}>
                Grand Total ({formData.items.length} item{formData.items.length !== 1 ? 's' : ''})
              </Typography>
              <Typography sx={{ color: calculateGrandTotal() > 0 ? '#f44336' : '#555', fontSize: '22px', fontWeight: 800 }}>
                ${calculateGrandTotal().toFixed(2)}
              </Typography>
            </Box>

            {/* Actions */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Button
                variant="outlined"
                startIcon={<Cancel />}
                onClick={() => navigate('/employee/dashboard')}
                disabled={loading}
                sx={{
                  color: '#888', borderColor: '#333', borderRadius: '10px',
                  textTransform: 'none', fontWeight: 600, px: 3, height: 48,
                  '&:hover': { borderColor: '#555', color: '#ccc', background: '#0d0d0d' },
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                size="large"
                startIcon={<Send />}
                disabled={loading}
                sx={{
                  background: 'linear-gradient(135deg, #f44336, #c62828)',
                  borderRadius: '10px',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '15px',
                  px: 4, height: 48,
                  boxShadow: '0 4px 20px rgba(244,67,54,0.35)',
                  '&:hover': { background: 'linear-gradient(135deg, #ff5252, #d32f2f)', boxShadow: '0 6px 24px rgba(244,67,54,0.5)' },
                  '&:disabled': { background: '#1a1a1a', color: '#444', boxShadow: 'none' },
                }}
              >
                {loading ? (isEditMode ? 'Updating...' : 'Creating...') : (isEditMode ? 'Update PR' : 'Submit PR')}
              </Button>
            </Box>
          </Box>

          <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
            <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity} sx={{ width: '100%' }}>
              {snackbar.message}
            </Alert>
          </Snackbar>
        </LocalizationProvider>
      </DashboardLayout>
    </div>
  );
};

export default CreatePR;
