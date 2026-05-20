import React, { useState,useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useLocation  } from "react-router-dom";

import {
  Box,
  Card,
  CardContent,
  CardHeader,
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
  Autocomplete
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add,
  Delete,
  Send,
  Cancel
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/apiService';
import { PRItem,Item,Department,Vendor,Location,Subsidiary } from '../../types';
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
interface CreatePRProps {
  children?: React.ReactNode;
}
const initialFormData: FormData = {
  employeeName: "",
  department: "",
  location: "",
  subsidiary: "",
  requiredDate: null,
  purpose: "",
  items: [{
    item_name: "",
    item_code: "",
    account_name: "",
    account_code: "",
    item_description: "",
    quantity: 1,
    unit_price: 0,
    total_amount: 0,
    vendor: "",
    category: "",
    item_netsuite_internal_id: ""
  }],
  department_netsuite_internal_id: "",
  location_netsuite_internal_id: "",
  subsidiary_netsuite_internal_id: ""
};

const CreatePR: React.FC<CreatePRProps> = () => {  
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error'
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
      item_name: '',
      item_code:'',
      account_name: '',
      account_code: '',
      item_description: '',
      quantity: 1,
      unit_price: 0,
      total_amount: 0,
      vendor: '',
      category: '',
      item_netsuite_internal_id: ''
    }]
  });
  
     const [itemsList, setItemsList] = useState<Item[]>([]);
      useEffect(() => {
      const fetchItems = async () => {
        
        try {
          const data = await apiService.getItems(); 
          setItemsList(data);
        } catch (err) {
          console.error("Error fetching items:", err);
        }
      };
      fetchItems();
    },[]);

      // Fetch departments for dropdown
      const [departments, setDepartments] = useState<Department[]>([]);
        useEffect(() => {
          const fetchDepartments = async () => {
            try {
              const deptList = await apiService.getDepartments();
              console.log('Fetched departments in CreatePR:', deptList);
              setDepartments(deptList);

              if (deptList.length > 0) {
                const defaultDept = deptList[0];
                setFormData(prev => ({
                  ...prev,
                  department: defaultDept.name,
                  department_netsuite_internal_id: defaultDept.netsuite_internal_id || ''
                }));
              }
            } catch (err) {
              console.error('Error fetching departments:', err);
            }
          };
          fetchDepartments();
        }, []);

        // Fetch vendors for dropdown
        const [vendors, setVendors] = useState<Vendor[]>([]);
        useEffect(() => {
          const fetchVendors = async () => {
            try {
              const vendorList = await apiService.getVendors();
              console.log('Fetched vendors in CreatePR:', vendorList);
              setVendors(vendorList); 
            }
            catch (err) {
              console.error('Error fetching vendors:', err);
            }
          };
          fetchVendors();
        }, []);

        // Fetch locations for dropdown
        const [locations, setLocations] = useState<Location[]>([]);
        useEffect(() => {
          const fetchLocations = async () => {
            try {
                const locationList = await apiService.getLocations();
                console.log('Fetched locations in CreatePR:', locationList);
                setLocations(locationList);

                if (locationList.length > 0) {
                  const defaultLoc = locationList[0];
                  setFormData(prev => ({
                    ...prev,
                    location: defaultLoc.name,
                    location_netsuite_internal_id: defaultLoc.netsuite_internal_id || ''
                  }));
                }
              } catch (err) {
                console.error('Error fetching locations:', err);
              }
          };
          fetchLocations();
        }, []);

        // Fetch subsidiaries for dropdown
        const [subsidiaries, setSubsidiaries] = useState<Subsidiary[]>([]);
        useEffect(() => {
        const fetchSubsidiaries = async () => {
          try {
            const subsidiaryList = await apiService.getSubsidiaries();
            console.log("Fetched subsidiaries:", subsidiaryList);

            setSubsidiaries(subsidiaryList);

            if (subsidiaryList.length > 0) {
              const defaultSub = subsidiaryList[0];
              setFormData(prev => ({
                ...prev,
                subsidiary: defaultSub.name,
                subsidiary_netsuite_internal_id: defaultSub.netsuite_internal_id || '',
              }));
            }
          } catch (err) {
            console.error("Error fetching subsidiaries:", err);
          }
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
      currentItem.total_amount =
        field === 'quantity'
          ? value * currentItem.unit_price
          : currentItem.quantity * value;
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
        item_name: '',
        item_code:'',
        item_description: '',
        account_name: '',
        account_code: '',
        quantity: 1,
        unit_price: 0,
        total_amount: 0,
        vendor: '',
        category: '',
      }]
    }));
  };


  const removeItem = (index: number) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };


  const calculateGrandTotal = () => {
    return formData.items.reduce((sum, item) => sum + item.total_amount, 0);
  };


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
        purpose: data.businessJustification, // rename to match your formData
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
        console.log('Data before setFormData:', newFormData); // ✅ see what is being set
        setFormData(newFormData);
      });
    }  else if (user) {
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
        // call update API
        await apiService.updatePR(id!, prData);
        setSnackbar({
          open: true,
          message: 'Purchase Requisition updated successfully!',
          severity: 'success'
        });
      } else {
        // call create API
        await apiService.createPR(prData);
      setSnackbar({
        open: true,
        message: 'Purchase Requisition created successfully!',
        severity: 'success'
      });
      } 
     
      setTimeout(() => {
        navigate('/employee/dashboard');
      }, 2000);
     
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Error creating PR. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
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
    <DashboardLayout>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <div className="p-3 bg-dark text-white">
          <Box mb={3}>
            <Typography variant="h4" component="h1" gutterBottom style={{ fontSize: '22px' }}>
                {`${isEditMode ? 'Update' : 'Create'} Purchase Requisition`}
            </Typography>
            <Typography variant="body1">
              {`${isEditMode ? 'Edit the details' : 'Fill out the form'} below to ${isEditMode ? 'update' : 'create'} this purchase requisition`}
            </Typography>
          </Box>


          <Card sx={{ maxWidth: 10000 }} className="bg-dark border border-light">
  <CardContent sx={{ p: 4 }}>
    <form onSubmit={handleSubmit}>
      {/* Request Information */}
      <div className="form-section">
        <Typography variant="h6" component="h3" className="text-light">
          Request Information
        </Typography>

        {/* Form Fields using Stack instead of Grid */}
        <Stack spacing={3}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Employee Name"
              value={formData.employeeName}
              onChange={(e) => setFormData({
                  ...formData,
                  employeeName: e.target.value
              })}
              variant="outlined"
              InputProps={{
                readOnly: false,
                sx: {
                  width: 250,
                  color: 'white', // input text
                  '& fieldset': {
                    borderColor: 'white', // default border
                  },
                  '&:hover fieldset': {
                    borderColor: 'white', // hover border
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'white', // focused border
                  },
                },
              }}
              InputLabelProps={{
                shrink: true,
                sx: {
                  color: 'white', // label color
                },
              }}
              
            />

          <FormControl
              sx={{
                width: 250,
                '& .MuiInputLabel-root': { color: 'white' },
                '& .MuiOutlinedInput-root': {
                  color: 'white',
                  '& fieldset': { borderColor: 'white' },
                  '&:hover fieldset': { borderColor: 'white' },
                  '&.Mui-focused fieldset': { borderColor: 'white' },
                },
              }}
            >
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
                sx={{
                  color: 'white',
                  '& .MuiSelect-icon': { color: 'white' },
                }}
              >
                {departments.map((dept) => (
                  <MenuItem key={dept.id} value={dept.name}>
                    {dept.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl 
              sx={{
                width: 250,
                '& .MuiInputLabel-root': { color: 'white' },
                '& .MuiOutlinedInput-root': {
                  color: 'white',
                  '& fieldset': { borderColor: 'white' },
                  '&:hover fieldset': { borderColor: 'white' },
                  '&.Mui-focused fieldset': { borderColor: 'white' },
                },
              }}
            >
              <InputLabel>Location</InputLabel>
              <Select
                value={formData.location}
                label="Location"
                onChange={(e) => {
                      const selected = locations.find((d) => d.name === e.target.value);
                      updateFormData("location", selected?.name || "");
                      updateFormData("location_netsuite_internal_id", selected?.netsuite_internal_id || "");
                      console.log('Selected Location:', selected);
                    }}
                required
                sx={{
                  color: 'white',
                  '& .MuiSelect-icon': { color: 'white' },
                }}
              >
                {locations.map((location) => (
                  <MenuItem key={location.id} value={location.name}>
                    {location.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl
                variant="outlined"
              sx={{
                width: 250,
                  '& .MuiInputLabel-root': {
                    color: 'white',
                  },
                '& .MuiOutlinedInput-root': {
                    height: 56,
                  color: 'white',
                  '& fieldset': { borderColor: 'white' },
                  '&:hover fieldset': { borderColor: 'white' },
                  '&.Mui-focused fieldset': { borderColor: 'white' },
                },
              }}
            >
              <InputLabel>Subsidiary</InputLabel>
              <Select
                label="Subsidiary"
                  value={formData.subsidiary}
                  onChange={(e) => {
                      const selected = subsidiaries.find((d) => d.name === e.target.value);
                      updateFormData("subsidiary", selected?.name || "");
                      updateFormData("subsidiary_netsuite_internal_id", selected?.netsuite_internal_id || "");
                    }}
                required
                sx={{
                  color: 'white',
                  '& .MuiSelect-icon': { color: 'white' },
                }}
              >
                {subsidiaries.map((sub) => (
                    <MenuItem key={sub.id} value={sub.name}>
                      {sub.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <DatePicker
              label="Required Date"
              value={formData.requiredDate}
              onChange={(date: Date | null) => updateFormData('requiredDate', date)}
              minDate={new Date()}
              enableAccessibleFieldDOMStructure={false}
              slots={{ textField: TextField }}
              slotProps={{
                textField: {
                  required: true,
                  variant: 'outlined' as const,
                  InputProps: {
                    sx: {
                      color: 'white',
                      '& fieldset': { borderColor: 'white' },
                      '&:hover fieldset': { borderColor: 'white' },
                      '&.Mui-focused fieldset': { borderColor: 'white' },
                    },
                  },
                  InputLabelProps: {
                    sx: {
                      color: 'white',
                    },
                  },
                },
              }}
            />
          <TextField
              label="Purpose"
              multiline
              rows={1}
              value={formData.purpose}
              onChange={(e) => updateFormData('purpose', e.target.value)}
              placeholder="Please describe the business justification for this purchase..."
              required
              sx={{ width: 350 }}
              InputProps={{
                  sx: {
                    width: 600,
                    color: 'white',
                    '& fieldset': { borderColor: 'white' },
                    '&:hover fieldset': { borderColor: 'white' },
                    '&.Mui-focused fieldset': { borderColor: 'white' },
                  },
                }}
                InputLabelProps={{
                  sx: { color: 'white' },
                }}
              />
            </Stack>
        </Stack>
      </div>

      {/* Items Section */}
<div className="form-section">
  <div
    className="section-header bg-dark"
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}
  >
    <Typography variant="h6" component="h1" className="text-white">
      Items
    </Typography>
    <Button
      variant="contained"
      color="secondary"
      startIcon={<Add />}
      onClick={addItem}
    >
      Add Item
    </Button>
  </div>

  <Box
    className="bg-dark text-white border border-white rounded"
    sx={{ p: 1 }}
  >
    {formData.items.map((item, index) => (
      <Card
        className="bg-dark text-white"
        key={index}
        sx={{
          mb: 2,
          color: 'white',
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <CardHeader
          title={`Item ${index + 1}`}
          action={
            <IconButton
              color="error"
              onClick={() => removeItem(index)}
              disabled={formData.items.length === 1}
            >
              <Delete />
            </IconButton>
          }
        />
        <CardContent>
          <Box sx={{ width: '100%' }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems="flex-start"
              flexWrap="wrap"
              sx={{ width: '100%' }}
            >
          <Autocomplete
              options={itemsList}
              getOptionLabel={(option) => option.item_name || ''}
              value={itemsList.find((i) => i.id === item.itemObj?.id) || null}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onChange={(e, value: Item | null) => {
                if (value) {
                  updateItem(index, 'item_name', value.item_name);
                  updateItem(index, 'item_description', value.item_description || '');
                  updateItem(index, 'itemObj', value);
                  updateItem(index, 'item_netsuite_internal_id', value.netsuite_internal_id || '');
                } else {
                  updateItem(index, 'item_name', '');
                  updateItem(index, 'item_description', '');
                  updateItem(index, 'itemObj', undefined);
                  updateItem(index, 'item_netsuite_internal_id', '');
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Item Name"
                  required
                  sx={{ flex: 1, minWidth: { xs: '100%', md: 160 } }}
                  InputProps={{
                    ...params.InputProps,
                    sx: {
                      color: 'white',
                      '& fieldset': { borderColor: 'white' },
                      '&:hover fieldset': { borderColor: 'white' },
                      '&.Mui-focused fieldset': { borderColor: 'white' },
                    },
                  }}
                  InputLabelProps={{ sx: { color: 'white' } }}
                />
              )}
            />
              <TextField
              label="Description"
              value={item.item_description}
              onChange={(e) => updateItem(index, 'item_description', e.target.value)}
              placeholder="Detailed description..."
              required
              sx={{ flex: 2, minWidth: { xs: '100%', md: 200 } }}
              InputProps={{
                sx: {
                  color: 'white',
                  '& fieldset': { borderColor: 'white' },
                  '&:hover fieldset': { borderColor: 'white' },
                  '&.Mui-focused fieldset': { borderColor: 'white' },
                },
              }}
              InputLabelProps={{ sx: { color: 'white' } }}
            />
              <TextField
                label="Quantity"
                type="number"
                value={item.quantity}
                onChange={(e) =>
                  updateItem(
                    index,
                    'quantity',
                    parseInt(e.target.value) || 1
                  )
                }
                inputProps={{ min: 1 }}
                required
                sx={{ flex: 1, minWidth: { xs: '100%', md: 100 } }}
                InputProps={{
                  sx: {
                    color: 'white',
                    '& fieldset': { borderColor: 'white' },
                    '&:hover fieldset': { borderColor: 'white' },
                    '&.Mui-focused fieldset': { borderColor: 'white' },
                  },
                }}
                InputLabelProps={{ sx: { color: 'white' } }}
              />

              <TextField
                label="Rate"
                value={item.unit_price}
                type="number"
                onChange={(e) =>
                  updateItem(
                    index,
                    'unit_price',
                    parseFloat(e.target.value) || 0
                  )
                }
                inputProps={{ min: 0.01, step: 0.01 }}
                required
                sx={{ flex: 1, minWidth: { xs: '100%', md: 120 } }}
                InputProps={{
                  sx: {
                    color: 'white',
                    '& fieldset': { borderColor: 'white' },
                    '&:hover fieldset': { borderColor: 'white' },
                    '&.Mui-focused fieldset': { borderColor: 'white' },
                  },
                }}
                InputLabelProps={{ sx: { color: 'white' } }}
              />

              <TextField
                label="Account"
                multiline
                rows={1}
                sx={{ flex: 1, minWidth: { xs: '100%', md: 150 } }}
                InputProps={{
                  sx: {
                    color: 'white',
                    '& fieldset': { borderColor: 'white' },
                    '&:hover fieldset': { borderColor: 'white' },
                    '&.Mui-focused fieldset': { borderColor: 'white' },
                  },
                }}
                InputLabelProps={ {                 
                   shrink: true, sx: { color: 'white' } }}
              />
              <FormControl
                sx={{
                  flex: 1,
                  minWidth: { xs: '100%', md: 150 }, 
                  '& .MuiOutlinedInput-root': {
                    height: 56, 
                    color: 'white',
                    '& fieldset': { borderColor: 'white' },
                    '&:hover fieldset': { borderColor: 'white' },
                    '&.Mui-focused fieldset': { borderColor: 'white' },
                  },
                }}
              >
                <InputLabel sx={{ color: 'white' }}>Vendor</InputLabel>
                <Select
                    value={item.vendor || ''}
                    onChange={(e) => {
                        const selected = vendors.find((d) => d.id === e.target.value);
                        updateItem(index, 'vendor', e.target.value);
                        updateItem(index, 'vendor_netsuite_internal_id', selected?.netsuite_internal_id || '');
                        console.log("Selected Vendor:", selected);
                      }}
                  label="Vendor"
                  sx={{
                    color: 'white',
                      '& .MuiSvgIcon-root': { color: 'white' }, // arrow color
                  }}
                >
                    <MenuItem value="">
                      <em>None</em>
                    </MenuItem>
                    {vendors.map((vendor) => (
                      <MenuItem key={vendor.id} value={vendor.id}>
                        {vendor.name}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>

              <Typography
                variant="h6"
                className="total-display bg-dark text-white"
                sx={{
                  flex: 1,
                  minWidth: { xs: '100%', md: 120 },
                  mt: { xs: 2, md: 0 },
                }}
              >
                Total: ${item.total_amount.toFixed(2)}
              </Typography>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    ))}
  </Box>
</div>


      {/* Form Actions */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mt: 4,
          pt: 2,
          borderTop: '1px solid #e0e0e0',
        }}
      >
        <Button
          variant="outlined"
          startIcon={<Cancel />}
          onClick={() => navigate('/employee/dashboard')}
          disabled={loading}
          sx={{ minWidth: 120, height: 48 }}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          variant="contained"
          size="large"
          startIcon={<Send />}
          disabled={loading}
          sx={{ minWidth: 120, height: 48, background: '#dc3545' }}
        >
          {loading ? 'Creating PR...' : 'Submit'}
        </Button>
      </Box>
    </form>
  </CardContent>
</Card>

        </div>
      </LocalizationProvider>
     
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
export default CreatePR;



