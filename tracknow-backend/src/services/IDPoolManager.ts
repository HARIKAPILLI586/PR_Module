import { Op, Transaction, QueryTypes } from 'sequelize';
import NetSuiteIDPool from '../models/NetSuiteIDPool';
import sequelize from '../config/database';
import logger from '../utils/logger';
import { NetSuiteAPIService } from './NetSuiteAPIService';
import { AlertingService } from './AlertingService';

/**
 * NetSuite ID Pool Manager - Core of Hybrid Architecture
 * 
 * CURRENTLY UNUSED - Future Enhancement for Production Scale
 * 
 * This service would manage the pre-reservation and allocation of real NetSuite PR numbers.
 * For now, we're using simple mock NetSuite Job IDs in the PR Controller.
 * 
 * Future Implementation:
 * - Thread-safe ID allocation
 * - Emergency pool replenishment
 * - Sequence validation and drift correction
 * - Comprehensive monitoring and alerting
 * 
 * TODO: Implement when NetSuite integration is fully configured
 */

export interface PoolHealthReport {
  availableCount: number;
  dailyUsageRate: number;
  projectedDepletionDate: Date | null;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendations: string[];
  sequenceHealth: 'GOOD' | 'DRIFT_DETECTED' | 'BROKEN';
}

export interface IDAllocationResult {
  netsuiteJobId: string;
  poolRecordId: number;
  allocationTimestamp: Date;
  batchId: string;
}

export class IDPoolManager {
  private readonly CRITICAL_THRESHOLD = 100;    // Alert when below this count
  private readonly EMERGENCY_THRESHOLD = 25;    // Emergency reserve when below this
  private readonly STANDARD_RESERVE_SIZE = 1000; // Standard block size
  private readonly EMERGENCY_RESERVE_SIZE = 200; // Emergency block size
  private readonly ID_EXPIRY_HOURS = 72;        // IDs expire after 72 hours if unused
  
  private netsuiteAPI: NetSuiteAPIService;
  private alertingService: AlertingService;
  
  constructor() {
    this.netsuiteAPI = new NetSuiteAPIService();
    this.alertingService = new AlertingService();
  }
  
