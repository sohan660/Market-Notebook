import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root=new URL('../',import.meta.url);
const read=file=>fs.readFile(new URL(file,root),'utf8');
const pages=['index.html','start.html','investors.html','research.html','watchlist.html','glossary.html','about.html'];
const scripts=['script.js','research-data.js','learning-path.js','research-notes.js','watchlist.js','share.js','nav.js','quiz.js','glossary.js'];

const context={window:{}};
vm.runInNewContext(await read('research-data.js'),context);
const study=context.window.MARKET_FINANCIALS;
assert.ok(study?.companies,'Historical financial examples missing');
assert.ok(!('reviewDue' in study),'Historical data should have no review deadline');
for(const company of Object.values(study.companies)){
  const years=new Set();
  for(const row of company.annual){
    assert.ok(Number.isInteger(row.year)&&!years.has(row.year),'Invalid/duplicate year');
    years.add(row.year);
    assert.ok(row.end.startsWith(String(row.year)),'Fiscal end mismatch');
    for(const key of ['revenue','netIncome','eps'])assert.ok(Number.isFinite(row[key]),'Non-numeric financial value');
    assert.ok(row.revenue>0,'Revenue should be positive');
    assert.ok(company.sources[row.source]?.url.startsWith('https://'),'Missing historical report source');
  }
  for(const year of [2024,2025])assert.ok(years.has(year),'Comparison year missing');
}

