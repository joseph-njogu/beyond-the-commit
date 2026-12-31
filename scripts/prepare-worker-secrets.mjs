// Only invoked with a private temporary file outside the source/build tree.
import fs from 'node:fs/promises';
const keys=['BTC_DEMO_TOKEN','GEMINI_API_KEY','GEMINI_MODEL','SNOWFLAKE_ACCOUNT_HOST','SNOWFLAKE_PAT','SNOWFLAKE_DATABASE','SNOWFLAKE_SCHEMA','SNOWFLAKE_WAREHOUSE','SNOWFLAKE_ROLE'];
const required=['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID',...keys];
const missing=required.filter(k=>!process.env[k]?.trim());
if(missing.length)throw Error('Missing settings: '+missing.join(', '));
if(!/^[a-f0-9]{64}$/.test(process.env.BTC_DEMO_TOKEN))throw Error('BTC_DEMO_TOKEN must be a random 64-character lowercase hexadecimal value.');
if(!/^([a-z0-9][a-z0-9-]*\.)+snowflakecomputing\.com$/i.test(process.env.SNOWFLAKE_ACCOUNT_HOST))throw Error('Invalid Snowflake account hostname.');
for(const key of ['SNOWFLAKE_DATABASE','SNOWFLAKE_SCHEMA','SNOWFLAKE_WAREHOUSE','SNOWFLAKE_ROLE'])if(!/^[A-Za-z_][A-Za-z0-9_$]{0,254}$/.test(process.env[key]))throw Error('Invalid Snowflake identifier: '+key);
if(!process.argv[2])throw Error('Expected a private temporary output file.');
await fs.writeFile(process.argv[2],JSON.stringify(Object.fromEntries(keys.map(k=>[k,process.env[k]]))),{mode:0o600});
console.log('Required settings present. Prepared private temporary secret payload.');
