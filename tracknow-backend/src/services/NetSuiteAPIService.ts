/**
 * TEMPORARY stub – just enough to satisfy imports while you build
 * Replace with the real NetSuite integration logic in Phase 3.
 */
export class NetSuiteAPIService {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static async createPR(_: any) {
    // No-op stub
    return { success: true, message: 'Stub – NetSuite call skipped' };
  }

  /**
   * Get the next available PR number from NetSuite
   * This is a stub implementation for development
   */
  async getNextAvailablePRNumber(): Promise<number> {
    // TODO: Replace with actual NetSuite API call
    // For now, return a mock sequence number
    const mockSequence = Math.floor(Math.random() * 10000) + 1000;
    console.log(`[STUB] NetSuite API: Returning mock PR number: ${mockSequence}`);
    return mockSequence;
  }
}
