import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reference = path.join(root, 'vendor/activetheory');
const source = reference;
const publicDir = path.join(root, 'public');
const report = JSON.parse(await fs.readFile(path.join(root, '.artifacts/adaptation-manifest.json')));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const app = await fs.readFile(path.join(publicDir, 'assets/js/app.1780406240914.js'), 'utf8');
assert.equal(sha(app), report.runtimeSHA256);
const files = await fs.readdir(path.join(source, 'modules'));
for (const module of report.preservedModules) {
  const original = (await fs.readFile(path.join(source, 'modules', files.find(file => file.endsWith(`-${module.name}.js`))), 'utf8')).trim();
  assert.ok(app.includes(original), module.name);
}
// 原版的全部相机、网格变换、粒子行为、材质参数与文字动画样式均逐字段比较。
const originalUIL = JSON.parse(await fs.readFile(path.join(source, 'uil.1780406240914.json')));
const brandedUIL = JSON.parse(await fs.readFile(path.join(publicDir, 'assets/data/uil.1780406240914.json')));
const allowed = new Set(report.contentFields.map(field => field.key));
function verifyMotionFields(candidate) {
  assert.deepEqual(Object.keys(candidate), Object.keys(originalUIL));
  let count = 0;
  for (const key of Object.keys(originalUIL)) {
    if (allowed.has(key)) continue;
    assert.deepEqual(candidate[key], originalUIL[key], key); count++;
  }
  return count;
}
// 检查器必须拒绝被改动的相机参数，不只是接受自己的输出。
const invalidUIL = structuredClone(brandedUIL);
const cameraKey = Object.keys(originalUIL).find(key => key.startsWith('CAMERA_'));
invalidUIL[cameraKey] = [9, 9, 9];
assert.throws(() => verifyMotionFields(invalidUIL));
const preservedFields = verifyMotionFields(brandedUIL);
assert.equal(sha(await fs.readFile(path.join(publicDir, 'assets/shaders/compiled.vs'))), report.shaders.sha256);
const projects = JSON.parse(await fs.readFile(path.join(publicDir, 'remote/cms/projects-dev.json')));
assert.equal(projects.length, 14); assert.equal(new Set(projects.map(p => p.slug)).size, 14);
assert.equal(new Set(projects.map(p => p.video.url)).size, 14, '当前卡片媒体标识必须独立');
const externalLinks = {
  hoilamo: 'https://www.hoilamo.com/',
  'felseka-academy': 'https://www.felseka-academy.com/',
  'gp-store': 'https://shop-v1s.vercel.app/',
  aftekasa: 'https://aftekasa.mordesu.tech/',
  'mhm-academy': 'https://www.mhm-online-school.com/',
  'rehla-aseer': 'https://rehla-aseer.vercel.app/',
  'hawai-gar': 'https://www.hawaigar.com/',
  zedny: 'https://zedny.mordesu.tech/',
  'dr-gamer': 'https://www.dr-gamer.net/',
  abusreelaw: 'https://www.abusreelaw.com/',
  alkian: 'https://alkian.vercel.app/',
  'dr-mohamed-seada': 'https://mohamed-seada.vercel.app/',
  'e-score-lms': 'https://e-score-lms.vercel.app/',
  'forsan-tarekh': 'https://forsan-tarekh.vercel.app/'
};
for (const project of projects) {
  if (externalLinks[project.slug]) assert.equal(project.projectURL, externalLinks[project.slug]);
  else assert.match(project.projectURL, /^https:\/\/github\.com\/Snychng/);
  const media = [project.video.url, project.video.thumbnail];
  if (project.projectLogo?.url) media.push(project.projectLogo.url);
  for (const url of media) {
    assert.ok((await fs.stat(path.join(publicDir, url))).isFile(), url);
    assert.ok(!/\.mp4|remote\/media/.test(url));
  }
}
const gpStore = projects.find(p => p.slug === 'gp-store');
assert.ok(gpStore, 'GP Store 卡片存在');
assert.equal(gpStore.name, 'GP Store');
assert.equal(gpStore.clientName, 'Gaming / E-commerce');
assert.equal(gpStore.priority, 1);
assert.equal(gpStore.projectLogo, undefined);
const felseka = projects.find(p => p.slug === 'felseka-academy');
assert.ok(felseka, 'felseka academy 卡片存在');
assert.equal(felseka.name, 'felseka academy');
assert.equal(felseka.clientName, 'Education / Media Production');
assert.equal(felseka.priority, 2);
assert.equal(felseka.projectLogo, undefined);
const hoilamo = projects.find(p => p.slug === 'hoilamo');
assert.ok(hoilamo, 'Hoilamo 卡片存在');
assert.equal(hoilamo.clientName, 'E-commerce / Coffee Brand');
assert.equal(hoilamo.priority, 3);
assert.equal(hoilamo.projectLogo, undefined);
const aftekasa = projects.find(p => p.slug === 'aftekasa');
assert.ok(aftekasa, 'aftekasa 卡片存在');
assert.equal(aftekasa.name, 'aftekasa');
assert.equal(aftekasa.clientName, 'Education / E-Learning');
assert.equal(aftekasa.priority, 4);
assert.equal(aftekasa.projectLogo, undefined);
const mhm = projects.find(p => p.slug === 'mhm-academy');
assert.ok(mhm, 'MHM Academy 卡片存在');
assert.equal(mhm.name, 'MHM Academy');
assert.equal(mhm.clientName, 'Education / E-Learning');
assert.equal(mhm.priority, 7);
assert.equal(mhm.projectLogo, undefined);
const rehla = projects.find(p => p.slug === 'rehla-aseer');
assert.ok(rehla, 'rehla aseer 卡片存在');
assert.equal(rehla.name, 'rehla aseer');
assert.equal(rehla.clientName, 'Education / History');
assert.equal(rehla.priority, 6);
assert.equal(rehla.projectLogo, undefined);
const hawai = projects.find(p => p.slug === 'hawai-gar');
assert.ok(hawai, 'Hawai GAR 卡片存在');
assert.equal(hawai.name, 'Hawai GAR');
assert.equal(hawai.clientName, 'Construction / Engineering');
assert.equal(hawai.priority, 5);
assert.equal(hawai.projectLogo, undefined);
const zedny = projects.find(p => p.slug === 'zedny');
assert.ok(zedny, 'zedny 卡片存在');
assert.equal(zedny.name, 'zedny');
assert.equal(zedny.clientName, 'Education / E-Learning');
assert.equal(zedny.priority, 8);
assert.equal(zedny.projectLogo, undefined);
const drGamer = projects.find(p => p.slug === 'dr-gamer');
assert.ok(drGamer, 'dr gamer 卡片存在');
assert.equal(drGamer.name, 'dr gamer');
assert.equal(drGamer.clientName, 'gaming / E-commerce');
assert.equal(drGamer.priority, 9);
assert.equal(drGamer.projectLogo, undefined);
const abusree = projects.find(p => p.slug === 'abusreelaw');
assert.ok(abusree, 'abusreelaw 卡片存在');
assert.equal(abusree.name, 'abusreelaw');
assert.equal(abusree.clientName, 'Legal Services / Law & Attorney');
assert.equal(abusree.priority, 10);
assert.equal(abusree.projectLogo, undefined);
const alkian = projects.find(p => p.slug === 'alkian');
assert.ok(alkian, 'alkian 卡片存在');
assert.equal(alkian.name, 'alkian');
assert.equal(alkian.clientName, 'Health & Wellness / Training');
assert.equal(alkian.priority, 11);
assert.equal(alkian.projectLogo, undefined);
const seada = projects.find(p => p.slug === 'dr-mohamed-seada');
assert.ok(seada, 'dr-mohamed seada 卡片存在');
assert.equal(seada.name, 'dr-mohamed seada');
assert.equal(seada.clientName, 'Education / Special Education & Speech Therapy');
assert.equal(seada.priority, 12);
assert.equal(seada.projectLogo, undefined);
const eScore = projects.find(p => p.slug === 'e-score-lms');
assert.ok(eScore, 'e score lms 卡片存在');
assert.equal(eScore.name, 'e score lms');
assert.equal(eScore.clientName, 'Education / E-Learning');
assert.equal(eScore.priority, 13);
assert.equal(eScore.projectLogo, undefined);
const forsan = projects.find(p => p.slug === 'forsan-tarekh');
assert.ok(forsan, 'forsan tarekh 卡片存在');
assert.equal(forsan.name, 'forsan tarekh');
assert.equal(forsan.clientName, 'Education / E-Learning');
assert.equal(forsan.priority, 14);
assert.equal(forsan.projectLogo, undefined);
for (const filename of ['scripts/build.mjs', 'scripts/server.mjs', 'public/assets/js/app.1780406240914.js']) execFileSync(process.execPath, ['--check', path.join(root, filename)]);
const base = process.env.PREVIEW_URL || 'http://localhost:4199';
assert.equal((await fetch(base + '/work/felseka-academy')).status, 200);
const response = await fetch(base + '/assets/geometry/daily/monogram-home.json'); assert.equal(response.status, 200);
assert.ok((await response.json()).position.length > 1000);
const wordmark = await fetch(base + '/assets/geometry/daily/monogram-wordmark.json'); assert.equal(wordmark.status, 200);
assert.ok((await wordmark.json()).position.length > 1000);
const aboutLogo = await fetch(base + '/assets/geometry/daily/monogram-about-logo.json'); assert.equal(aboutLogo.status, 200);
assert.ok((await aboutLogo.json()).position.length > 1000);
const glow = await fetch(base + '/assets/daily/soft-glow.js'); assert.equal(glow.status, 200);
assert.match(await glow.text(), /cur-confetti/);
const codeField = await fetch(base + '/assets/daily/code-field.js'); assert.equal(codeField.status, 200);
const codeFieldSource = await codeField.text();
assert.match(codeFieldSource, /code-field/);
assert.match(codeFieldSource, /DELAY_MS/);
assert.match(codeFieldSource, /INTRO_MS/);
assert.match(codeFieldSource, /introAmount/);
assert.match(codeFieldSource, /scrollMotion/);
assert.match(codeFieldSource, /parallax/);
assert.match(codeFieldSource, /depth/);
const sheen = await fetch(base + '/assets/daily/wordmark-sheen.js'); assert.equal(sheen.status, 200);
assert.match(await sheen.text(), /uSettle/);
const mobileWordmark = await fetch(base + '/assets/daily/mobile-wordmark.js'); assert.equal(mobileWordmark.status, 200);
const mobileWordmarkSource = await mobileWordmark.text();
assert.match(mobileWordmarkSource, /PHONE_MAX/);
assert.match(mobileWordmarkSource, /5\.64/);
const mobileSmooth = await fetch(base + '/assets/daily/mobile-smooth.js'); assert.equal(mobileSmooth.status, 200);
assert.match(await mobileSmooth.text(), /setPixelRatio|setDPR|DPR/);
const page = await fetch(base + '/');
const html = await page.text();
assert.match(html, /assets\/daily\/soft-glow\.js/);
assert.match(html, /assets\/daily\/code-field\.js/);
assert.match(html, /assets\/daily\/wordmark-sheen\.js/);
assert.match(html, /assets\/daily\/mobile-wordmark\.js/);
assert.match(html, /assets\/daily\/mobile-smooth\.js/);
const plate = await fetch(base + '/assets/daily/memory-video.js'); assert.equal(plate.status, 200);
const plateSource = await plate.text();
assert.match(plateSource, /HomeVideoShader/);
assert.match(plateSource, /assets\/video\/ved\.mp4/);
assert.match(plateSource, /__memoryReady/);
assert.match(plateSource, /playsinline/);
assert.match(plateSource, /nabd-elwatan\.com\/mordesu-studio-/);
assert.match(html, /assets\/daily\/memory-video\.js/);
const chrome = await fetch(base + '/assets/daily/hide-chrome.js'); assert.equal(chrome.status, 200);
const chromeSource = await chrome.text();
assert.match(chromeSource, /Previous Song/);
assert.match(chromeSource, /ChatDOM/);
assert.match(html, /assets\/daily\/hide-chrome\.js/);
const glass = await fetch(base + '/assets/daily/glass-column.js'); assert.equal(glass.status, 200);
const glassSource = await glass.text();
assert.match(glassSource, /SpineShader/);
assert.match(glassSource, /glassFilm/);
assert.match(html, /assets\/daily\/glass-column\.js/);
assert.match(glassSource, /FlowerParticle/);
const stars = await fetch(base + '/assets/daily/work-stars.js'); assert.equal(stars.status, 200);
const starSource = await stars.text();
assert.match(starSource, /starCore/);
assert.match(html, /assets\/daily\/work-stars\.js/);
const jellyStars = await fetch(base + '/assets/daily/jelly-stars.js'); assert.equal(jellyStars.status, 200);
const jellyStarSource = await jellyStars.text();
assert.match(jellyStarSource, /JellyShader/);
assert.match(jellyStarSource, /jellyStarCore/);
assert.match(html, /assets\/daily\/jelly-stars\.js/);
const ceiling = await fetch(base + '/assets/daily/ceiling-mark.js'); assert.equal(ceiling.status, 200);
const ceilingSource = await ceiling.text();
assert.match(ceilingSource, /CleanRoom/);
assert.match(ceilingSource, /ceiling-m\.jpg/);
assert.match(html, /assets\/daily\/ceiling-mark\.js/);
const ceilingImage = await fetch(base + '/assets/daily/ceiling-m.jpg'); assert.equal(ceilingImage.status, 200);
const cageLogo = await fetch(base + '/assets/daily/cage-logo.js'); assert.equal(cageLogo.status, 200);
const cageLogoSource = await cageLogo.text();
assert.match(cageLogoSource, /TreeScene/);
assert.match(cageLogoSource, /LogoParticleShader/);
assert.match(cageLogoSource, /cage-logo\.json/);
assert.match(cageLogoSource, /facebook\.com\/profile\.php\?id=61562686209159/);
assert.match(cageLogoSource, /LET'S CONNECT/);
assert.match(cageLogoSource, /cage-connect/);
assert.match(cageLogoSource, /projectSticker|STICKER/);
assert.match(html, /assets\/daily\/cage-logo\.js/);
const cageGeometry = await fetch(base + '/assets/geometry/daily/cage-logo.json'); assert.equal(cageGeometry.status, 200);
const labNoLink = await fetch(base + '/assets/daily/lab-no-link.js'); assert.equal(labNoLink.status, 200);
const labNoLinkSource = await labNoLink.text();
assert.match(labNoLinkSource, /CleanRoom/);
assert.match(labNoLinkSource, /__clickCallback/);
assert.match(html, /assets\/daily\/lab-no-link\.js/);
const footerCredit = await fetch(base + '/assets/daily/footer-credit.js'); assert.equal(footerCredit.status, 200);
const footerCreditSource = await footerCredit.text();
assert.match(footerCreditSource, /© 2027 Mordesu Studio/);
assert.match(footerCreditSource, /Tax Registration Number: 101439954/);
assert.match(footerCreditSource, /mordesu-bodoni/);
assert.match(html, /assets\/daily\/footer-credit\.js/);
assert.match(await (await fetch(base + '/assets/daily/footer-credit.js')).text(), /phoneLayout/);
assert.equal((await fetch(base + '/assets/daily/bodoni-moda-italic.ttf')).status, 200);
const audioToggle = await fetch(base + '/assets/daily/audio-toggle.js'); assert.equal(audioToggle.status, 200);
const audioToggleSource = await audioToggle.text();
assert.match(audioToggleSource, /audio-toggle/);
assert.match(audioToggleSource, /Global\/audioEnabled/);
assert.match(audioToggleSource, /backdrop-filter/);
assert.match(audioToggleSource, /SHOW_DELAY_MS\s*=\s*4000/);
assert.match(audioToggleSource, /is-visible/);
assert.match(audioToggleSource, /phoneLayout/);
assert.match(audioToggleSource, /silencePhone/);
assert.match(audioToggleSource, /is-phone-hidden/);
assert.match(audioToggleSource, /ensureDesktopMusic/);
assert.match(audioToggleSource, /wantMusic/);
assert.match(audioToggleSource, /resumeAudio/);
assert.match(audioToggleSource, /unlockEngine/);
assert.match(audioToggleSource, /BXRDVJA - Ghost Cities/);
assert.match(html, /assets\/daily\/audio-toggle\.js/);
assert.match(html, /<title>Mordesu Studio \| Web Design &amp; Development Studio<\/title>|<title>Mordesu Studio \| Web Design & Development Studio<\/title>/);
assert.match(html, /content="Mordesu Studio \| Web Design &amp; Development Studio"|content="Mordesu Studio \| Web Design & Development Studio"/);
assert.match(html, /turn bold ideas into powerful digital experiences/);
assert.equal((await fetch(base + '/assets/meta/favicon-32x32.png')).status, 200);
assert.equal((await fetch(base + '/assets/meta/favicon-16x16.png')).status, 200);
assert.equal((await fetch(base + '/assets/meta/apple-touch-icon.png')).status, 200);
const film = await fetch(base + '/assets/video/ved.mp4', { headers: { Range: 'bytes=0-15' } });
assert.equal(film.status, 206);
const referenceShader = await fetch(base + '/assets/shaders/compiled.vs'); assert.equal(sha(Buffer.from(await referenceShader.arrayBuffer())), report.shaders.sha256);
const worker = await fetch(base + '//assets/geometry/home/jellyfish.bin', { headers: { Range: 'bytes=0-63' } });
assert.equal(worker.status, 206); assert.equal((await worker.arrayBuffer()).byteLength, 64);
const post = async (action, data) => {
  const r = await fetch(base + '/api/assistant/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  assert.equal(r.status, 200); return r.json();
};
const { id } = await post('createThread');
await post('createMessage', { threadId: id, content: 'hoilamo' });
assert.equal((await post('createRun', { threadId: id })).slug, 'hoilamo');
assert.ok((await post('listMessage', { threadId: id })).text.length > 30);
await fs.writeFile(path.join(root, '.artifacts/static-verification.json'), JSON.stringify({ passed: true, preservedModules: report.preservedModules.length, preservedUILFields: preservedFields, replacedContentFields: allowed.size, shadersIdentical: true, projectMedia: 14, services: ['deep-link', 'geometry', 'shader-readback', 'worker-range', 'local-search'] }, null, 2));
console.log(`通过：${report.preservedModules.length} 个原版模块、${preservedFields} 项原版参数、GLSL 回读、14 项媒体、深链接、worker 资源与本地检索。`);
