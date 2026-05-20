import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

export class ApprovalProcess extends Model {
  public id!: number;
  public role!: string;
  public min_amount!: number;
  public max_amount!: number;
  public approval_level!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

ApprovalProcess.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    role: { type: DataTypes.STRING, allowNull: false },
    min_amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    max_amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    approval_level: { type: DataTypes.INTEGER, allowNull: false },
     createdAt: {
      type: DataTypes.DATE,
      field: 'created_at',
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: 'updated_at',
      allowNull: false,
    },
  },
  { sequelize, tableName: 'approval_process', timestamps: true }
);