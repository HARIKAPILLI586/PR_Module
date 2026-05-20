import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import User from './User';
import  PurchaseRequisitionLines  from './PurchaseRequisitionLines';
//import NetSuiteIDPool from './NetSuiteIDPool';

/**
 * Enhanced Purchase Requisition Model for Hybrid Architecture
 * 
 * Key Innovation: Every PR gets a real NetSuite Job ID immediately upon creation,
 * providing instant CEO-level visibility while maintaining reliability.
 * 
 * Hybrid Flow:
 * 1. User creates PR → Get pre-reserved NetSuite ID → Immediate response with real Job ID
 * 2. Background sync uses the pre-assigned ID → NetSuite accepts it
 * 3. CEO sees real NetSuite tracking number from moment of creation
 */

interface PurchaseRequisitionAttributes {
  id: number;
  prNumber: string;                    // Our internal PR number
  netsuiteJobId: string;               // REAL pre-reserved NetSuite ID (e.g., "PR-12345")
  netsuiteInternalId?: string;         // NetSuite's internal ID after successful sync
  netsuiteDocNumber?:string;
  // Employee Information (from authenticated user)
  employeeId: number;                  // References users.id
  employeeNetsuiteId: string;          // NetSuite Employee internal ID
  employeeName: string;                // Full name for display
  employeeEmail: string;               // For notifications
  department: string;                  // Employee department
  
  // PR Content (user-provided data)
  prTitle: string;                     // Brief description
  businessJustification: string;       // Detailed justification
  requestedDate: Date;                 // When items are needed
  totalAmount: number;                 // Sum of all line items
  currency: string;                    // Currency code
  
  // Workflow Status (reflects NetSuite + local state)
  status: 'DRAFT' | 'PENDING_SYNC' | 'SYNCING' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  localStatus: 'CREATED' | 'PROCESSING' | 'CONFIRMED' | 'FAILED';  // Local processing status
  
  // Approval Information
  approvalLevel?:number;
  approverId?: number;
  approverName?: string;
  approvalDate?: Date;
  approvalComments?: string;
  nextApprover?:string;
  approvers?:string[];
  // NetSuite Integration Fields
  subsidiaryId: number;
  subsidiaryName: string;
  locationId?: number;
  locationName?: string;
  
  // Hybrid Architecture Tracking        // References netsuite_id_pool.id
  syncStatus: 'PENDING' | 'SYNCING' | 'SYNCED' | 'ERROR' | 'RETRY';
  syncAttempts: number;                // Number of sync attempts
  lastSyncAt?: Date;
  syncError?: string;
  queueMessageId?: string;             // AWS SQS message ID
  
  // User Experience Fields
  userVisibleStatus: string;           // What the user sees on screen
  progressPercentage: number;    
  
   rejectionDate?: Date;
   rejectionComments?: string;
   rejectNotes?: string;
  
  // Audit Trail
  createdAt: Date;
  updatedAt: Date;
  createdBy: number;
  lastModifiedBy?: number;
  
}



interface PurchaseRequisitionCreationAttributes 
  extends Optional<PurchaseRequisitionAttributes, 'id' | 'netsuiteInternalId' | 'createdAt' | 'updatedAt'> {}

