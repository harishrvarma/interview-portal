const { Sequelize } = require('sequelize');
require('dotenv').config();

const seq = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, {
  host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false
});

const migration = require('./src/migrations/20240101000062-add-path-ids-and-level-depth-to-menu.js');

async function run() {
  const qi = seq.getQueryInterface();
  try {
    await migration.up(qi, Sequelize);
    await seq.query("INSERT IGNORE INTO SequelizeMeta (name) VALUES ('20240101000062-add-path-ids-and-level-depth-to-menu.js')");
    console.log('Migration 000062 applied successfully.');
  } catch (e) {
    console.error('Migration failed:', e.message);
    console.error(e.stack);
  } finally {
    await seq.close();
  }
}

run();
