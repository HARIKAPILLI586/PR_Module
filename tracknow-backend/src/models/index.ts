import sequelize from '../config/database';
import User from './User';
import NetSuiteIDPool from './NetSuiteIDPool';
import PurchaseRequisition from './PurchaseRequisition';
import PurchaseRequisitionLines from './PurchaseRequisitionLines';

/**
 * Model Relationships for TrackNow PR System
 * 
 * This file defines the relationships between all our database models
 * and ensures proper foreign key constraints and associations.
 */

// User relationships
User.hasMany(PurchaseRequisition, {
  foreignKey: 'employeeId',
  as: 'createdPRs'
});

User.hasMany(PurchaseRequisition, {
  foreignKey: 'approverId',
  as: 'approvedPRs'
});

// Purchase Requisition relationships
PurchaseRequisition.belongsTo(User, {
  foreignKey: 'employeeId',
  as: 'employee'
});

PurchaseRequisition.belongsTo(User, {
  foreignKey: 'approverId',
  as: 'approver'
});

PurchaseRequisition.hasMany(PurchaseRequisitionLines, {
  as: 'lines',
  foreignKey: 'purchase_requisition_id',
});
PurchaseRequisitionLines.belongsTo(PurchaseRequisition, {
  foreignKey: 'purchase_requisition_id',
});

// Export all models and the sequelize instance
export {
  sequelize,
  User,
  NetSuiteIDPool,
  PurchaseRequisition,
  PurchaseRequisitionLines
};

export default sequelize;
