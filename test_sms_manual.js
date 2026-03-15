const smsService = require('./utils/smsService');
require('dotenv').config();

const testNumber = process.argv[2] || '9876543210';
console.log(`Running SMS Test for: ${testNumber}`);

(async () => {
    const success = await smsService.sendSMS(testNumber, 'Test Message from E-Ration App');
    if (success) {
        console.log('Test PASSED');
    } else {
        console.log('Test FAILED');
    }
})();
