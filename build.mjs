import { createHash } from 'node:crypto';
import {readFile,writeFile,mkdir,cp,rm} from 'node:fs/promises';
import {Liquid} from 'liquidjs';
import {marked} from 'marked';
import YAML from 'yaml';
const old='content', out='dist';
const read=p=>readFile(`${old}/${p}`,'utf8');
const strip=s=>s.replace(/^---\n[\s\S]*?\n---\n/,'');
const liquid=new Liquid(); liquid.registerFilter('relative_url',v=>v); 
const resume=YAML.parse(await read('_data/resume.yml'));
const render=s=>liquid.parseAndRender(s,{site:{data:{resume}}});
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
for(const dir of ['assets','photos']) await cp(`${old}/${dir}`,`${out}/${dir}`,{recursive:true});
// The 51 MiB model remains on the backend, outside Workers' asset-size limit.
const model=JSON.parse(await readFile('gan-model.json','utf8'));
if (!/^[a-f0-9]{64}$/.test(model.sha256)) throw new Error('Invalid GAN model SHA-256');
const weightsUrl=`/assets/models/gan-generator-weights-${model.sha256.slice(0,16)}.json`;
if (model.backend_url !== weightsUrl) throw new Error('GAN model URL does not match its SHA-256');
let css=await read('assets/css/style.scss'); css=css.slice(css.indexOf(':root'),css.indexOf('.container {')) + css.slice(css.indexOf('.gan-demo {'),css.indexOf('.grid {')) + css.slice(css.indexOf('.steg-demo {'),css.indexOf('.photo-album {'));
css=css.replace(/:root\s*\{[^]*?\}/,':root { --bg:#101715; --panel:#17211b; --panel-border:#34433a; --text:#e8ede9; --muted:#9baea3; --accent:#bbec9a; --accent-strong:#d0f6b7; }');
css += '\n' + await readFile('site.css','utf8');
const cssAsset = `/assets/css/site-${createHash('sha256').update(css).digest('hex').slice(0,12)}.css`;
await writeFile(`${out}${cssAsset}`, css);
await writeFile(`${out}/assets/css/site.css`, css);
const projects=[
['collision-lab','Collision Lab','PyTorch · TypeScript · robot simulation','Edit an arena, collect random walks, compare collision predictors, and use a trained model to steer toward goals.'],
['gan-mnist','GAN MNIST Generator','PyTorch · JavaScript · neural networks','A trained generative adversarial network, reconstructed in the browser.'],
['binary-fuzzer','Mutation-Based Binary Fuzzer','Python · JavaScript · systems testing','Deterministic binary mutations, crash discovery, and reproducible results.'],
['steganography','Image Steganography','C# · JavaScript · image processing','Hide and recover text in images, locally in your browser.']];
const cards=projects.map(([slug,name,tech,desc],i)=>`<a class="project-row" href="/projects/${slug}/"><span class="index">0${i+1}</span><div><p class="meta">${tech}</p><h2>${name}</h2><p>${desc}</p></div><span class="arrow" aria-hidden="true">↗</span></a>`).join('');
async function page(path,title,content,section='',extra=''){
const dir=`${out}/${path}`; await mkdir(dir,{recursive:true});
const nav=[['projects','Projects'],['experience','Experience'],['about','About']].map(([s,t])=>`<a href="/${s}/" ${s===section?'aria-current="page"':''}>${t}</a>`).join('');
await writeFile(`${dir}/index.html`,`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Ross Douglas — software engineering, DevSecOps, and interactive technical projects."><title>${title} · Ross Douglas</title>${extra}<link rel="stylesheet" href="${cssAsset}"></head><body><a class="skip" href="#content">Skip to content</a><header class="site-header"><a class="wordmark" href="/">Ross Douglas<span> / Portfolio</span></a><nav aria-label="Main navigation">${nav}</nav></header><main id="content">${content}</main><footer><span>Ross Douglas · Dallas, Texas</span><a href="mailto:${resume.email}">Get in touch ↗</a><a href="https://github.com/rdougla3">GitHub ↗</a></footer></body></html>`);
}
await page('','Portfolio',`<section class="hero"><p class="eyebrow">SOFTWARE ENGINEER / DALLAS, TEXAS</p><h1>Ross Douglas<span>Software, systems<br> & experiments.</span></h1><p class="lead">Full-stack software engineer building enterprise DevSecOps platform tools for Systemically Important Financial Market Utilities.</p><div class="actions"><a class="button primary" href="/projects/">Explore projects ↗</a><a class="button" href="/experience/">View experience</a></div></section><section><div class="section-heading"><h2>Selected projects</h2><span class="meta">01 — 04 / Interactive experiments</span></div>${cards}</section><section class="about-note"><p class="eyebrow">BEYOND THE CODE</p><h2>Building things. Solving problems.</h2><p>Drone racing, Dallas Makerspace, climbing, painting miniatures, and other maker projects.</p><a href="/about/">A little more about me ↗</a></section>`);
await page('projects','Projects',`<div class="page-heading"><p class="eyebrow">WORK / EXPERIMENTS</p><h1>Projects</h1><p class="lead">Highlights from coursework, independent builds, and technical experiments.</p></div>${cards}`,'projects');
const source=(await read('projects.md')).replaceAll('/assets/models/gan-generator-weights.json',weightsUrl);
const panels=[...source.matchAll(/<article class="project-panel[^]*?<div class="project-panel-body"[^>]*>([^]*?)\n    <\/div>\n  <\/article>/g)];
for(let i=0;i<panels.length;i++){
const [slug,name,tech]=projects[i+1];
const scripts=i===0?['gan-demo']:i===1?['fuzzer-demo']:['steganography-codec','steganography-demo'];
await page(`projects/${slug}`,name,`<a class="back" href="/projects/">← All projects</a><div class="page-heading"><p class="eyebrow">${tech}</p><h1>${name}</h1></div><article class="project-content">${await render(panels[i][1])}</article>${scripts.map(s=>`<script src="/assets/js/${s}.js" defer></script>`).join('')}`,'projects');
}
await page('projects/collision-lab','Collision Lab',`<a class="back" href="/projects/">← All projects</a><div class="page-heading"><p class="eyebrow">PYTORCH / TYPESCRIPT / ROBOT SIMULATION</p><h1>Collision Lab</h1><p class="lead">Collect, train, and test.</p></div><article class="project-content"><p>A TypeScript robot simulator with Python/PyTorch training and browser inference. Edit an arena, collect random walks, compare feedforward, RNN, and GRU collision predictors, then use a trained model to steer toward goals.</p><p>The browser and headless collector share the same deterministic physics core.</p><div class="actions"><a class="button primary" href="/lab/">Launch Collision Lab ↗</a><a class="button" href="https://github.com/rdougla3/collision-lab">View source ↗</a></div><div class="process"><section><span class="eyebrow">01 / COLLECT</span><h2>Build an arena</h2><p>Edit the layout and collect a dataset of random-walk episodes.</p></section><section><span class="eyebrow">02 / TRAIN</span><h2>Learn collision patterns</h2><p>Balance training targets and compare feedforward, RNN, and GRU models.</p></section><section><span class="eyebrow">03 / TEST</span><h2>Steer toward a goal</h2><p>Inspect candidate collision scores and run the trained model in the browser.</p></section></div><h2>The shared experiment</h2><p>The bundled example includes 10,000 episodes and 326,780 decisions, a 50/50 balance plan, and a feedforward network with widths 32 and 16. New browser experiments are saved in this browser.</p></article>`,'projects');
await page('experience','Experience',await render(strip(await read('experience.html'))),'experience','<link rel="stylesheet" href="/assets/css/resume.css"><script src="/assets/js/resume.js" defer></script>');
const photos=YAML.parse(await read('_data/photos.yml'));
const known=new Set(photos.flatMap(p=>[p.src,p.preview]));
const {readdir}=await import('node:fs/promises');
for(const name of await readdir(`${old}/assets/images/album`))if(!known.has('/assets/images/album/'+name))photos.push({src:'/assets/images/album/'+name,preview:'/assets/images/album/'+name,alt:'Maker projects and life outside work'});
const gallery=`<section class="photo-album"><h2>Outside of work</h2><p>Miniatures, climbing, makerspace projects. Select a photo to view the original.</p><div class="photo-grid">${photos.map(p=>`<a href="${p.src}"><img src="${p.preview}" alt="${p.alt}" loading="lazy" width="${p.width||1200}" height="${p.height||1200}"></a>`).join('')}</div></section>`;
await page('about','About',marked.parse(strip(await read('about.md')).replace('{% include photo-album.html %}',gallery)),'about');
await page('resume','Experience','<meta http-equiv="refresh" content="0;url=/experience/"><a href="/experience/">View experience</a>');
await writeFile(`${out}/404.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · Ross Douglas</title><link rel="stylesheet" href="${cssAsset}"><main><h1>Page not found</h1><a href="/">Return to the portfolio</a></main></html>`);
console.log(`Built ${projects.length} project pages, home, projects, experience, about, and resume redirect.`);
await cp('cloudflare/headers',`${out}/_headers`);
console.log(`GAN weights remain on the backend at ${weightsUrl}`);
