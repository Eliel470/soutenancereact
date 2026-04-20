import pool from './backend/db.js';

async function updateSchema() {
  try {
    console.log('Adding images column to hotels table...');
    // Try to add column if it doesn't exist (SQLite doesn't support IF NOT EXISTS in ALTER TABLE usually perfectly depending on version, so we handle error)
    try {
      await pool.execute('ALTER TABLE hotels ADD COLUMN images text DEFAULT "[]"');
    } catch (e) {
      console.log('Column images might already exist or error adding it');
    }

    // Seed some images for existing hotels
    console.log('Seeding images for existing hotels...');
    const imagesHotel1 = JSON.stringify([
      "https://picsum.photos/seed/hotel1/1200/800",
      "https://picsum.photos/seed/hotel1_2/1200/800",
      "https://picsum.photos/seed/hotel1_3/1200/800"
    ]);
    const imagesHotel2 = JSON.stringify([
      "https://picsum.photos/seed/hotel2/1200/800",
      "https://picsum.photos/seed/hotel2_2/1200/800",
      "https://picsum.photos/seed/hotel2_3/1200/800"
    ]);

    await pool.execute('UPDATE hotels SET images = ? WHERE id = 1', [imagesHotel1]);
    await pool.execute('UPDATE hotels SET images = ? WHERE id = 2', [imagesHotel2]);

    console.log('Schema updated successfully');
    process.exit(0);
  } catch (err) {
    console.error('Error updating schema:', err);
    process.exit(1);
  }
}

updateSchema();
