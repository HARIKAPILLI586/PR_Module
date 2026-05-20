import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useLocation } from 'react-router-dom';
import {
  Box, Card, CardContent, TextField, Button, Typography,
  Select, MenuItem, FormControl, InputLabel, IconButton,
  Alert, Snackbar, Stack, Autocomplete, Divider, Chip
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
  employeeName: string; department: string; location: string; subsidiary: string;
  requiredDate: Date | null; purpose: string; items: PRItem[];
  department_netsuite_internal_id?: string;
  location_netsuite_internal_id?: string;
  subsidiary_netsuite_internal_id?: string;
}
interface CreatePRProps { children?: React.ReactNode; }

const initialFormData: FormData = {
  employeeName: '', department: '', location: '', subsidiary: '',
  requiredDate: null, purpose: '',
  items: [{ item_name: '', item_code: '', account_name: '', account_code: '', item_description: '', quantity: 1, unit_price: 0, total_amount: 0, vendor: '', category: '', item_netsuite_internal_id: '' }],
  department_netsuite_internal_id: '', location_netsuite_internal_id: '', subsidiary_netsuite_internal_id: ''
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    background: '#fff', borderRadius: '8px', color: '#1a1d2e',
    '& fieldset': { borderColor: '#e5e7eb' },
    '&:hover fieldset': { borderColor: '#4263eb' },
    '&.Mui-focused fieldset': { borderColor: '#4263eb', borderWidth: 1.5 },
  },
  '& .MuiInputLabel-root': { color: '#6b7280' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#4263eb' },
  '& .MuiSelect-icon': { color: '#9ca3af' },
};

const SectionCard: React.FC<{ step: number; title: string; children: React.ReactNode }> = ({ step, title, children }) => (
  <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', overflow: 'hidden', mb: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
    <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ width: 28, height: 28, borderRadius: '50%', background: '#eff3ff', border: '2px solid #4263eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4263eb', fontSize: '13px', fontWeight: 800 }}>
        {step}
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>{title}</Typography>
    </Box>
    <Box sx={{ p: 3 }}>{children}</Box>
  </Box>
);

