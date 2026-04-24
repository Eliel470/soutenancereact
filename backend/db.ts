import mysql from 'mysql2/promise';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../database.sqlite');

const DB_TYPE = process.env.DB_TYPE || (process.env.DB_HOST ? 'mysql' : 'sqlite');

let mysqlPool: any = null;
let sqliteDb: any = null;

if (DB_TYPE === 'mysql') {
  mysqlPool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'reservehotel',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
} else {
  sqliteDb = new Database(dbPath);
}

/**
 * A universal wrapper that works for both MySQL and SQLite
 */
export const pool = {
  async execute(sql: string, params: any[] = []): Promise<any[]> {
    if (DB_TYPE === 'mysql') {
      const mysqlSql = sql
        .replace(/strftime\('%Y-%m',\s*([^)]+)\)/g, "DATE_FORMAT($1, '%Y-%m')");
      return mysqlPool.execute(mysqlSql, params);
    }

    // SQLite Logic
    let sqliteSql = sql
      .replace(/NOW\(\)/g, "datetime('now')")
      .replace(/DATE_SUB\(NOW\(\),\s*INTERVAL\s*1\s*HOUR\)/gi, "datetime('now', '-1 hour')")
      .replace(/UNSIGNED/g, "")
      .replace(/AUTO_INCREMENT/g, "AUTOINCREMENT")
      .replace(/DATEDIFF\(([^,]+),\s*([^)]+)\)/g, "(julianday($1) - julianday($2))")
      .replace(/ENGINE=MyISAM/g, "")
      .replace(/DEFAULT CHARSET=utf8mb4/g, "")
      .replace(/COLLATE=utf8mb4_unicode_ci/g, "");

    try {
      const isRead = sqliteSql.trim().toUpperCase().startsWith('SELECT') || 
                     sqliteSql.trim().toUpperCase().startsWith('PRAGMA') ||
                     sqliteSql.trim().toUpperCase().startsWith('SHOW');
      if (isRead) {
        const rows = sqliteDb.prepare(sqliteSql).all(...params);
        return [rows, null];
      } else {
        const info = sqliteDb.prepare(sqliteSql).run(...params);
        const lastId = typeof info.lastInsertRowid === 'bigint' ? Number(info.lastInsertRowid) : info.lastInsertRowid;
        return [{ insertId: lastId, affectedRows: info.changes }, null];
      }
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        err.code = 'ER_DUP_ENTRY';
      }
      throw err;
    }
  },
  
  // Helper to get the type if needed in init
  get type() {
    return DB_TYPE;
  }
};

export default pool;
