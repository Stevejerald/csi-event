const axios = require('axios');

async function runJudge0({ sourceCode, languageId, stdin }) {
    const response = await axios.post(
        `${process.env.JUDGE0_URL}/submissions?wait=true`,
        {
            language_id: languageId,
            source_code: sourceCode,
            stdin
        },
        {
            timeout: 15000
        }
    );

    return response.data;
}

module.exports = runJudge0;
