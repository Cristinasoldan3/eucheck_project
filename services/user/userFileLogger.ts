import * as fs from 'fs';
import * as path from 'path';

export class UserFileLogger {
  private readonly logFilePath: string;

  constructor(
    logFilePath = path.join(process.cwd(), 'logs', 'user-api.log'),
  ) {
    this.logFilePath = logFilePath;
    const dir = path.dirname(this.logFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  write(level: string, message: string, meta: unknown = null) {
    const timestamp = new Date().toISOString();
    const extra = meta
      ? ` | ${typeof meta === 'string' ? meta : JSON.stringify(meta)}`
      : '';
    const line = `[${timestamp}] [${level}] ${message}${extra}\n`;

    try {
      fs.appendFileSync(this.logFilePath, line, 'utf8');
    } catch (err) {
      console.error('Eroare la scrierea în user-api.log:', err);
    }
  }

  info(message: string, meta: unknown = null) {
    this.write('INFO', message, meta);
  }

  warn(message: string, meta: unknown = null) {
    this.write('WARN', message, meta);
  }

  error(message: string, error: unknown = null) {
    const details =
      error instanceof Error
        ? { message: error.message, stack: error.stack }
        : error;
    this.write('ERROR', message, details);
  }
}