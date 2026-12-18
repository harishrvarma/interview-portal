'use strict';

const entityConfigService = require('./backend/src/services/entity/config');

async function run() {
  const config = await entityConfigService.getConfig('assessment_candidate_result');
  console.log('=== Config Columns ===');
  config.columns.forEach(c => {
    console.log(`  code: "${c.column_code}" | label: "${c.column_label}"`);
  });
}

run().catch(console.error);
