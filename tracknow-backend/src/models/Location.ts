import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface LocationAttributes {
  id: number;
  internal_id?: string;
  name: string;
  phone?: string;
  city?: string;
  state_province?: string;
  country?: string;
  netsuite_internal_id?: string;
  created_at?: Date;
  updated_at?: Date;
}

interface LocationCreationAttributes extends Optional<
  LocationAttributes,
  'id' | 'internal_id' | 'phone' | 'city' | 'state_province' | 'country' | 'netsuite_internal_id' | 'created_at' | 'updated_at'
> {}

class Location extends Model<LocationAttributes, LocationCreationAttributes> implements LocationAttributes {
  public id!: number;
  public internal_id?: string;
  public name!: string;
  public phone?: string;
  public city?: string;
  public state_province?: string;
  public country?: string;
  public netsuite_internal_id?: string;
  public created_at?: Date;
  public updated_at?: Date;
}

Location.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    internal_id: { type: DataTypes.STRING(50), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    phone: { type: DataTypes.STRING(20), allowNull: true },
    city: { type: DataTypes.STRING(100), allowNull: true },
    state_province: { type: DataTypes.STRING(100), allowNull: true },
    country: { type: DataTypes.STRING(100), allowNull: true },
    netsuite_internal_id: { type: DataTypes.STRING(50), allowNull: true },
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
  { sequelize, tableName: 'location', timestamps: false }
);

export default Location;