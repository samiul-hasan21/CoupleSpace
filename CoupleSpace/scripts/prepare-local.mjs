import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
function run(...args) {
  const result=spawnSync(process.execPath,args,{stdio:'inherit'})
  if(result.error)throw result.error
  if(result.status!==0)process.exit(result.status??1)
}
const config='dist/server/wrangler.json'
if(!existsSync(config)) run('scripts/run-framework.mjs','build')
const migrations=['0000_sour_the_spike.sql','0001_slim_eternals.sql']
// This release has only CREATE statements. Keep the original SQL unchanged.
const sql=migrations.map(file=>readFileSync('drizzle/'+file,'utf8'))
 .join('\n').replaceAll('--> statement-breakpoint','\n')
 .replaceAll('CREATE TABLE ','CREATE TABLE IF NOT EXISTS ')
 .replaceAll('CREATE UNIQUE INDEX ','CREATE UNIQUE INDEX IF NOT EXISTS ')
mkdirSync('.sites-runtime',{recursive:true})
const bootstrap='.sites-runtime/local-init.sql'
writeFileSync(bootstrap,sql)
run('--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config',config,'--persist-to','.wrangler/state','--file',bootstrap)
console.log('Local database ready. Once the development server starts, open http://127.0.0.1:5173/signin-with-chatgpt?return_to=/')
