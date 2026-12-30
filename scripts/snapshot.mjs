import {createHash} from 'node:crypto';
// Compact JSON, key names sorted lexicographically at every object level.
// Arrays preserve their source ordering. UTF-8, no trailing newline.
export function canonical(value){
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value!==null&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
export function makeSnapshot(archive){
 const bytes=canonical(archive);
 const sha256=createHash('sha256').update(bytes,'utf8').digest('hex');
 return {bytes,proof:{schema:'beyond-the-commit/archive-v1',algorithm:'SHA-256',encoding:'canonical JSON (sorted object keys; array order preserved; UTF-8; no trailing newline)',scope:'Curated archive entries only. Excludes GitHub activity, visitor questions, reflections and capsule notes.',entryCount:archive.length,sha256,memo:'beyond-the-commit:2026:sha256:'+sha256}};
}
function quote(s){return "'"+String(s).replaceAll("'","''")+"'";}
export function seedSQL(archive,proof){
 const rows=archive.map(e=>'  ('+[proof.sha256,e.id,e.title,e.category,e.date].map(quote).join(', ')+')').join(',\n');
 return `-- Beyond the Commit 2026: generated, idempotent snapshot seed.
-- Run in your designated database/schema with a provisioning role.
-- Select an existing warehouse, database and schema first.
CREATE TABLE IF NOT EXISTS BTC_ARCHIVE_ENTRIES (
  SNAPSHOT_SHA256 VARCHAR(64) NOT NULL,
  ENTRY_ID VARCHAR NOT NULL,
  TITLE VARCHAR NOT NULL,
  CATEGORY VARCHAR NOT NULL,
  PERIOD_LABEL VARCHAR NOT NULL,
  PRIMARY KEY (SNAPSHOT_SHA256, ENTRY_ID)
);

MERGE INTO BTC_ARCHIVE_ENTRIES AS target
USING (
  SELECT column1 AS SNAPSHOT_SHA256, column2 AS ENTRY_ID, column3 AS TITLE,
         column4 AS CATEGORY, column5 AS PERIOD_LABEL
  FROM VALUES
${rows}
) AS source ON target.SNAPSHOT_SHA256 = source.SNAPSHOT_SHA256 AND target.ENTRY_ID = source.ENTRY_ID
WHEN MATCHED THEN UPDATE SET TITLE=source.TITLE, CATEGORY=source.CATEGORY, PERIOD_LABEL=source.PERIOD_LABEL
WHEN NOT MATCHED THEN INSERT (SNAPSHOT_SHA256, ENTRY_ID, TITLE, CATEGORY, PERIOD_LABEL)
VALUES (source.SNAPSHOT_SHA256, source.ENTRY_ID, source.TITLE, source.CATEGORY, source.PERIOD_LABEL);

-- Expected: ${archive.length} rows for this snapshot, no private metrics.
SELECT CATEGORY, PERIOD_LABEL, COUNT(*) AS ENTRY_COUNT
FROM BTC_ARCHIVE_ENTRIES WHERE SNAPSHOT_SHA256 = '${proof.sha256}'
GROUP BY CATEGORY, PERIOD_LABEL ORDER BY CATEGORY, PERIOD_LABEL;
`;
}
