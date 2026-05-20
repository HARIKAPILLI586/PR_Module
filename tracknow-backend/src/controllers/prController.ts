import { Request, Response } from 'express';
import { PurchaseRequisition, User,PurchaseRequisitionLines } from '../models';
import {ApprovalProcess} from '../models/ApprovalProcess';
import { PurchaseRequisitionInstance } from '../models/PurchaseRequisition';
import { idPoolManager } from '../services/IDPoolManager';
import logger from '../utils/logger';
import { Op,literal  } from 'sequelize';
import sequelize from '../config/database';
import Item from '../models/items';
import Vendor from '../models/Vendor'; 
import { sendPRToNetSuite } from '../netsuite/netsuiteService';

const normalizeApprovalRole = (role?: string): string | undefined => {
  if (!role) {
    return undefined;
  }

  const canonicalRoleMap: Record<string, string> = {
    DEPARTMENT_HEAD: 'Department Head',
    DEPARTMENTHEAD: 'Department Head',
    BUYER: 'BUYER',
    FINANCIAL_MANAGER: 'Financial Manager',
    CFO: 'CFO',
    CEO: 'CEO',
    EMPLOYEE: 'EMPLOYEE'
  };

  return canonicalRoleMap[role.toUpperCase().replace(/\s+/g, '_')] || role;
};

/**
 * Purchase Requisition Controller
 * 
 * Implements the Hybrid NetSuite ID Architecture:
 * - Immediate real NetSuite Job IDs for users
 * - Background sync with NetSuite
 * - Real-time progress updates
 */

interface CreatePRRequest {
  // Frontend fields
  purpose: string;
  requiredDate: string;
  totalAmount: number;
  items?: any[];
  employeeId?: string;
  employeeName?: string;
  department?: string;
  approvalLevel?:number;
  nextApprover?:string;
  approvers?:string[];
  location?: string;
  subsidiary?: string;
  // Legacy fields (optional)
  title?: string;
  businessJustification?: string;
  requestedDate?: string;
  currency?: string;
}

interface PurchaseRequisitionWithLines extends PurchaseRequisition {
  lines?: PurchaseRequisitionLines[];
}

export class PRController {

