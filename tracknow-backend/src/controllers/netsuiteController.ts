import { Request, Response } from 'express';
import { getDepartmentsFromNetSuite,sendPRToNetSuite } from '../netsuite/netsuiteService';

export class NetSuiteController {
  static async getDepartments(req: Request, res: Response) {
    try {
      const departments = await getDepartmentsFromNetSuite();
      res.json({ success: true, departments });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
  static async sendPR(req: Request, res: Response) {
    try {
      const result = await sendPRToNetSuite(req.body);
      res.json({ success: true, result });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}