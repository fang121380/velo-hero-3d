/* Exact seeded per-stage aggregate comparison; art-only work must keep schedule and categories. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const [beforePath,afterPath]=process.argv.slice(2);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const before=read(beforePath),after=read(afterPath);
assert.equal(before.length,5);assert.equal(after.length,5);
for(let i=0;i<before.length;i++)assert.deepEqual(after[i],before[i],'Natural seeded spawn signature changed for map '+i);
console.log('All five seeded spawn aggregate signatures identical: pickups, non-dynamic hazards, moving variants, ten ride families, rooftop variants and intentional nonspawned aliases');
