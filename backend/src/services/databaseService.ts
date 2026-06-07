import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class DatabaseService {
  /**
   * Executes a SQL query using the team-db CLI and returns the results.
   * @param sql The SQL statement to execute.
   * @returns A promise that resolves to the query results.
   */
  static async query<T>(sql: string): Promise<T[]> {
    try {
      // Escape double quotes for the shell command
      const escapedSql = sql.replace(/"/g, '\\"');
      const { stdout, stderr } = await execAsync(`team-db "${escapedSql}"`);
      
      if (stderr) {
        console.warn('DatabaseService (team-db) stderr:', stderr);
      }
      
      return JSON.parse(stdout) as T[];
    } catch (error) {
      console.error('DatabaseService query error:', error);
      throw new Error(`Failed to execute query: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Executes a SQL command that doesn't return rows (e.g., INSERT, UPDATE).
   * @param sql The SQL statement to execute.
   */
  static async execute(sql: string): Promise<void> {
    try {
      const escapedSql = sql.replace(/"/g, '\\"');
      const { stderr } = await execAsync(`team-db "${escapedSql}"`);
      
      if (stderr) {
        console.warn('DatabaseService (team-db) stderr:', stderr);
      }
    } catch (error) {
      console.error('DatabaseService execution error:', error);
      throw new Error(`Failed to execute command: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
