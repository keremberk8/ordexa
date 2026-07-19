/**
 * Legacy seeding helper has been deprecated. All database setups and seedings are 
 * managed securely via SQL migrations or the platform admin dashboard.
 */
export async function seedDatabase() {
  console.log('Database seeding via runtime helper is disabled.');
  return { success: true };
}