let links=0;
for(const file of pages){
  const html=await read(file),markup=html.replace(/<script>[\s\S]*?<\/script>/g,'');
  const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,file+': duplicate IDs');
  assert.equal((html.match(/aria-current="page"/g)||[]).length,1,file+': exactly one active nav link needed');
  for(const pattern of ['href="theme.css"','src="nav.js"','class="mobile-menu-toggle"','id="site-links"','class="site-footer-links"','property="og:image"','name="twitter:card"','href="watchlist.html"','href="glossary.html"','Investor Principles</a>'])
    assert.ok(html.includes(pattern),file+': missing '+pattern);
  assert.ok(!html.includes('data-status.js')&&!html.includes('investor-data.js'),file+': obsolete live-maintenance script linked');
  for(const stale of ['href="site.css"','href="features.css"','href="enhancements.css"','href="refresh.css"'])
    assert.ok(!html.includes(stale),file+': obsolete stylesheet linked '+stale);
  const topNav=html.match(/<div class="site-links"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(topNav,file+': missing main links');
  assert.equal((topNav[1].match(/<a\b/g)||[]).length,6,file+': keep main navigation to six destinations');
  for(const m of markup.matchAll(/<(?:a|link|script|img)\b[^>]*?\b(?:href|src)="([^"]+)"/g)){
    const url=m[1];if(/^(https?:|data:|mailto:)/.test(url))continue;
    const [path,hash]=url.split('#');
    await fs.access(new URL(path||file,root));
    if(hash)assert.ok((await read(path||file)).includes('id="'+hash+'"'),file+': broken anchor '+url);
    links++;
  }
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:file});
}
for(const file of scripts)new vm.Script(await read(file),{filename:file});
const research=await read('research.html'),watch=await read('watchlist.js'),home=await read('index.html'),investors=await read('investors.html');
assert.ok(research.includes('function loadChecklist()')&&research.includes('localStorage.setItem(checklistKey()'),'Research checklist persistence missing');
assert.ok(research.includes("const checklistInputs=$$("),'Research checklist must select all five checkboxes');
assert.ok(research.includes('id="notes" role="tabpanel"')&&research.includes('id="copy-case-link"'),'Notes tab or deep link missing');
assert.ok(research.includes("query.get('company')")&&research.includes("query.get('tab')"),'Research deep links missing');
assert.ok(research.includes("const active=$$('.tab').find("),'Research case-study copy link must read the active tab list');
assert.ok(watch.includes("kind==='edit'")&&watch.includes("kind==='save'"),'Watchlist editing missing');
assert.ok(watch.includes('function parseCSV(source)')&&watch.includes("watch-import-file"),'Watchlist import missing');
const quiz=await read('quiz.js'),start=await read('start.html'),glossary=await read('glossary.html');
assert.ok(start.includes('src="quiz.js"')&&start.includes('id="quiz-results"'),'Shareable quiz UI missing');
assert.ok(quiz.includes('quiz-share')&&quiz.includes('quiz-retake'),'Quiz share/retake logic missing');
assert.equal((glossary.match(/class="glossary-term"/g)||[]).length,29,'Glossary term count changed');
assert.ok(glossary.includes('src="glossary.js"'),'Glossary search missing');
assert.ok(home.includes('id="copy-site-link"')&&home.includes('src="share.js"'),'Share link missing');
assert.ok(home.includes('id="home-updated-heading"')&&home.includes('class="home-update-grid"'),'New project feature cards missing');
assert.ok(home.includes('Share on LinkedIn'),'Homepage LinkedIn sharing link missing');
assert.ok(!home.includes('home-feedback')&&!home.includes('issues/new'),'Homepage change suggestion controls must be absent');
const about=await read('about.html');
assert.ok(about.includes('class="about-build-grid"')&&about.includes('id="contact"'),'About project skills and contact sections missing');
assert.ok(about.includes('HTML, CSS &amp; JavaScript')&&about.includes('GitHub Pages'),'About development details missing');
assert.ok(!about.includes('issues/new')&&!about.includes('Suggest a website change'),'About change suggestion controls must be absent');
assert.ok(about.includes('class="about-timeline"')&&about.includes('aria-label="Education and internship experience"'),'Original education/experience timeline missing');
assert.ok(about.includes('SUMMER INTERNSHIP · 2025')&&about.includes('During my summer internship'),'LaGuardia experience must be clearly labeled as a summer internship');
assert.ok(about.includes('LaGuardia Community College, Business Services.')&&about.includes('Franklin &amp; Marshall College.'),'Timeline entries missing');
assert.ok(!about.includes('about-background-card'),'Old education/internship cards should be removed');
const polish=await read('theme.css');
assert.ok(polish.includes('.home-update-grid')&&polish.includes('.about-build-grid')&&polish.includes('.about-timeline-entry::before'),'Refined homepage and timeline styling missing');
assert.ok(polish.includes('.site-footer-links'),'Secondary links must be in the footer');
assert.ok(!home.includes('home-lab-promo')&&!home.includes('home-glossary-cta'),'Homepage should not duplicate Research Lab and Glossary promotions');
assert.equal((home.match(/<section\b/g)||[]).length,7,'Homepage should contain seven focused sections');
assert.ok(investors.includes('class="site-breadcrumb"')&&investors.includes('aria-current="page"'),'Investor Principles breadcrumb missing');
const robots=await read('robots.txt');
assert.ok(robots.includes('Sitemap: https://sohan660.github.io/Market-Notebook/sitemap.xml'),'Robots sitemap missing');
const card=await read('assets/social-card.html');
assert.ok(card.includes('Learn investing')&&card.includes('1200px')&&card.includes('Market Notebook'),'Social preview source missing');
const renderer=await read('scripts/render-social-card.mjs');
assert.ok(renderer.includes('chromium.launch')&&renderer.includes('social-preview.png'),'Social preview renderer missing');
assert.ok(!investors.includes('13F')&&!investors.includes('MARKET_HOLDINGS'),'Investor Principles must remain evergreen');
const sitemap=await read('sitemap.xml');
assert.equal((sitemap.match(/<url>/g)||[]).length,pages.length,'Sitemap page count mismatch');
for(const p of pages){
  const url='https://sohan660.github.io/Market-Notebook/'+(p==='index.html'?'':p);
  assert.ok(sitemap.includes('<loc>'+url+'</loc>'),'Missing sitemap URL '+url);
}
const png=await fs.readFile(new URL('social-preview.png',root));
assert.equal(png.subarray(1,4).toString(),'PNG');
assert.equal(png.readUInt32BE(16),1200);
assert.equal(png.readUInt32BE(20),630);
console.log('PASS: seven pages, six-link nav, simplified homepage, consolidated theme, historical data, core tools, preview, robots and '+links+' internal links/assets.');