  /**
   * Create Purchase Requisition with REAL NetSuite Job ID
   * POST /api/v1/pr/create
   * 
   * This is the CORE of your hybrid architecture!
   */
  public static async createPR(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      const sessionId = `session_${Date.now()}_${userId}`;
      
      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const prData: CreatePRRequest = req.body;
       const items = prData.items || [];            

      // Input validation - support both frontend and legacy formats
      const title = prData.title || prData.purpose;
      const businessJustification = prData.businessJustification || prData.purpose;
      const requestedDate = prData.requestedDate || prData.requiredDate;
      
      if (!title || !businessJustification || !requestedDate) {
        res.status(400).json({
          success: false,
          message: 'Purpose and required date are required'
        });
        return;
      }

      logger.info('PR creation started', {
        userId,
        sessionId,
        title: prData.title
      });

      // User information is available from auth middleware (req.user)

      // SIMPLIFIED: Generate a mock NetSuite Job ID for now
      const timestamp = Date.now();
      const netsuiteJobId = `PR-${timestamp.toString().slice(-6)}`;
      //const idPoolRecordId = 1; // Mock ID for now
      
      logger.info('Mock NetSuite Job ID generated', {
        userId,
        sessionId,
        netsuiteJobId
      });
      let nextApprover: string = '';
      const user = await User.findOne({
        where: {
          role: 'Department Head',
          department: prData.department
        },
        attributes:['name'],
        raw: true
      });
      logger.info('Next approver fetched', { user });
        
      if (user) {
        nextApprover = user.name; // user is { name: string }
      }

      // Generate internal PR number
      const prNumber = `PR-${Date.now()}-${userId}`;
      // Create PR with real NetSuite Job ID
      await sequelize.transaction(async (t) => {
        const newPR = await PurchaseRequisition.create({                        
          prNumber: prNumber,
          netsuiteJobId: netsuiteJobId,  // REAL NetSuite ID from pool
          
          // Employee information - use auth data and form data
          employeeId: req.user?.userId ?? 0,
          employeeNetsuiteId: req.user?.employeeId ?? '',
          employeeName: prData.employeeName || 'Unknown',
          employeeEmail: req.user?.email ?? '',
          department: prData.department || 'Unknown',
          
          // PR content
          prTitle: title,
          businessJustification: businessJustification,
          requestedDate: new Date(requestedDate),
          totalAmount: prData.totalAmount || 0,
          currency: prData.currency || 'USD',
          
          // Status
          status: 'DRAFT', // Changed to PENDING_APPROVAL for approval workflow
          localStatus: 'CREATED',
          
          // NetSuite integration
          subsidiaryId: 1, // Default for now
          subsidiaryName: prData.subsidiary || 'Main Company',
          locationId: 1, // Default for now
          locationName: prData.location || 'Default Location',
          
          // Hybrid architecture tracking
          syncStatus: 'PENDING',
          syncAttempts: 0,
          
          // User experience
          userVisibleStatus: `Processing in NetSuite (${netsuiteJobId})`,
          progressPercentage: 25,
          approvalLevel:0,
          nextApprover:nextApprover,
          // Audit
          createdBy: req.user?.userId?? 0
        },{ fields: [
          'prNumber', 'netsuiteJobId', 'employeeId', 'employeeNetsuiteId', 'employeeName',
          'employeeEmail', 'department', 'prTitle', 'businessJustification', 'requestedDate',
          'totalAmount', 'currency', 'status', 'localStatus', 'subsidiaryId', 'subsidiaryName',
          'locationId', 'locationName', 'syncStatus', 'syncAttempts', 'userVisibleStatus',
          'progressPercentage', 'approvalLevel', 'nextApprover' ,'createdBy'
        ],
        transaction: t});
        // 2. Insert PR lines
      if (items && items.length > 0) {
        for (const [index, line] of items.entries()) {
          await PurchaseRequisitionLines.create({
            ...line,
            purchase_requisition_id: newPR.id,
            line_number: line.line_number || index + 1, // fallback if not provided
            item_name: line.item_name,
            item_description: line.item_description,
            item_code : 'ABCD',
            //account_code: line.account_code,
            //account_name: line.account_name,
            quantity: line.quantity,
            unit_price: line.unit_price,
            vendor : line.vendor,
            total_amount: line.total_amount,
            item_netsuite_internal_id: line.item_netsuite_internal_id, 
            vendor_netsuite_internal_id: line.vendor_netsuite_internal_id,
            subsidiary_netsuite_internal_id: line.subsidiary_netsuite_internal_id,
            location_netsuite_internal_id: line.location_netsuite_internal_id,
            department_netsuite_internal_id: line.department_netsuite_internal_id,
            //location: line.location
          }, { transaction: t });
        }
      }

        logger.info('PR created successfully', {
          prId: newPR.id,
          prNumber: newPR.prNumber,
          netsuiteJobId: newPR.netsuiteJobId,
          userId: req.user?.userId,
          nextApprover: nextApprover,
          approvalLevel: newPR.approvalLevel
        });

        
      // TODO: Queue for background NetSuite sync
      // await queueManager.queueNetSuiteSync(newPR.id);

      // Return immediate response with REAL NetSuite Job ID
      const response = {
        success: true,
        message: `PR created successfully with NetSuite Job ID: ${netsuiteJobId}`,
        pr: {
          id: newPR.id,
          prNumber: newPR.prNumber,
          netsuiteJobId: newPR.netsuiteJobId,  // CEO sees this immediately!
          title: newPR.prTitle,
          status: newPR.status,
          userVisibleStatus: newPR.userVisibleStatus,
          progressPercentage: newPR.progressPercentage,
          totalAmount: newPR.totalAmount,
          currency: newPR.currency,
          createdAt: newPR.createdAt
        }
      };

      res.status(201).json(response);

      });
      // Update ID pool record with PR assignment
     /* await NetSuiteIDPool.update(
        { prId: newPR.id ,isUsed: true,
          status: 'ALLOCATED',
          allocatedAt: new Date(),},
        { where: { id: idPoolRecord.id } }
      );*/



    } catch (error) {
      logger.error('PR creation error', {
        userId: req.user?.userId,
        error: error.message,
        stack: error.stack
      });

      res.status(500).json({
        success: false,
        message: 'Failed to create purchase requisition',
        error: error.message
      });
    }
  }


  public static async updatePR(req: Request, res: Response): Promise<void> {
    try {
      const prId = parseInt(req.params.id, 10);
      const prData: Partial<CreatePRRequest> = req.body;

      if (!prId) {
        res.status(400).json({ success: false, message: 'PR ID is required' });
        return;
      }
      const existingPR = await PurchaseRequisition.findByPk(prId);
      if (!existingPR) {
        res.status(404).json({ success: false, message: 'Purchase Requisition not found' });
        return;
      }

      await sequelize.transaction(async (t) => {
        await existingPR.update(
        {
          prTitle: prData.purpose || prData.title || existingPR.prTitle,
          businessJustification: prData.businessJustification || prData.purpose || existingPR.businessJustification,
          requestedDate:prData.requestedDate ? new Date(prData.requestedDate) : prData.requiredDate ? new Date(prData.requiredDate) : existingPR.requestedDate,
          totalAmount: prData.totalAmount ?? existingPR.totalAmount,
          department: prData.department || existingPR.department,
          locationName: prData.location || existingPR.locationName,
          subsidiaryName: prData.subsidiary || existingPR.subsidiaryName,
          status:'PENDING_APPROVAL',
          approvalLevel:1,
        },
        { fields: [
          'prTitle', 'businessJustification', 'requestedDate', 'totalAmount',
          'department', 'locationName', 'subsidiaryName','status','approvalLevel'
        ],
          transaction: t});

          if (prData.items && prData.items.length > 0) {
            await PurchaseRequisitionLines.destroy({ where: { purchase_requisition_id: prId } });
            for (const [index, line] of prData.items.entries()) {
              await PurchaseRequisitionLines.create({
                ...line,
                purchase_requisition_id: prId,
                line_number: line.line_number || index + 1
              });
            }
          }

          res.status(200).json({
            success: true,
            message: 'Purchase Requisition updated successfully',
            data: existingPR
          });
      });

    } catch (error: any) {
      console.error('Error updating PR:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
  /**
   * List Purchase Requisitions for User
   * GET /api/v1/pr/list
   */
  public static async listPRs(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      const userRole = req.user?.role;
      
      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      let whereCondition: any = {};

      // Role-based filtering
      if (userRole === 'EMPLOYEE') {
        // Employees see only their own PRs
        whereCondition.employeeId = userId;
      } else if (userRole === 'APPROVER') {
        // Approvers see PRs needing approval + their own
        whereCondition = {
          [Op.or]: [
            { employeeId: userId },
            { status: 'PENDING_APPROVAL' }
          ]
        };
      }
      // Admins see all PRs (no filter)

      const prs = await PurchaseRequisition.findAll({
        where: whereCondition,
        include: [
          {
            model: User,
            as: 'employee',
            attributes: ['id','name' , 'email', 'department']
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id',  'name', 'email'],
            required: false
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: 100 // Prevent large queries
      });

      const formattedPRs = prs.map(pr => ({
        id: pr.id,
        prNumber: pr.prNumber,
        netsuiteJobId: pr.netsuiteJobId,  // Real NetSuite Job ID
        title: pr.prTitle,
        businessJustification: pr.businessJustification,
        totalAmount: pr.totalAmount,
        currency: pr.currency,
        status: pr.status,
        syncStatus: pr.syncStatus,
        userVisibleStatus: pr.userVisibleStatus,
        progressPercentage: pr.progressPercentage,
        requestedDate: pr.requestedDate,
        employee: pr.employeeId,
        approver: pr.approverId,
        approvalDate: pr.approvalDate,
        approvalComments: pr.approvalComments,
        createdAt: pr.createdAt,
        updatedAt: pr.updatedAt
      }));

      res.json({
        success: true,
        prs: formattedPRs,
        count: formattedPRs.length
      });

    } catch (error) {
      logger.error('List PRs error', {
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve purchase requisitions'
      });
    }
  }

  /**
   * Get Single PR Details
   * GET /api/v1/pr/:id
   */
  public static async getPR(req: Request, res: Response): Promise<void> {
    try {
      const prId = parseInt(req.params.id);
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!prId) {
        res.status(400).json({
          success: false,
          message: 'Valid PR ID required'
        });
        return;
      }

      const pr = await PurchaseRequisition.findOne({
        where: { id: prId },
        include: [
          {
            model: User,
            as: 'employee',
            attributes: ['id', 'name', 'email', 'department']
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id', 'name', 'email'],
            required: false
          },
          {
            model: PurchaseRequisitionLines,
            as: 'lines'   // use the alias you defined in index.ts
          }
        ]
      }) as PurchaseRequisitionInstance | null;

      if (!pr) {
        res.status(404).json({
          success: false,
          message: 'Purchase requisition not found'
        });
        return;
      }

      // Authorization check
      const canView = userRole === 'ADMIN' || 
                     pr.employeeId === userId || 
                     ((userRole === 'BUYER' || userRole === 'Department Head' || userRole === 'Financial Manager' || userRole === 'CFO' || userRole === 'CEO' )&& pr.status === 'PENDING_APPROVAL');

      if (!canView) {
        res.status(403).json({
          success: false,
          message: 'Not authorized to view this purchase requisition'
        });
        return;
      }

       const responseData = {
        ...pr!.toJSON(),
        items:(pr.lines || []).map(line => ({
          ...line.toJSON(),
          quantity: Number(line.quantity),
          unit_price: Number(line.unit_price),
          total_amount: Number(line.total_amount)  // <-- ensure numeric
        }))
      };
      delete (responseData as any).lines;
      console.log('responseData',responseData);
      pr.lines?.forEach(line => {
        console.log('Line dataValues:', line.dataValues);
      });
      res.json({
        success: true,
        pr: responseData
      });

    } catch (error) {
      logger.error('Get PR error', {
        prId: req.params.id,
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve purchase requisition'
      });
    }
  }

  /**
   * Get Employee PRs
   * GET /api/v1/pr/employee/:employeeId
   */
  public static async getEmployeePRs(req: Request, res: Response): Promise<void> {
    try {
      const employeeId = req.params.employeeId;
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      // Authorization check - convert types for comparison
      if (userRole !== 'ADMIN' && userId !== parseInt(employeeId)) {
        res.status(403).json({
          success: false,
          message: 'Not authorized to view employee PRs'
        });
        return;
      }

      const prs = await PurchaseRequisition.findAll({
        where: { employeeId: parseInt(employeeId) },
        order: [['createdAt', 'DESC']],
   include: [
    {
      model: PurchaseRequisitionLines,
      as: 'lines' // Use the correct alias from your association
    }
  ]
        //raw: true  // Get raw data to avoid model issues
      });

      console.log('🔍 Raw PR data:', prs[0]); // Debug log

      const formattedPRs = prs.map((pr: any) => ({
        id: pr.id,
        prNumber: pr.prNumber,
        netsuiteJobId: pr.netsuiteJobId,
        title: pr.prTitle,
        businessJustification: pr.businessJustification,
        totalAmount: pr.totalAmount,
        currency: pr.currency,
        status: pr.status,
        subsidiaryName : pr.subsidiaryName,
        locationName : pr.locationName,
        requestedDate: pr.requestedDate,
        employeeName: pr.employeeName,
        employeeId: pr.employeeId,
        department: pr.department,
        nextApprover : pr.nextApprover,
        netsuiteDocNumber : pr.netsuiteDocNumber,
        netsuiteInternalId : pr.netsuiteInternalId,
        rejectNotes : pr.rejectNotes,
        createdAt: pr.createdAt,
        updatedAt: pr.updatedAt,
         lines: pr.lines //for pr line items
      }));

      res.json({
        success: true,
        prs: formattedPRs,
        count: formattedPRs.length
      });

    } catch (error) {
      logger.error('Get employee PRs error', {
        employeeId: req.params.employeeId,
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve employee purchase requisitions'
      });
    }
  }

  /**
   * Get Employee Stats
   * GET /api/v1/pr/stats/employee/:employeeId
   */
  public static async getEmployeeStats(req: Request, res: Response): Promise<void> {
    try {
      const employeeId = req.params.employeeId;
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      // Authorization check - convert employeeId to number for comparison
      if (userRole !== 'ADMIN' && userId !== parseInt(employeeId)) {
        res.status(403).json({
          success: false,
          message: 'Not authorized to view employee stats'
        });
        return;
      }

      const [totalPRs, pendingPRs, approvedPRs, rejectedPRs] = await Promise.all([
        PurchaseRequisition.count({ where: { employeeId: parseInt(employeeId) } }),
        PurchaseRequisition.count({ 
          where: { 
            employeeId: parseInt(employeeId),
            status: 'PENDING_APPROVAL'
          } 
        }),
        PurchaseRequisition.count({ 
          where: { 
            employeeId: parseInt(employeeId),
            status: 'APPROVED'
          } 
        }),
        PurchaseRequisition.count({ 
          where: { 
            employeeId: parseInt(employeeId),
            status: 'REJECTED'
          } 
        })
      ]);

      const totalAmountResult = await PurchaseRequisition.findOne({
        where: { employeeId: parseInt(employeeId) },
        attributes: [
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalAmount']
        ],
        raw: true
      });

      const totalAmount = totalAmountResult?.totalAmount || 0;

      res.json({
        success: true,
        stats: {
          totalPRs,
          pendingPRs,
          approvedPRs,
          rejectedPRs,
          totalAmount: parseFloat(totalAmount.toString())
        }
      });

    } catch (error) {
      logger.error('Get employee stats error', {
        employeeId: req.params.employeeId,
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve employee statistics'
      });
    }
  }

  /**
   * Get Pending PRs (for approvers)
   * GET /api/v1/pr/pending
   */
  public static async getPendingPRs(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user?.role;
      const approvalRole = normalizeApprovalRole(userRole);
      const userDept = req.user?.department;
      const isUserApprover = req.user?.isApprover;
      const userName = req.user?.name;
      if (userRole === 'EMPLOYEE') {
        res.status(403).json({
          success: false,
          message: 'Approver access required'
        });
        return;
      }

       const approvalConfig = await ApprovalProcess.findOne({
        where: { role: approvalRole },
        raw: true
      });

      if (!approvalConfig) {
        res.status(403).json({ success: false, message: 'No approval process configured for this role' });
        return ;
      }
      const { min_amount, max_amount, approval_level } = approvalConfig;
      const approvalLevel = approval_level;
      const prs = await PurchaseRequisition.findAll({where: {[Op.or]: [
      {
        status: 'PENDING_APPROVAL',
        department: userDept,
        approvalLevel
        },literal(`'${userName}' = ANY("approvers")`)
        ]
        },
        order: [['createdAt', 'ASC']],
        include: [
        {
          model: PurchaseRequisitionLines,
          as: 'lines'
        }
      ]});
      const formattedPRs = prs.map((pr: any) => ({
        id: pr.id,
        prNumber: pr.prNumber,
        netsuiteJobId: pr.netsuiteJobId,
        title: pr.prTitle,
        businessJustification: pr.businessJustification,
        totalAmount: pr.totalAmount,
        currency: pr.currency,
        status: pr.status,
        requestedDate: pr.requestedDate,
        employeeName: pr.employeeName,
        locationName :pr.locationName,
        subsidiaryName : pr.subsidiaryName,
        approvers : pr.approvers,
        nextApprover : pr.nextApprover,
        department: pr.department,
        netsuitePrDocNumber : pr.netsuitePrDocNumber,
        netsuiteInternalId : pr.netsuiteInternalId,
        rejectNotes : pr.rejectNotes,
        createdAt: pr.createdAt,
        updatedAt: pr.updatedAt,
        lines: pr.lines
      }));

      res.json({
        success: true,
        prs: formattedPRs,
        count: formattedPRs.length
      });

    } catch (error) {
      logger.error('Get pending PRs error', {
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve pending purchase requisitions'
      });
    }
  }

  /**
   * Get Approved PRs (for approvers)
   * GET /api/v1/pr/approved
   */
  public static async getApprovedPRs(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user?.role;

      if (userRole === 'EMPLOYEE' ) {
        res.status(403).json({
          success: false,
          message: 'Approver access required'
        });
        return;
      }

      const prs = await PurchaseRequisition.findAll({
        where: { status: 'APPROVED' },
        include: [
          {
            model: User,
            as: 'employee',
            attributes: ['id', 'name', 'email', 'department']
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id','name', 'email'],
            required: false
          }
        ],
        order: [['updatedAt', 'DESC']]
      });

      const formattedPRs = prs.map(pr => pr.toCEOResponseJSON());

      res.json({
        success: true,
        prs: formattedPRs,
        count: formattedPRs.length
      });

    } catch (error) {
      logger.error('Get approved PRs error', {
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve approved purchase requisitions'
      });
    }
  }

  /**
   * Get Approver Stats
   * GET /api/v1/pr/stats/approver
   */
  public static async getApproverStats(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user?.role;
      const approvalRole = normalizeApprovalRole(userRole);
      const userDept = req.user?.department;
      const isUserApprover = req.user?.isApprover;

      if (userRole === 'EMPLOYEE' ) {
        res.status(403).json({
          success: false,
          message: 'Approver access required'
        });
        return;
      }

      const approvalConfig = await ApprovalProcess.findOne({
        where: { role: approvalRole },
        raw: true
      });

      if (!approvalConfig) {
        res.status(403).json({ success: false, message: 'No approval process configured for this role' });
        return ;
      }
      const { min_amount, max_amount, approval_level } = approvalConfig;
      const approvalLevel = approval_level;
      const [totalPRs, pendingPRs, approvedPRs, rejectedPRs] = await Promise.all([
        PurchaseRequisition.count({ where: { department: userDept , approvalLevel} }),
        PurchaseRequisition.count({ where: { status: 'PENDING_APPROVAL', department: userDept, approvalLevel  } }),
        PurchaseRequisition.count({ where: { status: 'APPROVED', department: userDept, approvalLevel  } }),
        PurchaseRequisition.count({ where: { status: 'REJECTED', department: userDept, approvalLevel  } })
      ]);

      logger.info('Approver stats computed', {totalPRs, pendingPRs, approvedPRs, rejectedPRs});

      const totalAmountResult = await PurchaseRequisition.findOne({
        attributes: [
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalAmount']
        ],
        raw: true
      });

      const totalAmount = totalAmountResult?.totalAmount || 0;

       res.set('Cache-Control', 'no-store');
       res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      res.removeHeader('ETag');
      res.json({
        success: true,
        stats: {
          totalPRs,
          pendingPRs,
          approvedPRs,
          rejectedPRs,
          totalAmount: parseFloat(totalAmount.toString())
        }
      });

    } catch (error) {
      logger.error('Get approver stats error', {
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve approver statistics'
      });
    }
  }

  /**
   * Approve PR
   * POST /api/v1/pr/:id/approve
   */
  public static async approvePR(req: Request, res: Response): Promise<void> {
    try {
      const prId = parseInt(req.params.id);
      const { approverName, comments } = req.body;
      const userId = req.user?.userId;
      const userRole = req.user?.role;
      const userDept = req.user?.department;
      const isUserApprover = req.user?.isApprover;
      const userName = req.user?.name;

      if (userRole === 'EMPLOYEE' ) {
        res.status(403).json({
          success: false,
          message: 'Approver access required'
        });
        return;
      }

      const pr = await PurchaseRequisition.findByPk(prId, { raw: true });
      if (!pr) {
        res.status(404).json({
          success: false,
          message: 'Purchase requisition not found'
        });
        return;
      }
      logger.info('PR fetched for approval', { prId, status: pr.status, approvalLevel: pr.approvalLevel });
      if (pr.status !== 'PENDING_SYNC' && pr.status !== 'PENDING_APPROVAL') {
        res.status(400).json({
          success: false,
          message: `Purchase requisition status is ${pr.status}, not pending approval`
        });
        return;
      }

      const approvalProcess = await ApprovalProcess.findOne({
        where: {
          min_amount: { [Op.lte]: pr.totalAmount },
          max_amount: { [Op.gte]: pr.totalAmount }
        },
        raw: true
      });
       
      logger.info('Approval process fetched', { prId, totalAmount:pr.totalAmount, approvalProcess });
      if (!approvalProcess) {
        res.status(400).json({ success: false, message: 'No approval process found for this amount' });
        return ;
      }

      let newApprovalLevel = pr.approvalLevel;
      let nextApproverName='';

      if (pr.approvalLevel < approvalProcess.approval_level) {
        newApprovalLevel = pr.approvalLevel + 1;

        const nextApprovalProcess = await ApprovalProcess.findOne({
          where: { approval_level: newApprovalLevel },
          raw: true
        });

        if (nextApprovalProcess) {
          // Fetch users with this role and same department
          const nextApprover = await User.findOne({
            where: {
              role: nextApprovalProcess.role,
              department: pr.department
            },
            attributes:['name'],
            raw: true
          });

          if (nextApprover) {
            nextApproverName =nextApprover.name ;
          }
        }
      }

      const newStatus = pr.approvalLevel >= approvalProcess.approval_level ? 'APPROVED' : pr.status;

      
      await sequelize.transaction(async (t) => {
        let updatedApprovers: string[] = [];
        const pr = await PurchaseRequisition.findByPk(prId, { transaction: t });
        if (!pr) throw new Error(`Purchase Requisition ${prId} not found`);
        if (userName){
          updatedApprovers = pr.approvers?.includes(userName)? pr.approvers: [...(pr.approvers || []), userName];
        }
        const [updatedCount] = await PurchaseRequisition.update({
        status: newStatus,
        approvalLevel: newApprovalLevel,
        nextApprover: nextApproverName ,
        approverId: userId,
        approvers : updatedApprovers,
        approvalDate: new Date(),
        approvalComments: comments
      }, {
        where: { id: prId },
          transaction: t 
        });
        console.log("Rows updated:", updatedCount);
      });

      
      logger.info('PR approved', {
        prId,
        approverId: userId,
        approverName,
        newStatus,
        newApprovalLevel,
        nextApproverName
      });
      if (newStatus === 'APPROVED') {
      const prWithLines = await PurchaseRequisition.findByPk(prId, {
        include: [{ model: PurchaseRequisitionLines, as: 'lines' }]
      }) as PurchaseRequisitionWithLines;

      if (prWithLines) {
        const prPayload = {
          userAction: "createPRForm",
          createddate: pr.requestedDate,
          vendorEmail: "subhash@techmantranow.com",
          locationInternalId: "12",
          subsidiaryInternalId: "1",
          lineLevelData: prWithLines.lines?.map((line: any) => ({
            item: "234",
            description:"",
            quantity: line.quantity,
            rate: line.unit_price,
            amount: line.total_amount,
            vendor: "11"
          })) || []
        };

        try {
          const netsuiteResult = await sendPRToNetSuite(prPayload);
          logger.info('PR sent to NetSuite', { prId, netsuiteResult });
          res.json({
            success: true,
            message: 'Purchase requisition approved successfully and sent to NetSuite'+ prId+ netsuiteResult ,
            netsuiteSync: true
          });
          return;
        } catch (err: any) {
          logger.error('Failed to send PR to NetSuite', { prId, error: err.message });
          return;
        }
      }
    }

      res.json({
        success: true,
        message: 'Purchase requisition approved successfully'
      });

    } catch (error) {
      logger.error('Approve PR error', {
        prId: req.params.id,
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to approve purchase requisition'
      });
    }
  }

  /**
   * Reject PR
   * POST /api/v1/pr/:id/reject
   */
  public static async rejectPR(req: Request, res: Response): Promise<void> {
    try {
      const prId = parseInt(req.params.id);
      const { approverName, comments } = req.body;
      const userId = req.user?.userId;
      const userRole = req.user?.role;
      const isUserApprover = req.user?.isApprover;

      if (!comments) {
        res.status(400).json({
          success: false,
          message: 'Rejection comments are required'
        });
        return;
      }

       if (userRole === 'EMPLOYEE' ) {
        res.status(403).json({
          success: false,
          message: 'Approver access required'
        });
        return;
      }

      const pr = await PurchaseRequisition.findByPk(prId, { raw: true });
      if (!pr) {
        res.status(404).json({
          success: false,
          message: 'Purchase requisition not found'
        });
        return;
      }

      if (pr.status !== 'PENDING_SYNC' && pr.status !== 'PENDING_APPROVAL') {
        res.status(400).json({
          success: false,
          message: 'Purchase requisition is not pending approval'
        });
        return;
      }

      // Update using Sequelize update method since we have raw data
      await PurchaseRequisition.update({
        status: 'REJECTED',
        approverId: userId,
        rejectionDate: new Date(),
        rejectNotes: comments
      }, {
        where: { id: prId }
      });

      logger.info('PR rejected', {
        prId,
        approverId: userId,
        approverName,
        comments
      });

      res.json({
        success: true,
        message: 'Purchase requisition rejected successfully'
      });

    } catch (error) {
      logger.error('Reject PR error', {
        prId: req.params.id,
        userId: req.user?.userId,
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Failed to reject purchase requisition'
      });
    }
  }

}

export const getItems = async (req: Request, res: Response) => {
  try {
    console.log('pr controller : get otems');
    Item.findAll().then(console.log).catch(console.error);
    const items = await Item.findAll();
    console.log('Fetched items:', items); // Debug log
    res.json({ success: true, items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch items' });
  }
};