class PurchaseRequisition extends Model<PurchaseRequisitionAttributes, PurchaseRequisitionCreationAttributes> 
  implements PurchaseRequisitionAttributes {
  
  public id!: number;
  public prNumber!: string;
  public netsuiteJobId!: string;       // KEY: Real NetSuite ID from creation
  public netsuiteInternalId?: string;
  public netsuiteDocNumber?: string;
  
  public employeeId!: number;
  public employeeNetsuiteId!: string;
  public employeeName!: string;
  public employeeEmail!: string;
  public department!: string;
  
  public prTitle!: string;
  public businessJustification!: string;
  public requestedDate!: Date;
  public totalAmount!: number;
  public currency!: string;
  
  public status!: 'DRAFT' | 'PENDING_SYNC' | 'SYNCING' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  public localStatus!: 'CREATED' | 'PROCESSING' | 'CONFIRMED' | 'FAILED';
  public approvalLevel!:number;
  public approverId?: number;
  public approverName?: string;
  public approvalDate?: Date;
  public approvalComments?: string;
  public nextApprover!:string;
  public approvers?:string[];

  public subsidiaryId!: number;
  public subsidiaryName!: string;
  public locationId?: number;
  public locationName?: string;
  
  public syncStatus!: 'PENDING' | 'SYNCING' | 'SYNCED' | 'ERROR' | 'RETRY';
  public syncAttempts!: number;
  public lastSyncAt?: Date;
  public syncError?: string;
  public queueMessageId?: string;
  
  public userVisibleStatus!: string;
  public progressPercentage!: number;
  
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public createdBy!: number;
  public lastModifiedBy?: number;
  public lines?: PurchaseRequisitionLines[];

  /**
   * Business Logic Methods for Hybrid Architecture
   */
  
  public get hasRealNetSuiteID(): boolean {
    return !!this.netsuiteJobId && this.netsuiteJobId.startsWith('PR-');
  }
  
  public get isFullySynced(): boolean {
    return this.syncStatus === 'SYNCED' && !!this.netsuiteInternalId;
  }
  
  public get needsRetry(): boolean {
    return this.syncStatus === 'ERROR' && this.syncAttempts < 3;
  }
  
  public get ceoVisibleStatus(): string {
    if (this.hasRealNetSuiteID && this.isFullySynced) {
      return `Confirmed in NetSuite (${this.netsuiteJobId})`;
    } else if (this.hasRealNetSuiteID) {
      return `Processing in NetSuite (${this.netsuiteJobId})`;
    } else {
      return 'Creating...';
    }
  }
  
  /**
   * Updates progress for real-time UI feedback
   */
  public async updateProgress(status: string, percentage: number): Promise<void> {
    this.userVisibleStatus = status;
    this.progressPercentage = percentage;
    await this.save();
    
    // Trigger real-time notification to frontend
    await this.notifyProgressUpdate();
  }
  
  private async notifyProgressUpdate(): Promise<void> {
    // Implementation for WebSocket/SSE notification
    // This will update the user's screen in real-time
  }
  
  /**
   * Formats for immediate CEO response
   */
  public toCEOResponseJSON() {
    return {
      success: true,
      prId: this.id,
      netsuiteJobId: this.netsuiteJobId,  // REAL NetSuite ID immediately
      message: `PR created successfully with NetSuite Job ID: ${this.netsuiteJobId}`,
      status: this.ceoVisibleStatus,
      trackingUrl: `https://your-netsuite.com/app/accounting/transactions/purchreq.nl?id=${this.netsuiteJobId}`,
      createdAt: this.createdAt
    };
  }
  
  /**
   * NetSuite sync payload with pre-assigned ID
   */
  public toNetSuiteSyncPayload() {
    return {
      recordtype: 'purchaserequisition',
      externalId: this.netsuiteJobId,    // Use pre-reserved ID
      fields: {
        tranid: this.netsuiteJobId,      // NetSuite PR number
        employee: this.employeeNetsuiteId,
        memo: this.prTitle,
        trandate: this.requestedDate.toISOString().split('T')[0],
        subsidiary: this.subsidiaryId,
        location: this.locationId,
        custbody_business_justification: this.businessJustification,
        custbody_total_amount: this.totalAmount.toString(),
        currency: this.currency
      }
    };
  }
}

