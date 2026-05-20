import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

/**
 * User Model - Represents employees and approvers in the TrackNow system
 * 
 * This model is designed to be compatible with NetSuite Employee records
 * and supports the role-based access control required by the frontend.
 * 
 * NetSuite Integration Mapping:
 * - employeeId maps to NetSuite Employee internal ID
 * - email maps to NetSuite Employee email field
 * - departmentId maps to NetSuite Employee department internal ID
 * - subsidiaryId maps to NetSuite Employee subsidiary
 * 
 * Role-Based Access Control:
 * - EMPLOYEE: Can create and view own PRs
 * - APPROVER: Can approve PRs + employee permissions
 * - ADMIN: Full system access + approver permissions
 */

interface UserAttributes {
  id: number;
  employeeId: string;          // NetSuite Employee internal ID (e.g., "123")
  email: string;               // Primary authentication identifier
  firstName: string;           // NetSuite Employee firstname
  lastName: string;            // NetSuite Employee lastname
  department: string;  
  name:string;        // NetSuite Employee department name
  departmentId: number;        // NetSuite Employee department internal ID
  role:  'EMPLOYEE' | 'Department Head' | 'BUYER' | 'Financial Manager' | 'CFO' | 'CEO' ;// Application-specific roles
  isActive: boolean;           // Maps to NetSuite Employee active status
  isApprover?: boolean;
  managerId?: number;          // For approval hierarchy (NetSuite supervisor)
  subsidiaryId?: number;       // NetSuite subsidiary for multi-company setups
  subsidiaryName?: string;     // Subsidiary display name
  locationId?: number;         // NetSuite location for location-based approvals
  locationName?: string;       // Location display name
  
  // Authentication and Security
  passwordHash?: string;       // For local authentication (if not using SSO)
  lastLoginAt?: Date;          // Track user activity
  loginAttempts?: number;      // For account security
  lockedAt?: Date | null;             // Account lockout timestamp
  
  // User Preferences
  timezone: string;            // User's timezone preference
  currency: string;            // Default currency preference
  notifications: boolean;      // Email notification preference
  
  // Audit Trail
  createdAt: Date;
  updatedAt: Date;
  createdBy?: number;          // Who created this user record
  lastModifiedBy?: number;     // Who last updated this user
}

interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public employeeId!: string;
  public email!: string;
  public firstName!: string;
  public lastName!: string;
  public name!:string;  
  public department!: string;
  public departmentId!: number;
  public role!: 'EMPLOYEE' |'Department Head' | 'BUYER' | 'Financial Manager' | 'CFO' | 'CEO' ;
  public isActive!: boolean;
   public isApprover!: boolean ;
  public managerId?: number;
  public subsidiaryId?: number;
  public subsidiaryName?: string;
  public locationId?: number;
  public locationName?: string;
  
  public passwordHash?: string;
  public lastLoginAt?: Date;
  public loginAttempts?: number;
  public lockedAt?: Date | null;
  
  public timezone!: string;
  public currency!: string;
  public notifications!: boolean;

  // Sequelize timestamps
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public createdBy?: number;
  public lastModifiedBy?: number;

  /**
   * Business Logic Methods
   */

  /**
   * Returns the full name of the user
   * Used throughout the application for display purposes
   */
  public get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  /**
   * Checks if user has approval permissions
   * Used by the frontend to show/hide approval features
   */
  public get canApprove(): boolean {
    return this.role !== 'EMPLOYEE' ;
  }

  /**
   * Checks if user has administrative permissions
   * Used for system administration features
   */
  public get isAdmin(): boolean {
    return this.role === 'Department Head';
  }

  /**
   * Checks if user account is locked due to failed login attempts
   */
  public get isLocked(): boolean {
    return !!this.lockedAt && new Date() < new Date(this.lockedAt.getTime() + (30 * 60 * 1000)); // 30 min lockout
  }

  /**
   * Gets user's display identifier (email or employee ID)
   */
  public get displayIdentifier(): string {
    return this.email || this.employeeId;
  }

  /**
   * Returns user data safe for frontend consumption
   * Excludes sensitive information like password hashes
   */
  public toSafeJSON() {
    return {
      id: this.id,
      employeeId: this.employeeId,
      email: this.email,
      fullName: this.fullName,
      firstName: this.firstName,
      lastName: this.lastName,
      name:this.name,
      department: this.department,
      role: this.role,
      isApprover:this.isApprover,
      canApprove: this.canApprove,
      isAdmin: this.isAdmin,
      subsidiary: this.subsidiaryName,
      location: this.locationName,
      timezone: this.timezone,
      currency: this.currency,
      notifications: this.notifications,
      lastLoginAt: this.lastLoginAt
    };
  }

  /**
   * Returns data formatted for NetSuite API calls
   */
  public toNetSuiteFormat() {
    return {
      internalId: this.employeeId,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      name:this.name,
      department: this.departmentId,
      subsidiary: this.subsidiaryId,
      location: this.locationId,
      isActive: this.isActive,
      isApprover:this.isApprover,
    };
  }

  /**
   * Updates last login timestamp
   * Called during authentication
   */
  public async recordLogin(): Promise<void> {
    this.lastLoginAt = new Date();
    this.loginAttempts = 0; // Reset failed attempts on successful login
    this.lockedAt = null;   // Clear any lockout
    await this.save();
  }

  /**
   * Records failed login attempt
   * Used for security and account lockout
   */
  public async recordFailedLogin(): Promise<void> {
    this.loginAttempts = (this.loginAttempts || 0) + 1;
    
    // Lock account after 5 failed attempts
    if (this.loginAttempts >= 5) {
      this.lockedAt = new Date();
    }
    
    await this.save();
  }
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      field: 'id',
      primaryKey: true,
    },
    employeeId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'employee_id',
      unique: true,
      comment: 'NetSuite Employee internal ID'
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'email',
      unique: true,
      validate: {
        isEmail: true
      },
      comment: 'Primary login identifier and contact email'
    },
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'first_name',
      comment: 'Employee first name from NetSuite'
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'name',
      comment: 'Employee full name from NetSuite'
    },
    lastName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'last_name',
      comment: 'Employee last name from NetSuite'
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'department',
      comment: 'Department name for display and filtering'
    },
    departmentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'department_id',
      comment: 'NetSuite department internal ID'
    },
    role: {
      type: DataTypes.ENUM('EMPLOYEE','Department Head','BUYER','Financial Manager','CFO','CEO'),
      allowNull: false,
      field: 'role',
      defaultValue: 'BUYER',
      comment: 'Application role determining permissions'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      field: 'is_active',
      defaultValue: true,
      comment: 'Whether user account is active'
    },
    isApprover: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      field: 'is_approver',
      defaultValue: false,
      comment: 'Whether user account is approver'
    },
    managerId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'manager_id',
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'Manager for approval hierarchy'
    },
    subsidiaryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'subsidiary_id',
      comment: 'NetSuite subsidiary internal ID'
    },
    subsidiaryName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'subsidiary_name',
      comment: 'Subsidiary name for display'
    },
    locationId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'location_id',
      comment: 'NetSuite location internal ID'
    },
    locationName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'location_name',
      comment: 'Location name for display'
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'password_hash',
      comment: 'Hashed password for local authentication'
    },
    lastLoginAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'last_login_at',
      comment: 'Last successful login timestamp'
    },
    loginAttempts: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      field: 'login_attempts',
      comment: 'Failed login attempts for security'
    },
    lockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'locked_at',
      comment: 'Account lockout timestamp'
    },
    timezone: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'timezone',
      defaultValue: 'America/New_York',
      comment: 'User timezone preference'
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      field: 'currency',
      defaultValue: 'USD',
      comment: 'Default currency preference'
    },
    notifications: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      field: 'notifications',
      defaultValue: true,
      comment: 'Email notification preference'
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'created_at',
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'updated_at',
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'created_by',
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'Who created this user record'
    },
    lastModifiedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'last_modified_by',
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'Who last modified this user'
    }
  },
  {
    sequelize,
    tableName: 'users',
    indexes: [
      {
        unique: true,
        fields: ['employeeId']
      },
      {
        unique: true,
        fields: ['email']
      },
      {
        fields: ['departmentId']
      },
      {
        fields: ['role']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['subsidiaryId']
      },
      {
        fields: ['managerId']
      }
    ]
  }
);

export default User;
