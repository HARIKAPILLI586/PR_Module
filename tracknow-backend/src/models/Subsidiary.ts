import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface SubsidiaryAttributes {
  id: number;
  name: string;
  country: string;
  currency?: string;
  state?: string;
  parent_subsidiary_id?: number;
  netsuite_internal_id?: string;
  created_at?: Date;
  updated_at?: Date;
}

interface SubsidiaryCreationAttributes extends Optional<
  SubsidiaryAttributes,
  'id' | 'currency' | 'state' | 'parent_subsidiary_id' | 'created_at' | 'updated_at'
> {}

class Subsidiary extends Model<SubsidiaryAttributes, SubsidiaryCreationAttributes> implements SubsidiaryAttributes {
  public id!: number;
  public name!: string;
  public country!: string;
  public currency?: string;
  public state?: string;
  public parent_subsidiary_id?: number;
  public netsuite_internal_id?: string;
  public created_at?: Date;
  public updated_at?: Date;
}

Subsidiary.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    country: { type: DataTypes.STRING(50), allowNull: false },
    currency: { type: DataTypes.STRING(3), allowNull: true, defaultValue: 'USD' },
    state: { type: DataTypes.STRING(50), allowNull: true },
    parent_subsidiary_id: { type: DataTypes.INTEGER, allowNull: true },
    netsuite_internal_id: { type: DataTypes.STRING(50), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  { sequelize, tableName: 'subsidiary', timestamps: false }
);

export default Subsidiary;