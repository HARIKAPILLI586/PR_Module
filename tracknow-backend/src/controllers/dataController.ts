import { Request, Response } from 'express';
import Vendor from '../models/Vendor';
import Location from '../models/Location';
import Subsidiary from '../models/Subsidiary';

export class DataController {
  public static async getVendors(req: Request, res: Response): Promise<void> {
    try {
      const vendors = await Vendor.findAll({ raw: true });
      res.json({ success: true, vendors });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }

  }
  public static async getLocations(req: Request, res: Response): Promise<void> {
    try {
      const locations = await Location.findAll({ raw: true });
      res.json({ success: true, locations });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }

  }
  public static async getSubsidiaries(req: Request, res: Response): Promise<void> {
    try {
      const subsidiaries = await Subsidiary.findAll({ raw: true });
      res.json({ success: true, subsidiaries });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}