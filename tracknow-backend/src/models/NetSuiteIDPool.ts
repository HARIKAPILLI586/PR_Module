import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

/**
 * NetSuite ID Pool Model - Core of the Hybrid Architecture
 * 
 * This model manages pre-reserved NetSuite PR numbers to provide immediate
 * real NetSuite Job IDs to users while maintaining sync reliability.
 * 
 * Business Logic:
 * - IDs are reserved in blocks during off-peak hours
 * - Each ID can only be allocated once (thread-safe)
 * - Expired unused IDs are reclaimed for efficiency
 * - Emergency reservation triggers when pool runs low
 */

interface NetSuiteIDPoolAttributes {
  id: number;
  netsuiteJobId: string;           // Real NetSuite PR number (e.g., "PR-12345")
  isUsed: boolean;                 // Whether this ID has been allocated
  reservedAt: Date;                // When this ID was reserved from NetSuite
  allocatedAt?: Date;              // When this ID was given to a user
  expiresAt: Date;                 // When unused ID expires and can be reclaimed
  prId?: number;                   // Which PR this ID was assigned to
  sessionId?: string;              // Session that allocated this ID (for debugging)
  batchId: string;                 // Reservation batch identifier
  netsuiteSequenceNumber: number;  // Numeric part for sequence validation
  createdAt?: Date;
  updatedAt?: Date;
  status: 'AVAILABLE' | 'ALLOCATED' | 'EXPIRED' | 'INVALID';
}

interface NetSuiteIDPoolCreationAttributes 
  extends Optional<NetSuiteIDPoolAttributes, 'id' | 'allocatedAt' | 'prId' | 'sessionId'> {}

class NetSuiteIDPool extends Model<NetSuiteIDPoolAttributes, NetSuiteIDPoolCreationAttributes> 
  implements NetSuiteIDPoolAttributes {
  
  declare  id: number;
  declare  netsuiteJobId: string;
  declare  isUsed: boolean;
  declare  reservedAt: Date;
  declare  allocatedAt?: Date;
  declare  expiresAt: Date;
  declare  prId?: number;
  declare  sessionId?: string;
  declare  batchId: string;
  declare  netsuiteSequenceNumber: number;
  declare  createdAt?: Date;
  declare  updatedAt?: Date;
  declare  status: 'AVAILABLE' | 'ALLOCATED' | 'EXPIRED' | 'INVALID';

  /**
   * Checks if this ID is available for allocation
   */
  public get isAvailable(): boolean {
    return this.status === 'AVAILABLE' && !this.isUsed && new Date() < this.expiresAt;
  }

  /**
   * Marks this ID as allocated to a specific PR
   */
  public async allocateToPR(prId: number, sessionId: string): Promise<void> {
    this.isUsed = true;
    this.allocatedAt = new Date();
    this.prId = prId;
    this.sessionId = sessionId;
    this.status = 'ALLOCATED';
    await this.save();
  }

  /**
   * Returns allocation details for monitoring
   */
  public toAllocationJSON() {
    return {
      netsuiteJobId: this.netsuiteJobId,
      allocatedAt: this.allocatedAt,
      prId: this.prId,
      sessionId: this.sessionId,
      batchId: this.batchId
    };
  }
}

NetSuiteIDPool.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      field: 'id'
    },
    netsuiteJobId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'netsuite_job_id',
      unique: true,
      comment: 'Real NetSuite PR number (e.g., PR-12345)'
    },
    isUsed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      field: 'is_used',
      defaultValue: false,
      comment: 'Whether this ID has been allocated to a PR'
    },
    reservedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'reserved_at',
      defaultValue: DataTypes.NOW,
      comment: 'When this ID was reserved from NetSuite'
    },
    allocatedAt: {
      type: DataTypes.DATE,
      field: 'allocated_at',
      allowNull: true,
      comment: 'When this ID was allocated to a user'
    },
    expiresAt: {
      type: DataTypes.DATE,
      field: 'expires_at',
      allowNull: false,
      comment: 'When unused ID expires and can be reclaimed'
    },
    prId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'pr_id',
      references: {
        model: 'purchase_requisitions',
        key: 'id'
      },
      comment: 'Which PR this ID was assigned to'
    },
    sessionId: {
      type: DataTypes.STRING(100),
      field: 'session_id',
      allowNull: true,
      comment: 'Session that allocated this ID for debugging'
    },
    batchId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'batch_id',
      comment: 'Reservation batch identifier'
    },
    netsuiteSequenceNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'netsuite_sequence_number',
      comment: 'Numeric part for sequence validation'
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'created_at',
      allowNull: false
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: 'updated_at',
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('AVAILABLE', 'ALLOCATED', 'EXPIRED', 'INVALID'),
      allowNull: false,
      field: 'status',
      defaultValue: 'AVAILABLE',
      comment: 'Current status of this ID'
    }
  },
  {
    sequelize,
    tableName: 'netsuite_id_pool',
    indexes: [
      {
        unique: true,
        fields: ['netsuiteJobId']
      },
      {
        fields: ['isUsed', 'status']
      },
      {
        fields: ['expiresAt']
      },
      {
        fields: ['reservedAt']
      },
      {
        fields: ['batchId']
      },
      {
        fields: ['netsuiteSequenceNumber']
      }
    ]
  }
);

export default NetSuiteIDPool;
