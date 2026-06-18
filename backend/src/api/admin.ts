import { Router } from 'express';
import { MonitoringService } from '../services/monitoringService.js';
import { DatabaseService } from '../services/databaseService.js';

const router = Router();
const monitoringService = new MonitoringService();

/**
 * GET /api/admin/health
 * Returns the status of all system dependencies.
 */
router.get('/health', async (req, res) => {
  try {
    const health = await monitoringService.checkHealth();
    res.json(health);
  } catch (error) {
    console.error('Error fetching health status:', error);
    res.status(500).json({ error: 'Failed to fetch health status' });
  }
});

/**
 * GET /admin/dashboard
 * A simple internal health dashboard.
 */
router.get('/dashboard', async (req, res) => {
    try {
        const health = await monitoringService.checkHealth();
        let tickets: any[] = [];
        try {
            tickets = await DatabaseService.query('SELECT * FROM support_tickets ORDER BY updated_at DESC');
        } catch (e) {
            console.error('Failed to fetch tickets:', e);
        }
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Thomas AI | System Health</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; background: #f4f7f6; }
                .card { background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px; }
                h1 { color: #333; }
                .status { font-weight: bold; padding: 4px 8px; border-radius: 4px; }
                .UP { background: #d4edda; color: #155724; }
                .DOWN { background: #f8d7da; color: #721c24; }
                .DEGRADED { background: #fff3cd; color: #856404; }
                table { width: 100%; border-collapse: collapse; }
                th, td { text-align: left; padding: 12px; border-bottom: 1px solid #eee; }
                .latency { color: #666; font-size: 0.9em; }
            </style>
        </head>
        <body>
            <h1>System Health Dashboard</h1>
            <div class="card">
                <h2>Overall Status: <span class="status ${health.overall}">${health.overall}</span></h2>
                <p>Last checked: ${new Date().toLocaleString()}</p>
            </div>
            
            <div class="card">
                <table>
                    <thead>
                        <tr>
                            <th>Dependency</th>
                            <th>Status</th>
                            <th>Latency</th>
                            <th>Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(health.dependencies).map(([name, status]) => `
                            <tr>
                                <td style="text-transform: capitalize;">${name}</td>
                                <td><span class="status ${status.status}">${status.status}</span></td>
                                <td class="latency">${status.latencyMs}ms</td>
                                <td>
                                    ${status.isMock ? '<small>(Using Mock)</small>' : ''}
                                    ${status.error ? `<small style="color:red">${status.error}</small>` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <div class="card">
                <h2>Support Tickets (Handover Required)</h2>
                <table>
                    <thead>
                        <tr>
                            <th>User ID</th>
                            <th>Status</th>
                            <th>Last Message</th>
                            <th>Updated At</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tickets.length === 0 ? '<tr><td colspan="4">No open tickets.</td></tr>' : tickets.map(t => `
                            <tr>
                                <td>${t.user_id}</td>
                                <td><span class="status ${t.status}">${t.status}</span></td>
                                <td>${t.last_message}</td>
                                <td>${new Date(t.updated_at).toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <script>
                // Auto refresh every 30 seconds
                setTimeout(() => window.location.reload(), 30000);
            </script>
        </body>
        </html>
        `;
        res.send(html);
    } catch (error) {
        res.status(500).send("Error generating dashboard");
    }
});

export default router;
