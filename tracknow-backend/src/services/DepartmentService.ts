import Department from '../models/Department';

export async function getDepartments() {
  return Department.findAll();
}

export async function getDepartmentById(id: number) {
  return Department.findByPk(id);
}