export interface PurchaseRequisitionInstance
  extends Model<PurchaseRequisitionAttributes, PurchaseRequisitionCreationAttributes>,
          PurchaseRequisitionAttributes {
  lines?: PurchaseRequisitionLines[];
}
PurchaseRequisition.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    prNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'pr_number',
      unique: true,
      comment: 'Internal PR number'
    },
    netsuiteJobId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'netsuite_job_id',
      unique: true,
      comment: 'Real pre-reserved NetSuite PR ID'
    },
    netsuiteInternalId: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'netsuite_internal_id',
      unique: true,
      comment: 'NetSuite internal ID after sync'
    },
     netsuiteDocNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'netsuite_doc_number',
      unique: true,
      comment: 'NetSuite internal ID after sync'
    },
    rejectNotes: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'reject_notes',
      unique: true,
      comment: 'NetSuite internal ID after sync'
    },
    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'employee_id',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    employeeNetsuiteId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'employee_netsuite_id',
      comment: 'NetSuite Employee ID'
    },
    employeeName: {
      type: DataTypes.STRING(200),
      field: 'employee_name',
      allowNull: false
    },
    employeeEmail: {
      type: DataTypes.STRING(255),
      field: 'employee_email',
      allowNull: false
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    prTitle: {
      type: DataTypes.STRING(500),
      field: 'pr_title',
      allowNull: false
    },
    businessJustification: {
      type: DataTypes.TEXT,
      field: 'business_justification',
      allowNull: false
    },
    requestedDate: {
      type: DataTypes.DATE,
      field: 'requested_date',
      allowNull: false
    },
    totalAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      field: 'total_amount',
      defaultValue: 0.00
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'USD'
    },
    status: {
      type: DataTypes.ENUM('DRAFT', 'PENDING_SYNC', 'SYNCING', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED'),
      allowNull: false,
      defaultValue: 'DRAFT'
    },
    localStatus: {
      type: DataTypes.ENUM('CREATED', 'PROCESSING', 'CONFIRMED', 'FAILED'),
      allowNull: false,
      field: 'local_status',
      defaultValue: 'CREATED'
    },
    approvalLevel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'approval_level',
      defaultValue: 1
    },
    approverId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'approver_id',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    approverName: {
      type: DataTypes.STRING(200),
      field: 'approver_name',
      allowNull: true
    },
    approvalDate: {
      type: DataTypes.DATE,
      field: 'approval_date',
      allowNull: true
    },
    approvalComments: {
      type: DataTypes.TEXT,
      field: 'approval_comments',
      allowNull: true
    },
    nextApprover: {
      type: DataTypes.TEXT,
      field: 'next_approver',
      allowNull: true
    },
approvers: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      field: 'approvers',
      allowNull: true
    },
    subsidiaryId: {
      type: DataTypes.INTEGER,
      field: 'subsidiary_id',
      allowNull: false
    },
    subsidiaryName: {
      type: DataTypes.STRING(100),
      field: 'subsidiary_name',
      allowNull: false
    },
    locationId: {
      type: DataTypes.INTEGER,
      field: 'location_id',
      allowNull: true
    },
    locationName: {
      type: DataTypes.STRING(100),
      field: 'location_name',
      allowNull: true
    },
    syncStatus: {
      type: DataTypes.ENUM('PENDING', 'SYNCING', 'SYNCED', 'ERROR', 'RETRY'),
      field: 'sync_status',
      allowNull: false,
      defaultValue: 'PENDING'
    },
    syncAttempts: {
      type: DataTypes.INTEGER,
      field: 'sync_attempts',
      allowNull: false,
      defaultValue: 0
    },
    lastSyncAt: {
      type: DataTypes.DATE,
      field: 'last_sync_at',
      allowNull: true
    },
    syncError: {
      type: DataTypes.TEXT,
      field: 'sync_error',
      allowNull: true
    },
    queueMessageId: {
      type: DataTypes.STRING(100),
      field: 'queue_message_id',
      allowNull: true
    },
    userVisibleStatus: {
      type: DataTypes.STRING(200),
      allowNull: false,
      field: 'user_visible_status',
      defaultValue: 'Creating...'
    },
    progressPercentage: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'progress_percentage',
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100
      }
    },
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
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'created_by',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    lastModifiedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'last_modified_by',
      references: {
        model: 'users',
        key: 'id'
      }
    }
  },
  {
    sequelize,
    tableName: 'purchase_requisitions',
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['prNumber']
      },
      {
        unique: true,
        fields: ['netsuiteJobId']
      },
      {
        fields: ['employeeId']
      },
      {
        fields: ['status']
      },
      {
        fields: ['syncStatus']
      },
      {
        fields: ['createdAt']
      }
    ]
  }
);

export default PurchaseRequisition;