  /**
   * Main method: Allocates next available NetSuite ID with full error handling
   * This is called during PR creation to get a real NetSuite Job ID immediately
   */
  public async allocateNextID(sessionId: string): Promise<IDAllocationResult> {
    const startTime = Date.now();
    logger.info('Starting ID allocation', { sessionId });
    
    const transaction = await sequelize.transaction();
    
    try {
      // Check pool health and trigger emergency replenishment if needed
      await this.ensureAdequatePool(transaction);
      
      // Allocate ID with database-level locking for thread safety
      const allocation = await this.performThreadSafeAllocation(sessionId, transaction);
      
      await transaction.commit();
      
      // Record performance metrics
      const allocationTime = Date.now() - startTime;
      logger.info('ID allocation successful', {
        sessionId,
        netsuiteJobId: allocation.netsuiteJobId,
        allocationTimeMs: allocationTime
      });
      
      // Trigger background monitoring
      this.schedulePoolHealthCheck();
      
      return allocation;
      
    } catch (error) {
      await transaction.rollback();
      
      // Handle different error scenarios
      if (error instanceof PoolDepletionError) {
        await this.handleCriticalPoolDepletion(sessionId);
        throw new Error('NetSuite ID pool temporarily depleted. Please try again in a moment.');
      }
      
      logger.error('ID allocation failed', {
        sessionId,
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }
  
   public async handleCriticalPoolDepletion(sessionId: string): Promise<void> {
    console.error(`[${sessionId}] 🔴 Critical NetSuite ID pool depletion detected`);
    // e.g., send alert email, log for monitoring, increment metrics, etc.
  }
  
  /**
   * Thread-safe ID allocation using PostgreSQL row-level locking
   */
  private async performThreadSafeAllocation(sessionId: string, transaction: Transaction): Promise<IDAllocationResult> {
    // Use SKIP LOCKED to prevent deadlocks in high-concurrency scenarios
    const result = await sequelize.query(`
      UPDATE netsuite_id_pool 
      SET 
        "isUsed" = true,
        "allocatedAt" = NOW(),
        "sessionId" = :sessionId,
        status = 'ALLOCATED'
      WHERE id = (
        SELECT id 
        FROM netsuite_id_pool 
        WHERE 
          "isUsed" = false 
          AND status = 'AVAILABLE'
          AND "expiresAt" > NOW()
        ORDER BY "netsuiteSequenceNumber" ASC 
        LIMIT 1 
        FOR UPDATE SKIP LOCKED
      )
      RETURNING id, "netsuiteJobId", "batchId", "allocatedAt"
    `, {
      replacements: { sessionId },
      type: QueryTypes.SELECT,
      transaction
    });
    
    if (!result || result.length === 0) {
      throw new PoolDepletionError('No available NetSuite IDs in pool');
    }
    
    //const allocated = result[1][0];
    const allocated = result[0] as any;
    
    return {
      netsuiteJobId: allocated.netsuiteJobId,
      poolRecordId: allocated.id,
      allocationTimestamp: allocated.allocatedAt,
      batchId: allocated.batchId
    };
  }
  
  /**
   * Ensures pool has adequate IDs, triggers emergency replenishment if needed
   */
  private async ensureAdequatePool(transaction: Transaction): Promise<void> {
    const availableCount = await this.getAvailableCount(transaction);
    
    if (availableCount < this.EMERGENCY_THRESHOLD) {
      logger.warn('Pool below emergency threshold', {
        availableCount,
        emergencyThreshold: this.EMERGENCY_THRESHOLD
      });
      
      // Emergency replenishment - smaller block, higher priority
      await this.emergencyReserveBlock();
      
      // Alert operations team immediately
      await this.alertingService.sendCriticalAlert({
        type: 'POOL_EMERGENCY',
        message: `NetSuite ID Pool critically low: ${availableCount} IDs remaining`,
        availableCount,
        action: 'Emergency replenishment triggered'
      });
      
    } else if (availableCount < this.CRITICAL_THRESHOLD) {
      // Trigger background replenishment
      this.triggerBackgroundReservation();
      
      await this.alertingService.sendWarningAlert({
        type: 'POOL_LOW',
        message: `NetSuite ID Pool below critical threshold: ${availableCount} IDs remaining`,
        availableCount
      });
    }
  }
  
  /**
   * Emergency ID reservation - fast, smaller block for immediate needs
   */
  private async emergencyReserveBlock(): Promise<void> {
    try {
      logger.info('Starting emergency ID reservation');
      
      // Get next available NetSuite ID
      const startingNumber = await this.netsuiteAPI.getNextAvailablePRNumber();
      
      // Generate emergency block
      const emergencyBatch = this.generateIDBatch(
        startingNumber, 
        this.EMERGENCY_RESERVE_SIZE,
        'EMERGENCY'
      );
      
      // Insert into database
      await NetSuiteIDPool.bulkCreate(emergencyBatch);
      
      logger.info('Emergency ID reservation completed', {
        blockSize: this.EMERGENCY_RESERVE_SIZE,
        startingNumber
      });
      
    } catch (error) {
      logger.error('Emergency ID reservation failed', {
        error: error.message,
        stack: error.stack
      });
      
      // Alert operations team of failure
      await this.alertingService.sendCriticalAlert({
        type: 'EMERGENCY_RESERVATION_FAILED',
        message: 'Failed to reserve emergency NetSuite IDs',
        error: error.message
      });
      
      throw error;
    }
  }
  
  /**
   * Background ID reservation - larger blocks during off-peak hours
   */
  public async reserveStandardBlock(): Promise<void> {
    try {
      logger.info('Starting standard ID block reservation');
      
      // Validate NetSuite sequence before reserving
      await this.validateNetSuiteSequence();
      
      const startingNumber = await this.netsuiteAPI.getNextAvailablePRNumber();
      
      const standardBatch = this.generateIDBatch(
        startingNumber,
        this.STANDARD_RESERVE_SIZE,
        'STANDARD'
      );
      
      await NetSuiteIDPool.bulkCreate(standardBatch);
      
      logger.info('Standard ID block reservation completed', {
        blockSize: this.STANDARD_RESERVE_SIZE,
        startingNumber
      });
      
      // Update monitoring metrics
      await this.updatePoolMetrics();
      
    } catch (error) {
      logger.error('Standard ID reservation failed', {
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }
  
  /**
   * Generates a batch of NetSuite IDs for bulk insertion
   */
  private generateIDBatch(startingNumber: number, count: number, batchType: string): any[] {
    const batchId = `${batchType}_${Date.now()}`;
    const expiresAt = new Date(Date.now() + (this.ID_EXPIRY_HOURS * 60 * 60 * 1000));
    
    const batch = [];
    for (let i = 0; i < count; i++) {
      const sequenceNumber = startingNumber + i;
      batch.push({
        netsuiteJobId: `PR-${sequenceNumber}`,
        isUsed: false,
        reservedAt: new Date(),
        expiresAt: expiresAt,
        batchId: batchId,
        netsuiteSequenceNumber: sequenceNumber,
        status: 'AVAILABLE'
      });
    }
    
    return batch;
  }
  
  /**
   * Validates NetSuite sequence integrity and handles drift
   */
  private async validateNetSuiteSequence(): Promise<void> {
    try {
      // Get the highest sequence number in our pool
      const lastReserved = await NetSuiteIDPool.findOne({
        order: [['netsuiteSequenceNumber', 'DESC']],
        limit: 1
      });
      
      if (!lastReserved) {
        // First time setup - no validation needed
        return;
      }
      
      // Check what NetSuite thinks the next number should be
      const netsuiteNext = await this.netsuiteAPI.getNextAvailablePRNumber();
      const ourExpectedNext = lastReserved.netsuiteSequenceNumber + 1;
      
      if (netsuiteNext !== ourExpectedNext) {
        await this.handleSequenceDrift(ourExpectedNext, netsuiteNext);
      }
      
    } catch (error) {
      logger.error('Sequence validation failed', {
        error: error.message
      });
      
      // Don't block reservation on validation failure
      // Log and continue
    }
  }
  
  /**
   * Handles NetSuite sequence drift when manual entries cause gaps
   */
  private async handleSequenceDrift(expected: number, actual: number): Promise<void> {
    const driftAmount = actual - expected;
    
    logger.warn('NetSuite sequence drift detected', {
      expectedNext: expected,
      actualNext: actual,
      driftAmount: driftAmount
    });
    
    if (driftAmount > 0) {
      // NetSuite sequence jumped ahead - mark gap IDs as invalid
      await NetSuiteIDPool.update(
        { status: 'INVALID' },
        {
          where: {
            netsuiteSequenceNumber: {
              [Op.between]: [expected, actual - 1]
            },
            isUsed: false
          }
        }
      );
    }
    
    // Alert operations team
    await this.alertingService.sendWarningAlert({
      type: 'SEQUENCE_DRIFT',
      message: `NetSuite PR sequence drift detected`,
      expectedNext: expected,
      actualNext: actual,
      driftAmount: driftAmount
    });
  }
  
  /**
   * Gets current available ID count with optional transaction
   */
  private async getAvailableCount(transaction?: Transaction): Promise<number> {
    return await NetSuiteIDPool.count({
      where: {
        isUsed: false,
        status: 'AVAILABLE',
        expiresAt: {
          [Op.gt]: new Date()
        }
      },
      transaction
    });
  }
  
  /**
   * Comprehensive pool health assessment
   */
  public async getPoolHealthReport(): Promise<PoolHealthReport> {
    const availableCount = await this.getAvailableCount();
    const dailyUsage = await this.calculateDailyUsageRate();
    
    const report: PoolHealthReport = {
      availableCount,
      dailyUsageRate: dailyUsage,
      projectedDepletionDate: this.calculateDepletionDate(availableCount, dailyUsage),
      riskLevel: this.assessRiskLevel(availableCount, dailyUsage),
      recommendations: this.generateRecommendations(availableCount, dailyUsage),
      sequenceHealth: await this.checkSequenceHealth()
    };
    
    // Log health check
    logger.info('Pool health report generated', report);
    
    return report;
  }
  
  /**
   * Calculates daily usage rate for predictive analytics
   */
  private async calculateDailyUsageRate(): Promise<number> {
    const oneDayAgo = new Date(Date.now() - (24 * 60 * 60 * 1000));
    
    const usageCount = await NetSuiteIDPool.count({
      where: {
        allocatedAt: {
          [Op.gte]: oneDayAgo
        }
      }
    });
    
    return usageCount;
  }
  
  /**
   * Risk assessment based on available count and usage patterns
   */
  private assessRiskLevel(availableCount: number, dailyUsage: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (availableCount < this.EMERGENCY_THRESHOLD) {
      return 'CRITICAL';
    } else if (availableCount < this.CRITICAL_THRESHOLD) {
      return 'HIGH';
    } else if (dailyUsage > 0 && (availableCount / dailyUsage) < 2) {
      return 'MEDIUM';
    } else {
      return 'LOW';
    }
  }
  
  /**
   * Scheduled background tasks
   */
  private schedulePoolHealthCheck(): void {
    // Debounced health check to avoid excessive monitoring
    setTimeout(() => {
      this.performHealthCheck();
    }, 30000); // 30 second delay
  }
  
  private triggerBackgroundReservation(): void {
    // Trigger async background reservation
    setImmediate(() => {
      this.reserveStandardBlock().catch(error => {
        logger.error('Background reservation failed', { error: error.message });
      });
    });
  }
  
  private async performHealthCheck(): Promise<void> {
    try {
      const healthReport = await this.getPoolHealthReport();
      
      if (healthReport.riskLevel === 'HIGH' || healthReport.riskLevel === 'CRITICAL') {
        await this.alertingService.sendWarningAlert({
          type: 'HEALTH_CHECK_WARNING',
          message: 'Pool health check detected issues',
          healthReport
        });
      }
    } catch (error) {
      logger.error('Health check failed', { error: error.message });
    }
  }
  
  private calculateDepletionDate(availableCount: number, dailyUsage: number): Date | null {
    if (dailyUsage === 0) return null;
    
    const daysRemaining = availableCount / dailyUsage;
    return new Date(Date.now() + (daysRemaining * 24 * 60 * 60 * 1000));
  }
  
  private generateRecommendations(availableCount: number, dailyUsage: number): string[] {
    const recommendations = [];
    
    if (availableCount < this.CRITICAL_THRESHOLD) {
      recommendations.push('Immediate ID reservation required');
    }
    
    if (dailyUsage > 500) {
      recommendations.push('Consider increasing standard reservation block size');
    }
    
    return recommendations;
  }
  
  private async checkSequenceHealth(): Promise<'GOOD' | 'DRIFT_DETECTED' | 'BROKEN'> {
    // Implementation for sequence health check
    return 'GOOD'; // Simplified for now
  }
  
  private async updatePoolMetrics(): Promise<void> {
    // Update monitoring dashboards and metrics
    // Implementation depends on your monitoring stack
  }
  
  /**
   * Cleanup expired unused IDs
   */
  public async cleanupExpiredIDs(): Promise<number> {
    const expiredCount = await NetSuiteIDPool.update(
      { status: 'EXPIRED' },
      {
        where: {
          isUsed: false,
          expiresAt: {
            [Op.lt]: new Date()
          },
          status: 'AVAILABLE'
        }
      }
    );
    
    logger.info('Expired IDs cleanup completed', { expiredCount });
    return expiredCount[0];
  }
}

/**
 * Custom error classes for specific error handling
 */
export class PoolDepletionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PoolDepletionError';
  }
}

export class SequenceDriftError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SequenceDriftError';
  }
}

// Export singleton instance
export const idPoolManager = new IDPoolManager();
