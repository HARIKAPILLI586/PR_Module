import { Router } from 'express';
import { getDepartments, getDepartmentById } from '../services/DepartmentService';

const router = Router();

router.get('/', async (req, res) => {
  const departments = await getDepartments();
  res.json(departments);
});

router.get('/:id', async (req, res) => {
  const department = await getDepartmentById(Number(req.params.id));
  if (department) {
    res.json(department);
  } else {
    res.status(404).json({ message: 'Department not found' });
  }
});

export default router;