const fs = require('fs');
const path = require('path');

class FileLogger {
    constructor(logFilePath = path.join(__dirname, '..', '..', 'logs', 'admin.log')) {
        this.logFilePath = logFilePath;
        const dir = path.dirname(this.logFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }

    write(level, message, meta = null) {
        const timestamp = new Date().toISOString();
        const extra = meta ? ` | ${typeof meta === 'string' ? meta : JSON.stringify(meta)}` : '';
        const line = `[${timestamp}] [${level}] ${message}${extra}\n`;

        try {
            fs.appendFileSync(this.logFilePath, line, 'utf8');
        } catch (err) {
            console.error('Eroare la scrierea în fișierul de log:', err);
        }
    }

    info(message, meta = null) {
        this.write('INFO', message, meta);
    }

    warn(message, meta = null) {
        this.write('WARN', message, meta);
    }

    error(message, error = null) {
        const details = error instanceof Error
            ? { message: error.message, stack: error.stack }
            : error;
        this.write('ERROR', message, details);
    }
}

module.exports = FileLogger;