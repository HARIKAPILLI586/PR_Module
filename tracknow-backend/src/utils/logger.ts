/**
 * Simple Logger Utility for TrackNow PR System
 * 
 * Provides structured logging for development and production
 */

interface LogData {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private formatMessage(level: string, message: string, data?: LogData): string {
    const timestamp = new Date().toISOString();
    const logData = data ? ` | ${JSON.stringify(data)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${logData}`;
  }

  public info(message: string, data?: LogData): void {
    console.log(this.formatMessage('info', message, data));
  }

  public warn(message: string, data?: LogData): void {
    console.warn(this.formatMessage('warn', message, data));
  }

  public error(message: string, data?: LogData): void {
    console.error(this.formatMessage('error', message, data));
  }

  public debug(message: string, data?: LogData): void {
    if (this.isDevelopment) {
      console.log(this.formatMessage('debug', message, data));
    }
  }
}

export default new Logger();
