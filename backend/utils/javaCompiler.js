const axios = require('axios');

/**
 * Run Java code using the custom compiler API
 * @param {string} sourceCode - The Java source code
 * @param {string} stdin - Input for the program
 * @returns {Promise<{output: string, verdict: string}>}
 */
async function runJavaCode(sourceCode, stdin) {
    try {
        const response = await axios.post(
            'http://15.207.99.31:5000/run',
            {
                code: sourceCode,
                input: stdin
            },
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 10000 // 10s timeout
            }
        );

        // API returns { verdict: 'OK', output: '...' }
        const { verdict, output } = response.data;

        // If verdict is not OK, it might be a compilation error
        // But checking the API response from test, it seems output contains the error or output
        return {
            verdict: verdict || 'Error',
            output: output || ''
        };

    } catch (error) {
        console.error('Compiler API Error:', error.message);

        // Handle API failures or timeouts
        if (error.code === 'ECONNREFUSED') {
            return { verdict: 'Error', output: 'Compiler server unavailable' };
        }

        return {
            verdict: 'Error',
            output: error.response?.data?.output || error.message
        };
    }
}

module.exports = runJavaCode;
