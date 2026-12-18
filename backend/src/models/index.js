'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const config = require(__dirname + '/../config/config.js')[env];
const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

// Recursively collect all .js model files under __dirname
function collectModelFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(collectModelFiles(fullPath));
    } else if (
      entry.name.indexOf('.') !== 0 &&
      path.join(dir, entry.name) !== path.join(__dirname, basename) &&
      entry.name.slice(-3) === '.js' &&
      entry.name.indexOf('.test.js') === -1
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

collectModelFiles(__dirname).forEach(file => {
  const factory = require(file);
  if (typeof factory !== 'function') return;
  const model = factory(sequelize, Sequelize.DataTypes);
  if (!model || !model.name) return;
  db[model.name] = model;
});

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;