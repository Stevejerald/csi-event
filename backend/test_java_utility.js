const axios = require('axios');

async function testBackendSubmission() {
    try {
        // Needs a valid token, so this is a partial test or requires hacking a token
        // Instead, let's test the utility directly
        const runJavaCode = require('./utils/javaCompiler');

        console.log('Testing simple Hello World...');
        const res1 = await runJavaCode(
            'class Solution { public static void main(String[] args) { System.out.print("Hello " + args[0]); } }',
            'World'
        );
        console.log('Result 1:', res1);

        console.log('\nTesting Compilation Error...');
        const res2 = await runJavaCode(
            'class Solution { public static void main(String[] args) { System.out.print("Missing semicolon") } }',
            ''
        );
        console.log('Result 2:', res2);

    } catch (error) {
        console.error('Test Failed:', error);
    }
}

testBackendSubmission();
