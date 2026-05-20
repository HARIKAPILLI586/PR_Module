import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface VendorAttributes {
  id: number;
  netsuite_internal_id?: string;
  name: string;
  email?: string;
  phone?: string;
  created_at?: Date;
  updated_at?: Date;
}

interface VendorCreationAttributes extends Optional<VendorAttributes, 'id' | 'netsuite_internal_id' | 'email' | 'phone' | 'created_at' | 'updated_at'> {}

class Vendor extends Model<VendorAttributes, VendorCreationAttributes> implements VendorAttributes {
  public id!: number;
  public netsuite_internal_id?: string;
  public name!: string;
  public email?: string;
  public phone?: string;
  public created_at?: Date;
  public updated_at?: Date;
}

Vendor.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    netsuite_internal_id: { type: DataTypes.STRING(50), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: true },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  { sequelize, tableName: 'vendor', timestamps: false }
);

export default Vendor;