const CreatePR: React.FC<CreatePRProps> = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const location = useLocation();
  const { isEditMode = false, id = null } = location.state || {};

  const [formData, setFormData] = useState<FormData>({
    employeeName: user?.name || '', department: user?.department || '',
    location: user?.location || '', subsidiary: user?.subsidiary || '',
    requiredDate: null, purpose: '',
    items: [{ item_name: '', item_code: '', account_name: '', account_code: '', item_description: '', quantity: 1, unit_price: 0, total_amount: 0, vendor: '', category: '', item_netsuite_internal_id: '' }]
  });

  const [itemsList, setItemsList] = useState<Item[]>([]);
  useEffect(() => {
    apiService.getItems().then(setItemsList).catch(e => console.error('Error fetching items:', e));
  }, []);

  const [departments, setDepartments] = useState<Department[]>([]);
  useEffect(() => {
    apiService.getDepartments().then(deptList => {
      console.log('Fetched departments in CreatePR:', deptList);
      setDepartments(deptList);
      if (deptList.length > 0) {
        const d = deptList[0];
        setFormData(prev => ({ ...prev, department: d.name, department_netsuite_internal_id: d.netsuite_internal_id || '' }));
      }
    }).catch(e => console.error('Error fetching departments:', e));
  }, []);

  const [vendors, setVendors] = useState<Vendor[]>([]);
  useEffect(() => {
    apiService.getVendors().then(v => { console.log('Fetched vendors in CreatePR:', v); setVendors(v); }).catch(e => console.error('Error fetching vendors:', e));
  }, []);

  const [locations, setLocations] = useState<Location[]>([]);
  useEffect(() => {
    apiService.getLocations().then(locList => {
      console.log('Fetched locations in CreatePR:', locList);
      setLocations(locList);
      if (locList.length > 0) {
        const l = locList[0];
        setFormData(prev => ({ ...prev, location: l.name, location_netsuite_internal_id: l.netsuite_internal_id || '' }));
      }
    }).catch(e => console.error('Error fetching locations:', e));
  }, []);

  const [subsidiaries, setSubsidiaries] = useState<Subsidiary[]>([]);
  useEffect(() => {
    apiService.getSubsidiaries().then(list => {
      console.log('Fetched subsidiaries:', list);
      setSubsidiaries(list);
      if (list.length > 0) {
        const s = list[0];
        setFormData(prev => ({ ...prev, subsidiary: s.name, subsidiary_netsuite_internal_id: s.netsuite_internal_id || '' }));
      }
    }).catch(e => console.error('Error fetching subsidiaries:', e));
  }, []);

  const updateFormData = (field: keyof FormData, value: any) => setFormData(prev => ({ ...prev, [field]: value }));

  const updateItem = (index: number, field: keyof PRItem | 'itemObj', value: any) => {
    setFormData(prev => {
      const items = [...prev.items];
      const item = { ...items[index] };
      if (field === 'quantity' || field === 'unit_price') {
        item.total_amount = field === 'quantity' ? value * item.unit_price : item.quantity * value;
      }
      if (field === 'itemObj') { item.itemObj = value; item.item_name = value?.item_name || ''; item.item_description = value?.item_description || ''; }
      else { (item as any)[field] = value; }
      items[index] = item;
      return { ...prev, items };
    });
  };

  const addItem = () => setFormData(prev => ({
    ...prev,
    items: [...prev.items, { item_name: '', item_code: '', item_description: '', account_name: '', account_code: '', quantity: 1, unit_price: 0, total_amount: 0, vendor: '', category: '' }]
  }));

  const removeItem = (index: number) => {
    if (formData.items.length > 1)
      setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));
  };

  const calculateGrandTotal = () => formData.items.reduce((sum, item) => sum + item.total_amount, 0);

  const validateForm = () => {
    if (!formData.purpose.trim()) { setSnackbar({ open: true, message: 'Purpose is required', severity: 'error' }); return false; }
    if (!formData.requiredDate) { setSnackbar({ open: true, message: 'Required date is mandatory', severity: 'error' }); return false; }
    for (let i = 0; i < formData.items.length; i++) {
      const item = formData.items[i];
      if (!item.item_name.trim() || item.quantity < 1 || item.unit_price <= 0) {
        setSnackbar({ open: true, message: `Please fill all required fields for Item ${i + 1}`, severity: 'error' }); return false;
      }
    }
    return true;
  };

  useEffect(() => {
    if (isEditMode && id) {
      apiService.getPRById(id).then(data => {
        const newFormData = {
          employeeName: data.employeeName, department: data.department,
          location: data.locationName, subsidiary: data.subsidiaryName,
          requiredDate: data.requestedDate ? new Date(data.requestedDate) : null,
          purpose: data.businessJustification,
          items: (data.items || []).map((item: any) => ({
            item_name: item.item_name || '', item_code: item.item_code || '',
            item_description: item.item_description || '', account_name: item.account_name || '',
            account_code: item.account_code || '', quantity: Number(item.quantity || 1),
            unit_price: Number(item.unit_price || 0), total_amount: Number(item.total_amount || 0),
            vendor: item.vendor || '', account: item.account || '',
          })),
        };
        console.log('Data before setFormData:', newFormData);
        setFormData(newFormData);
      });
    } else if (user) {
      setFormData({ ...initialFormData, employeeName: user.name || '', department: user.department || '', location: user.location || '', subsidiary: user.subsidiary || '' });
    }
  }, [isEditMode, id, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !user) return;
    const updatedItems = formData.items.map(item => ({
      ...item, item_netsuite_internal_id: item.itemObj?.netsuite_internal_id || '',
      vendor_netsuite_internal_id: item.vendor_netsuite_internal_id || '',
      department_netsuite_internal_id: formData.department_netsuite_internal_id || '',
      location_netsuite_internal_id: formData.location_netsuite_internal_id || '',
      subsidiary_netsuite_internal_id: formData.subsidiary_netsuite_internal_id || ''
    }));
    console.log('Updated Items before submission:', updatedItems);
    try {
      const prData = {
        employeeId: user.id, employeeName: formData.employeeName,
        department: formData.department, location: formData.location,
        subsidiary: formData.subsidiary, requiredDate: formData.requiredDate!,
        purpose: formData.purpose, status: 'PENDING_APPROVAL' as const,
        items: formData.items, totalAmount: calculateGrandTotal()
      };
      if (isEditMode) {
        await apiService.updatePR(id!, prData);
        setSnackbar({ open: true, message: 'Purchase Requisition updated successfully!', severity: 'success' });
      } else {
        await apiService.createPR(prData);
        setSnackbar({ open: true, message: 'Purchase Requisition created successfully!', severity: 'success' });
      }
      setTimeout(() => navigate('/employee/dashboard'), 2000);
    } catch { setSnackbar({ open: true, message: 'Error creating PR. Please try again.', severity: 'error' }); }
    finally { setLoading(false); }
  };

  return (
    <DashboardLayout>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography sx={{ fontSize: '26px', fontWeight: 800, color: '#1a1d2e', mb: 0.5 }}>
            {isEditMode ? 'Update Purchase Requisition' : 'Create Purchase Requisition'}
          </Typography>
          <Typography sx={{ color: '#6b7280', fontSize: '14px' }}>
            {isEditMode ? 'Edit and resubmit your purchase requisition.' : 'Fill in the details below to submit a new requisition for approval.'}
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          {/* Section 1 */}
          <SectionCard step={1} title="Request Information">
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
              <TextField label="Employee Name" value={formData.employeeName}
                onChange={e => setFormData({ ...formData, employeeName: e.target.value })}
                sx={{ ...fieldSx, minWidth: 220 }} InputLabelProps={{ shrink: true }} />

              <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                <InputLabel>Department</InputLabel>
                <Select value={formData.department} label="Department" required
                  onChange={e => {
                    const s = departments.find(d => d.name === e.target.value);
                    updateFormData('department', s?.name || '');
                    updateFormData('department_netsuite_internal_id', s?.netsuite_internal_id || '');
                  }}>
                  {departments.map(d => <MenuItem key={d.id} value={d.name}>{d.name}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                <InputLabel>Location</InputLabel>
                <Select value={formData.location} label="Location" required
                  onChange={e => {
                    const s = locations.find(l => l.name === e.target.value);
                    updateFormData('location', s?.name || '');
                    updateFormData('location_netsuite_internal_id', s?.netsuite_internal_id || '');
                  }}>
                  {locations.map(l => <MenuItem key={l.id} value={l.name}>{l.name}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl sx={{ ...fieldSx, minWidth: 220 }}>
                <InputLabel>Subsidiary</InputLabel>
                <Select value={formData.subsidiary} label="Subsidiary" required
                  onChange={e => {
                    const s = subsidiaries.find(x => x.name === e.target.value);
                    updateFormData('subsidiary', s?.name || '');
                    updateFormData('subsidiary_netsuite_internal_id', s?.netsuite_internal_id || '');
                  }}>
                  {subsidiaries.map(s => <MenuItem key={s.id} value={s.name}>{s.name}</MenuItem>)}
                </Select>
              </FormControl>

              <DatePicker label="Required Date" value={formData.requiredDate}
                onChange={date => updateFormData('requiredDate', date)}
                sx={{ ...fieldSx, minWidth: 200 }} />

              <TextField label="Purpose / Business Justification" value={formData.purpose}
                onChange={e => updateFormData('purpose', e.target.value)}
                multiline rows={2} required sx={{ ...fieldSx, minWidth: 320, flex: 1 }} />
            </Stack>
          </SectionCard>

          {/* Section 2 */}
          <Box sx={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: '12px', overflow: 'hidden', mb: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 28, height: 28, borderRadius: '50%', background: '#eff3ff', border: '2px solid #4263eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4263eb', fontSize: '13px', fontWeight: 800 }}>2</Box>
                <Typography sx={{ fontWeight: 700, fontSize: '15px', color: '#1a1d2e' }}>Line Items</Typography>
                <Chip label={`${formData.items.length} item${formData.items.length !== 1 ? 's' : ''}`} size="small" sx={{ background: '#eff3ff', color: '#4263eb', fontWeight: 600, fontSize: '12px' }} />
              </Box>
              <Button size="small" startIcon={<Add />} variant="outlined" onClick={addItem}
                sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#4263eb', color: '#4263eb', borderRadius: '8px', fontSize: '13px', '&:hover': { background: '#eff3ff' } }}>
                Add Item
              </Button>
            </Box>

            <Box sx={{ p: 3 }}>
              {formData.items.map((item, index) => (
                <Box key={index}>
                  {index > 0 && <Divider sx={{ borderColor: '#f3f4f6', my: 3 }} />}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{ width: 24, height: 24, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '12px', fontWeight: 700 }}>
                        {index + 1}
                      </Box>
                      <Typography sx={{ color: '#6b7280', fontSize: '13px', fontWeight: 500 }}>Item {index + 1}</Typography>
                    </Box>
                    {formData.items.length > 1 && (
                      <IconButton size="small" onClick={() => removeItem(index)}
                        sx={{ color: '#9ca3af', border: '1px solid #e5e7eb', borderRadius: '6px', '&:hover': { color: '#ef4444', borderColor: '#fecaca', background: '#fef2f2' } }}>
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                  </Box>

                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
                    <Autocomplete options={itemsList} getOptionLabel={o => o.item_name || ''} value={item.itemObj || null}
                      onChange={(_, val) => updateItem(index, 'itemObj', val)} sx={{ minWidth: 220, flex: 1 }}
                      renderInput={params => (
                        <TextField {...params} label="Item Name" required sx={fieldSx}
                          InputLabelProps={{ ...params.InputLabelProps }}
                          InputProps={{ ...params.InputProps }}
                        />
                      )}
                    />

                    <TextField label="Description" value={item.item_description}
                      onChange={e => updateItem(index, 'item_description', e.target.value)}
                      required sx={{ ...fieldSx, flex: 2, minWidth: 200 }} />

                    <TextField label="Quantity" type="number" value={item.quantity}
                      onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                      inputProps={{ min: 1 }} required sx={{ ...fieldSx, width: 110 }} />

                    <TextField label="Rate" type="number" value={item.unit_price}
                      onChange={e => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                      inputProps={{ min: 0.01, step: 0.01 }} required sx={{ ...fieldSx, width: 130 }} />

                    <TextField label="Account" multiline rows={1} sx={{ ...fieldSx, width: 150 }}
                      InputLabelProps={{ shrink: true }} />

                    <FormControl sx={{ ...fieldSx, width: 160 }}>
                      <InputLabel>Vendor</InputLabel>
                      <Select value={item.vendor || ''} label="Vendor"
                        onChange={e => {
                          const s = vendors.find(d => d.id === e.target.value);
                          updateItem(index, 'vendor', e.target.value);
                          updateItem(index, 'vendor_netsuite_internal_id', s?.netsuite_internal_id || '');
                          console.log('Selected Vendor:', s);
                        }}>
                        <MenuItem value=""><em>None</em></MenuItem>
                        {vendors.map(v => <MenuItem key={v.id} value={v.id}>{v.name}</MenuItem>)}
                      </Select>
                    </FormControl>

                    {/* Item total */}
                    <Box sx={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      minWidth: 130, background: item.total_amount > 0 ? '#f0fdf4' : '#f9fafb',
                      border: `1px solid ${item.total_amount > 0 ? '#bbf7d0' : '#e5e7eb'}`,
                      borderRadius: '8px', px: 2, py: 1,
                    }}>
                      <Typography sx={{ color: item.total_amount > 0 ? '#15803d' : '#9ca3af', fontSize: '14px', fontWeight: 700 }}>
                        ${item.total_amount.toFixed(2)}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Grand total */}
          <Box sx={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: '#fff', border: '2px solid #4263eb', borderRadius: '12px',
            px: 3, py: 2.5, mb: 3, boxShadow: '0 0 0 4px rgba(66,99,235,0.06)',
          }}>
            <Box>
              <Typography sx={{ fontSize: '12px', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.3 }}>Grand Total</Typography>
              <Typography sx={{ fontSize: '13px', color: '#6b7280' }}>{formData.items.length} item{formData.items.length !== 1 ? 's' : ''}</Typography>
            </Box>
            <Typography sx={{ fontSize: '28px', fontWeight: 800, color: calculateGrandTotal() > 0 ? '#4263eb' : '#9ca3af' }}>
              ${calculateGrandTotal().toFixed(2)}
            </Typography>
          </Box>

          {/* Actions */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Button variant="outlined" startIcon={<Cancel />} onClick={() => navigate('/employee/dashboard')} disabled={loading}
              sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#e5e7eb', color: '#6b7280', borderRadius: '10px', px: 3, height: 48, '&:hover': { borderColor: '#9ca3af', background: '#f9fafb' } }}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" size="large" startIcon={<Send />} disabled={loading}
              sx={{
                background: '#4263eb', borderRadius: '10px', textTransform: 'none',
                fontWeight: 700, fontSize: '15px', px: 4, height: 48,
                boxShadow: '0 4px 16px rgba(66,99,235,0.35)',
                '&:hover': { background: '#3451c7', boxShadow: '0 6px 20px rgba(66,99,235,0.45)' },
                '&:disabled': { background: '#e5e7eb', color: '#9ca3af', boxShadow: 'none' },
              }}>
              {loading ? (isEditMode ? 'Updating...' : 'Creating...') : (isEditMode ? 'Update PR' : 'Submit PR')}
            </Button>
          </Box>
        </Box>

        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(p => ({ ...p, open: false }))}>
          <Alert onClose={() => setSnackbar(p => ({ ...p, open: false }))} severity={snackbar.severity} sx={{ width: '100%', borderRadius: '10px' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </LocalizationProvider>
    </DashboardLayout>
  );
};

export default CreatePR;
