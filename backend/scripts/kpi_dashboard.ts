import { execSync } from 'child_process';
import * as fs from 'fs';

function runDbQuery(query: string) {
    try {
        const result = execSync(`team-db "${query}"`, { encoding: 'utf-8' });
        return JSON.parse(result);
    } catch (e) {
        console.error(`Error running query: ${query}`, e);
        return [];
    }
}

function parseB2BOutreach() {
    const filePath = '/home/team/shared/b2b_outreach_log.md';
    if (!fs.existsSync(filePath)) return null;

    const content = fs.readFileSync(filePath, 'utf-8');
    const summaryMatch = content.match(/## Status Summary .*?\n([\s\S]*?)\n---/);
    if (!summaryMatch) return null;

    const summary = summaryMatch[1];
    const metrics: any = {};
    summary.split('\n').forEach(line => {
        const parts = line.match(/- \*\*(.*?):\*\* (.*)/);
        if (parts) {
            metrics[parts[1]] = parts[2];
        }
    });
    return metrics;
}

function parsePROutreach() {
    const filePath = '/home/team/shared/outreach_log.md';
    if (!fs.existsSync(filePath)) return null;

    const content = fs.readFileSync(filePath, 'utf-8');
    
    const prMatch = content.match(/## 1\. PR Outreach[\s\S]*?(?=## 2|$)/);
    const influencerMatch = content.match(/## 2\. Influencer Outreach[\s\S]*?(?=## 3|$)/);

    const prSection = prMatch ? prMatch[0] : '';
    const influencerSection = influencerMatch ? influencerMatch[0] : '';

    const prCount = (prSection.match(/\| \*\*(.*?)\*\* \|/g) || []).length;
    const influencerCount = (influencerSection.match(/\| \*\*(.*?)\*\* \|/g) || []).length;

    return {
        pr: prCount,
        influencers: influencerCount
    };
}

async function main() {
    console.log('=========================================');
    console.log('       THOMAS AI - KPI DASHBOARD         ');
    console.log(`       Generated: ${new Date().toLocaleString()} `);
    console.log('=========================================\n');

    // 1. Waitlist Metrics
    const totalWaitlist = runDbQuery('SELECT COUNT(*) as count FROM waitlist')[0]?.count || 0;
    const dailyGrowth = runDbQuery('SELECT DATE(created_at) as date, COUNT(*) as count FROM waitlist GROUP BY date ORDER BY date DESC LIMIT 7');

    console.log('--- WAITLIST METRICS ---');
    console.log(`Total Sign-ups: ${totalWaitlist}`);
    console.log('Daily Growth (Last 7 Days):');
    if (dailyGrowth.length === 0) {
        console.log('  No data available yet.');
    } else {
        dailyGrowth.forEach((row: any) => {
            console.log(`  ${row.date}: ${row.count}`);
        });
    }
    console.log('');

    // 2. User & Monetization Metrics
    const totalUsers = runDbQuery('SELECT COUNT(*) as count FROM users')[0]?.count || 0;
    const plusUsers = runDbQuery("SELECT COUNT(*) as count FROM users WHERE tier = 'Plus'")[0]?.count || 0;
    const conversionRate = totalWaitlist > 0 ? (totalUsers / totalWaitlist * 100).toFixed(2) : '0.00';
    const plusConversionRate = totalUsers > 0 ? (plusUsers / totalUsers * 100).toFixed(2) : '0.00';

    console.log('--- USER & MONETIZATION ---');
    console.log(`Total Onboarded Users: ${totalUsers}`);
    console.log(`Plus Tier Users:       ${plusUsers} (${plusConversionRate}%)`);
    console.log(`Waitlist -> User CR:   ${conversionRate}%`);
    console.log('');

    // 3. Product Performance Metrics
    const totalRecovered = runDbQuery("SELECT SUM(compensation_amount) as total FROM claims WHERE status IN ('SUBMITTED', 'PROCESSED')")[0]?.total || 0;
    const avgSavings = runDbQuery("SELECT AVG(savings) as avg FROM bookings WHERE is_split_ticket = 1")[0]?.avg || 0;
    const totalBookings = runDbQuery("SELECT COUNT(*) as count FROM bookings")[0]?.count || 0;

    console.log('--- PRODUCT PERFORMANCE ---');
    console.log(`Total Bookings:        ${totalBookings}`);
    console.log(`Total Claims Filed:    ${runDbQuery("SELECT COUNT(*) as count FROM claims")[0]?.count || 0}`);
    console.log(`Total Comp. Recovered: £${Number(totalRecovered).toFixed(2)}`);
    console.log(`Avg. Savings/Booking:  £${Number(avgSavings).toFixed(2)}`);
    console.log('');

    // 4. B2B Outreach Metrics
    const b2bMetrics = parseB2BOutreach();
    console.log('--- B2B PILOT OUTREACH ---');
    if (b2bMetrics) {
        Object.entries(b2bMetrics).forEach(([key, value]) => {
            console.log(`${key.padEnd(20)}: ${value}`);
        });
    } else {
        console.log('Data not found in B2B outreach log.');
    }
    console.log('');

    // 5. PR & Influencer Metrics
    const prMetrics = parsePROutreach();
    console.log('--- PR & INFLUENCER OUTREACH ---');
    if (prMetrics) {
        console.log(`PR Outlets Contacted: ${prMetrics.pr}`);
        console.log(`Influencers Contacted: ${prMetrics.influencers}`);
    } else {
        console.log('Data not found in outreach log.');
    }
    console.log('\n=========================================');
}

main();
