const axios = require('axios');

async function testCompiler() {
    try {
        const response = await axios.post('http://15.207.99.31:5000/run', {
            code: 'class Solution { public static String solve(String input) { return "OUTPUT:" + input; } }',
            input: '123'
        }, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.log('Status:', response.status);
        console.log('Data:', response.data);
    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.log('Response data:', error.response.data);
        }
    }
}

testCompiler();
