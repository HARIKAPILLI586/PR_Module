// src/models/items.ts
import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

class Item extends Model {}

Item.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  item_code: DataTypes.STRING,
  item_name: DataTypes.STRING,
  item_description: DataTypes.STRING,
  //category: DataTypes.STRING,
  unit_price: DataTypes.DECIMAL,
  //is_active: DataTypes.BOOLEAN,
  created_at: DataTypes.DATE,
  updated_at: DataTypes.DATE,
  netsuite_internal_id: DataTypes.STRING,
}, {
  sequelize,
  tableName: 'items',
  timestamps: false,
});

export default Item;