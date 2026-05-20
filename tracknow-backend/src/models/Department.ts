import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

class Department extends Model {}

Department.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    netsuite_internal_id: { type: DataTypes.STRING(50) },
    department_head_id: { type: DataTypes.INTEGER, allowNull: false },
    buyer_id: { type: DataTypes.INTEGER },
    subsidiary_id: { type: DataTypes.INTEGER, allowNull: false },
    parent_department_id: { type: DataTypes.INTEGER },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: 'Department',
    tableName: 'departments',
    timestamps: false,
  }
);

export default Department;

