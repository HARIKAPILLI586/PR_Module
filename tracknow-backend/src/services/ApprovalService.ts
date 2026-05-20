import PurchaseRequisition  from '../models/PurchaseRequisition';
import { ApprovalProcess } from '../models/ApprovalProcess';
import { Op } from 'sequelize';

export const getPendingPRsForApprover = async (approverRole: string, department?: string) => {
  // 1. Get the approval process row for the approver's role
  const approval = await ApprovalProcess.findOne({ where: { role: approverRole } });
  if (!approval) throw new Error('Approval process not defined for role');

  // 2. Fetch purchase requisitions in the approval range
  const whereClause: any = {
    status: 'PENDING_APPROVAL',
    total_amount: { [Op.gte]: approval.min_amount, [Op.lte]: approval.max_amount }
  };

  if (department) {
    whereClause.department = department;
  }

  const pendingPRs = await PurchaseRequisition.findAll({ where: whereClause, order: [['created_at', 'DESC']] });
  return pendingPRs;
};