import { DatabaseService } from "./src/services/databaseService.js";
import { randomUUID } from "node:crypto";

async function seed() {
  const companyId = "comp-1";
  const adminId = "user-admin";
  const employeeId = "user-emp-1";

  // Create Company
  await DatabaseService.execute(
    `INSERT OR REPLACE INTO companies (id, name, admin_id) VALUES ('${companyId}', 'Thomas AI Corp', '${adminId}')`
  );

  // Update Admin User
  await DatabaseService.execute(
    `INSERT OR REPLACE INTO users (id, name, email, company_id, role, tier) 
     VALUES ('${adminId}', 'Admin User', 'admin@thomascorp.com', '${companyId}', 'ADMIN', 'Plus')`
  );

  // Update Employee User
  await DatabaseService.execute(
    `INSERT OR REPLACE INTO users (id, name, email, company_id, role, tier) 
     VALUES ('${employeeId}', 'Employee One', 'emp1@thomascorp.com', '${companyId}', 'USER', 'Plus')`
  );

  // Add some bookings
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 3600000).toISOString();
  const oneHourHence = new Date(now.getTime() + 3600000).toISOString();

  await DatabaseService.execute(
    `INSERT INTO bookings (id, user_id, origin, destination, departure_time, arrival_time, price, is_split_ticket, savings, co2_saved)
     VALUES ('${randomUUID()}', '${employeeId}', 'London Euston', 'Manchester Piccadilly', '${oneHourAgo}', '${oneHourHence}', 85.0, 1, 25.0, 45.0)`
  );

  await DatabaseService.execute(
    `INSERT INTO bookings (id, user_id, origin, destination, departure_time, arrival_time, price, is_split_ticket, savings, co2_saved)
     VALUES ('${randomUUID()}', '${employeeId}', 'London Euston', 'Birmingham New Street', '${new Date(now.getTime() - 86400000).toISOString()}', '${new Date(now.getTime() - 86400000 + 3600000).toISOString()}', 45.0, 0, 0, 20.0)`
  );

  console.log("Seed data created successfully");
}

seed().catch(console.error);
