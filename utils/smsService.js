const twilio = require('twilio');

const accountSid = process.env.TWILIO_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

let client;
if (accountSid && authToken && twilioPhone) {
    try {
        client = new twilio(accountSid, authToken);
    } catch (e) {
        console.error('Twilio Client Init Error:', e.message);
    }
} else {
    console.warn('⚠️ Twilio Credentials Missing in .env');
}

/**
 * Send SMS using Twilio
 * @param {string} to - The recipient's mobile number (can be with or without +91)
 * @param {string} body - The message content
 */
exports.sendSMS = async (to, body) => {
    if (!client) {
        console.warn('Twilio Client not initialized. SMS skipped.');
        return false;
    }

    try {
        // 1. Format Phone Number
        // Remove spaces, hyphens
        let cleanNumber = String(to).replace(/[\s-]/g, '');
        
        // Ensure +91 prefix
        if (!cleanNumber.startsWith('+')) {
            if (cleanNumber.length === 10) {
                cleanNumber = '+91' + cleanNumber;
            } else if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
                cleanNumber = '+' + cleanNumber;
            }
        }

        // 2. Send Message
        const message = await client.messages.create({
            body: body,
            to: cleanNumber,
            from: twilioPhone
        });

        console.log(`✅ SMS Sent to ${cleanNumber}. SID: ${message.sid}`);
        return true;

    } catch (err) {
        console.error(`❌ SMS Failed for ${to}:`, err.message);
        return false;
    }
};
