const { exec } = require('child_process');
exec('npm run migrate', (err, stdout, stderr) => {
    if (err) {
        console.error('Error:', err);
    }
    console.log('STDOUT:', stdout);
    console.error('STDERR:', stderr);
});
