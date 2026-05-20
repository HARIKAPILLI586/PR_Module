import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface PurchaseRequisitionLineAttributes {
  id: number;
  purchase_requisition_id: number;
  line_number: number;
  item_code: string;
  item_name: string;
  item_description?: string;
  account_code?: string;
  account_name?: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  location?: string;
  created_at?: Date;
  updated_at?: Date;
  item_netsuite_internal_id?: string;
  vendor_netsuite_internal_id?: string;
  subsidiary_netsuite_internal_id?: string;
  location_netsuite_internal_id?: string;
  department_netsuite_internal_id?: string;
}

interface PurchaseRequisitionLineCreationAttributes
  extends Optional<PurchaseRequisitionLineAttributes, 'id' | 'item_description' | 'account_code' | 'account_name' | 'location' | 'created_at' | 'updated_at'> {}

class PurchaseRequisitionLine
  extends Model<PurchaseRequisitionLineAttributes, PurchaseRequisitionLineCreationAttributes>
  implements PurchaseRequisitionLineAttributes
{
  public id!: number;
  public purchase_requisition_id!: number;
  public line_number!: number;
  public item_code!: string;
  public item_name!: string;
  public item_description?: string;
  public account_code?: string;
  public account_name?: string;
  public quantity!: number;
  public unit_price!: number;
  public total_amount!: number;
  public location?: string;
  public created_at?: Date;
  public updated_at?: Date;
  public item_netsuite_internal_id?: string;
  public vendor_netsuite_internal_id?: string;
  public subsidiary_netsuite_internal_id?: string;
  public location_netsuite_internal_id?: string;  
  public department_netsuite_internal_id?: string;
}

PurchaseRequisitionLine.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    purchase_requisition_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'purchase_requisitions',
        key: 'id',
      },
    },
    line_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    item_code: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    item_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    item_description: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    account_code: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    account_name: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    item_netsuite_internal_id: { 
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    vendor_netsuite_internal_id: { 
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    subsidiary_netsuite_internal_id: { 
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    location_netsuite_internal_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    department_netsuite_internal_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 1,
    },
    unit_price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    total_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    location: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'purchase_requisitions_lines',
    timestamps: false, // Set to true if you want Sequelize to manage createdAt/updatedAt
  }
);

export default PurchaseRequisitionLine;