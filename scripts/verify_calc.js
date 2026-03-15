const db = require('../config/db');

async function verifyMath() {
    try {
        console.log('Verifying Quota Logic...\n');

        // 1. Get Base Limits
        const [rows] = await db.execute('SELECT * FROM entitlements LIMIT 1');
        const base = rows[0];
        console.log(`BASE LIMITS (Database): Rice=${base.rice_limit}, Wheat=${base.wheat_limit}, Sugar=${base.sugar_limit}, Oil=${base.oil_limit}`);

        // 2. Simulate User Scenarios
        const scenarios = [
            { members: 2, expected_grain: 10, expected_sugar: 2 },
            { members: 3, expected_grain: 15, expected_sugar: 3 },
            { members: 5, expected_grain: 25, expected_sugar: 5 }
        ];

        console.log('\nSCENARIO TESTS:');
        scenarios.forEach(s => {
            const rice = base.rice_limit * s.members;
            const sugar = base.sugar_limit * s.members;

            const grainCheck = (rice === s.expected_grain) ? '✅ PASS' : `❌ FAIL (Got ${rice})`;
            const sugarCheck = (sugar === s.expected_sugar) ? '✅ PASS' : `❌ FAIL (Got ${sugar})`;

            console.log(`Family of ${s.members}: Rice/Wheat = ${rice}kg [${grainCheck}], Sugar/Oil = ${sugar}kg [${sugarCheck}]`);
        });

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

verifyMath();
