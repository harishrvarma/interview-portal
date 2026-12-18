const fs = require('fs');
const path = require('path');

const services = {};

function loadServices(dir) {
  fs.readdirSync(dir).forEach((file) => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    // 📂 If directory → recurse
    if (stat.isDirectory()) {
      loadServices(fullPath);
      return;
    }

    // 📄 If service file
    if (
      file.endsWith('.service.js') &&
      file !== 'index.js'
    ) {
      const serviceName =
        path.basename(file, '.service.js') + 'Service';

      services[serviceName] = require(fullPath);
    }
  });
}

// start scanning from services root
loadServices(__dirname);

module.exports = services;
