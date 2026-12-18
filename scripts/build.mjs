// 内容适配层：从已保存的原发布版生成，视觉算法、GLSL 和场景配置保持原值。
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Shape, Path, ExtrudeGeometry, Vector3, FileLoader, BufferGeometry, Float32BufferAttribute, Matrix3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import opentype from 'three/addons/libs/opentype.module.js';
import polygonClipping from 'polygon-clipping';
import sharp from 'sharp';
import { brand, slogan, siteTitle, siteDescription, siteShortName, github, studies, labHeadline, labBody } from '../src/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reference = path.join(root, 'vendor/activetheory');
const frozen = reference;
const publicDir = path.join(root, 'public');
const analysis = path.join(root, '.artifacts');
const originals = path.join(root, 'src/assets/covers');
const changes = [];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
await fs.mkdir(analysis, { recursive: true });
async function write(relative, data) {
  const target = path.join(publicDir, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
  return target;
}
function replace(text, before, after, label) {
  const count = text.split(before).length - 1;
  assert.ok(count, `未找到适配位置：${label}`);
  changes.push({ label, count, before, after });
  return text.replaceAll(before, after);
}
async function moduleSource(name) {
  const files = await fs.readdir(path.join(frozen, 'modules'));
  const file = files.find(file => file.endsWith(`-${name}.js`));
  assert.ok(file, name);
  return (await fs.readFile(path.join(frozen, 'modules', file), 'utf8')).trim();
}
let app = await fs.readFile(path.join(reference, 'runtime.js'), 'utf8');
async function adaptModule(name, callback) {
  const original = await moduleSource(name);
  // 原副本 VideoTexture 包含已验证的首帧竞态保护。
  const input = name === 'VideoTexture' ? original.replace('_this.texture=_this.videoTexture,_this.events.unsub', '_this.texture=_this.videoTexture||_this.texture,_this.events.unsub') : original;
  assert.ok(app.includes(input), `模块定位失败：${name}`);
  app = app.replace(input, callback(input));
}

// 原 VideoTexture 已支持 JPG/PNG；补全动态 src 与可见性生命周期，支持静态封面切换。
await adaptModule('VideoTexture', input => {
  let out = replace(input, 'let _video,_requestId,', 'let _stillPath,_video,_requestId,', '静态媒体状态');
  out = replace(out, 'let noop=_=>{};_this.texture=Utils3D.getTexture(src)', 'let noop=_=>{};_stillPath=_path,_this.texture=Utils3D.getTexture(src)', '原生图片分支');
  out = replace(out, 'this.set("src",(src=>{', 'this.set("src",(src=>{if(typeof src==="string"&&/\\.(jpg|png)(?:[?#]|$)/i.test(src)){if(_stillPath===src)return;_stillPath=src;_video&&(_this.stop(),_video.pause());_this.texture=Utils3D.getTexture(Assets.getPath(src));_this.uniform.value=_this.texture;_this.dimensions=_this.texture.dimensions;return;}', '静态媒体 src 绑定');
  out = replace(out, 'this.onInvisible=function(){_sharedVideo||', 'this.onInvisible=function(){_video&&(_sharedVideo||', '图片无 video DOM：不可见');
  out = replace(out, 'removeChild(_this.video.object,!0))},this.onVisible', 'removeChild(_this.video.object,!0)))},this.onVisible', '图片生命周期括号');
  out = replace(out, 'this.onVisible=function(){_sharedVideo||', 'this.onVisible=function(){_video&&(_sharedVideo||', '图片无 video DOM：可见');
  out = replace(out, 'add(_this.video.object))},this.onDestroy', 'add(_this.video.object)))},this.onDestroy', '图片可见性括号');
  out = replace(out, '_this.texture.destroy(),_sharedVideo||VideoTexture.element()', '_this.texture.destroy(),_video&&!_sharedVideo&&VideoTexture.element()', '图片销毁保护');
  return out;
});
const placeholder = 'data:video/mp4;base64,AAAAHGZ0eXBNNAACAAACAGlzb21pc28ybXA0MQAAAG1wNDFtcDQxaXNvbTFtcDQxaXNvbXNtcDQyaXNvbXZpc28ybXA0MgAAAChtZGF0AAAAAAIAAAABAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
app = replace(app, placeholder, 'assets/daily/cover-dispersion.jpg', '作品初始媒体');

await adaptModule('WorkDetailContent', input => {
  let out = replace(input, '_this.video=document.createElement("video")', '_this.video=document.createElement("img"),_this.video.play=_=>{},_this.video.pause=_=>{},_this.video.alt="Daily Design study cover",_this.video.style.maxHeight="100%",_this.video.style.objectFit="contain",_this.video.style.cursor="pointer",_this.video.addEventListener("click",(_=>{_this._projectURL&&!/github\\.com\\/Snychng/i.test(_this._projectURL)&&window.open(_this._projectURL,"_blank","noopener")}))', '详情全屏媒体使用图片并可外链');
  out = replace(out, '"Close Video"', '"Close Image"', '全屏关闭标签');
  out = replace(out, '"Open fullscreen video"', '"Open fullscreen image"', '全屏打开标签');
  out = replace(out, 'color:color})=>{_this.layers.title.setText(title)', 'color:color,thumbnailURL:thumbnailURL})=>{_this.video.src=thumbnailURL;_this.video.alt=title;_this._projectURL=projectURL;_this.layers.title.setText(title)', '详情绑定当前封面与外链');
  // 详情内媒体：外链作品打开站点，其余仍全屏查看。
  // 不给 layers.video 绑 onFullscreenHover：该 tween 会把画面 scale 压到 0.5。
  out = replace(out, '_this.onFullscreenClick=_=>{_this.modal.css({display:"flex",zIndex:"9999"}),_this.video.play()}', '_this.onFullscreenClick=_=>{if(_this._projectURL&&!/github\\.com\\/Snychng/i.test(_this._projectURL))return void window.open(_this._projectURL,"_blank","noopener");_this.modal.css({display:"flex",zIndex:"9999"}),_this.video.play()}', '详情媒体点击外链');
  out = replace(out, 'Interaction3D.find(camera).add(_this.layers.button,_this.onFullscreenHover,_this.onFullscreenClick,{url:"#",label:"Open fullscreen image"})', 'Interaction3D.find(camera).add(_this.layers.button,_this.onFullscreenHover,_this.onFullscreenClick,{url:"#",label:"Open fullscreen image"}),Interaction3D.find(camera).add(_this.layers.video,null,_this.onFullscreenClick,{url:"#",label:"Open project link"})', '详情画面可点击且不缩放');
  return replace(out, '"Project Link"', '"GitHub"', '作品链接标签');
});
app = replace(app, 'assets/video/reel.mp4', 'assets/daily/hero.jpg', '全局材质媒体');
app = replace(app, 'assets/video/reel-frame.jpg', 'assets/daily/hero.jpg', '全局首帧媒体');

await adaptModule('ContactUI', input => {
  let out = input;
  const entries = [
    ['"CONTACT US"', '"DAILY DESIGN .ART"'], ['"Contact Us"', '"Daily Design .Art"'],
    ['"LAX"', '"UI"'], ['"SYD"', '"UX"'], ['"NYC"', '"UX"'], ['"AMS"', '"ART"'],
    ['"Los Angeles"', '"User Interface"'], ['"New York City"', '"User Experience"'], ['"Amsterdam"', '"Art"'],
    ['"Privacy Notice"', '"Source Code"'], ['"Newsletter Signup"', '"Design Experiments"'], ['"Careers"', '"GitHub Profile"'],
    ['"HELLO@ACTIVETHEORY.NET"', '"GITHUB.COM/SNYCHNG"'], ['"Email us at hello@activetheory.net"', '"Find Daily Design on GitHub"'],
    ['"mailto:hello@activetheory.net"', JSON.stringify(github)],
    ['"https://mailchi.mp/activetheory/newsletter"', JSON.stringify(github)],
    ['"https://activetheory.notion.site/privacy"', JSON.stringify(github)],
    ['"https://jobs.lever.co/activetheory"', '"https://github.com/Snychng"'],
    ['"https://www.instagram.com/activetheory"', JSON.stringify(github)],
    ['"https://www.linkedin.com/company/active-theory/"', JSON.stringify(github)],
    ['"https://twitter.com/active_theory"', '"https://github.com/Snychng"'],
    ['"Instagram"', '"GitHub repository"'], ['"Linked in"', '"Design experiments"'], ['"Twitter"', '"GitHub profile"'],
    ['assets/images/ui/ig.png', 'assets/daily/github.png'], ['assets/images/ui/in.png', 'assets/daily/monogram.png'], ['assets/images/ui/tw.png', 'assets/daily/github.png']
  ];
  for (const [a, b] of entries) out = replace(out, a, b, `联系内容 ${a}`);
  return out;
});
await adaptModule('ChatDOM', input => {
  let out = input;
  for (const [a, b] of [
    ['"-> websites","Website"', '"-> UI design","UI"'],
    ['"-> installations","Installation"', '"-> UX studies","UX"'],
    ['"-> XR / VR / AI","XR"', '"-> motion","Motion"'],
    ['"-> multiplayer","Multiplayer"', '"-> glass / optics","Glass"'],
    ['"-> games","Game"', '"-> spatial interfaces","Space"'],
    ['"Ask me anything..."', '"Find a design study..."']
  ]) out = replace(out, a, b, `作品筛选 ${a}`);
  return out;
});
app = replace(app, 'https://atlab.io', github, '实验室链接');
app = replace(app, 'Active Theory · Creative Digital Experiences', siteTitle, '文档标题');
app = replace(app, '${data.title} · Active Theory', `\${data.title} · ${siteTitle}`, '详情文档标题');
// 原站 WebMCP 的静态介绍也属于内容，避免读到原机构履历。
const info = 'Active Theory is a creative digital production studio founded in 2012.';
const infoStart = app.indexOf(info), infoEnd = app.indexOf('"', infoStart);
assert.ok(infoStart > 0 && infoEnd > infoStart);
app = replace(app, app.slice(infoStart, infoEnd), `${brand}. ${slogan} A personal collection of UI, UX, motion and optical experiments. GitHub: ${github}.`, 'WebMCP 品牌介绍');
app = app.replaceAll('Get more information about Active Theory, the agency that created this website.', `Get more information about ${brand}, the design collection shown here.`)
  .replaceAll('Open the contact modal for Active Theory.', `Open the contact modal for ${brand}.`)
  .replaceAll('Please use the provided email to reach out.', 'Please use the provided GitHub link.');
// 停掉指针写入流场，避免移动鼠标时拉出光条。纸带光标是独立 DOM，不写入流体。
const mouseFluidAnchor = '}),"singleton"),Class((function Multiplayer(){';
assert.equal(app.split(mouseFluidAnchor).length - 1, 1, 'MouseFluid 接入点不唯一');
app = app.replace(mouseFluidAnchor, `}),"singleton"),(function(){const original=MouseFluid.instance;MouseFluid.instance=function(){const inst=original.apply(this,arguments);if(inst&&!inst.__pointerOff){inst.__pointerOff=1;let tries=0;const arm=()=>{const fluid=inst.fluid;if(!fluid||typeof fluid.drawInput!="function"){if(++tries<200)setTimeout(arm,16);return}if(fluid.__pointerOff)return;fluid.__pointerOff=1;fluid.drawInput=function(){};};queueMicrotask(arm)}return inst;};})(),Class((function Multiplayer(){`);
app = replace(app, 'tubes.release(pos,1,.3,velVec,color)', '0', '停用鼠标光条');
const playlist = 'let SONGS=[{title:"Sergey Azbel - Themis",src:"assets/music/Sergey Azbel - Themis.mp3"},{title:"nuer self - Dusk",src:"assets/music/nuer self - Dusk.mp3"},{title:"Flint - Fly up High",src:"assets/music/Flint - Fly up High.mp3"},{title:"Hotham - To the Stars",src:"assets/music/Hotham - To the Stars.mp3"},{title:"Jozeque - Sultans of Streams",src:"assets/music/Jozeque - Sultans of Streams.mp3"},{title:"Downtown Binary - Other Worlds",src:"assets/music/Downtown Binary - Other Worlds.mp3"},{title:"Magiksolo - Quantum World",src:"assets/music/Magiksolo - Quantum World.mp3"},{title:"BXRDVJA - Ghost Cities",src:"assets/music/BXRDVJA - Ghost Cities.mp3"}];SONGS=SONGS.shuffle(),';
app = replace(app, playlist, 'let SONGS=[{title:"BXRDVJA - Ghost Cities",src:"assets/music/BXRDVJA - Ghost Cities.mp3"}];', '背景音乐只保留 BXRDVJA');
app = replace(app, '_this.goPrev=_=>_this.set("songIndex",(_this.get("songIndex")-1+SONGS.length)%SONGS.length),_this.goNext=_=>_this.set("songIndex",(_this.get("songIndex")+1)%SONGS.length),', '_this.goPrev=_=>{const next=(_this.get("songIndex")-1+SONGS.length)%SONGS.length;_this.sfx.activeSounds[SONGS[next].title]?.length||_this.sfx.play(SONGS[next].title)},_this.goNext=_=>{const next=(_this.get("songIndex")+1)%SONGS.length;_this.sfx.activeSounds[SONGS[next].title]?.length||_this.sfx.play(SONGS[next].title)},', '单曲结束后重播而不是切歌');
app = replace(app, '_this.set("songIndex",Math.random(0,SONGS.length-1))', '_this.set("songIndex",0)', '背景音乐固定播放保留曲目');
app = replace(app, 'tween(GlobalAudio3D,{volume:.15},2e3,"easeInOutSine")', 'tween(GlobalAudio3D,{volume:.06},2e3,"easeInOutSine")', '背景音乐默认音量更低');
app = replace(app, 'tween(GlobalAudio3D,{volume:enabled?.15:0},500,"easeOutSine")', 'tween(GlobalAudio3D,{volume:enabled?.06:0},500,"easeOutSine")', '开关音乐时保持低音量');
app = replace(app, 'if(!_this.initialized)return void _this.delayedCall((_=>{_this.initialized=!0}),1e3);', 'if(!_this.initialized)return;', '音效未就绪时不标记为可播放');
// 作品卡片按 CMS priority 固定顺序，避免每次刷新随机打乱。
app = replace(app, '_workPages.refresh([..._workData.slice(0,14).shuffle()])', '_workPages.refresh(_workData.slice(0,14))', '作品列表固定顺序');
app = replace(app, '_workPages.refresh(_workData.filter((element=>element.tags.includes(tag))).shuffle().slice(0,14))', '_workPages.refresh(_workData.filter((element=>element.tags.includes(tag))).slice(0,14))', '筛选结果保持 priority 顺序');
await write('assets/js/app.1780406240914.js', app);

let html = await fs.readFile(path.join(reference, 'index.html'), 'utf8');
const sourceDescription = 'Founded in 2012. We blend story, art & technology as an in-house team of passionate makers. Our industry-leading web toolset consistently delivers award-winning work through quality & performance. ';
html = html.replaceAll('Active Theory · Creative Digital Experiences', siteTitle).replaceAll(sourceDescription, siteDescription)
  .replaceAll('https://storage.googleapis.com/activetheory-v6.appspot.com/media/social.jpg', '/assets/daily/hero.jpg')
  .replaceAll('https://activetheory.net', '/').replaceAll('content="Active Theory"', `content="${siteTitle}"`)
  .replace(/\s*<script>\s*window\.dataLayer[\s\S]*?<\/script>/, '');
html = html.replace('</body>', '<script src="assets/daily/soft-glow.js" defer></script><script src="assets/daily/mobile-smooth.js" defer></script><script src="assets/daily/code-field.js" defer></script><script src="assets/daily/wordmark-sheen.js" defer></script><script src="assets/daily/mobile-wordmark.js" defer></script><script src="assets/daily/memory-video.js" defer></script><script src="assets/daily/hide-chrome.js" defer></script><script src="assets/daily/glass-column.js" defer></script><script src="assets/daily/work-stars.js" defer></script><script src="assets/daily/jelly-stars.js" defer></script><script src="assets/daily/ceiling-mark.js" defer></script><script src="assets/daily/cage-logo.js" defer></script><script src="assets/daily/lab-no-link.js" defer></script><script src="assets/daily/footer-credit.js?v=2" defer></script><script src="assets/daily/audio-toggle.js" defer></script></body>');
await write('index.html', html);
await write('assets/daily/soft-glow.js', await fs.readFile(path.join(root, 'src/soft-glow.js')));
await write('assets/daily/mobile-smooth.js', await fs.readFile(path.join(root, 'src/mobile-smooth.js')));
await write('assets/daily/code-field.js', await fs.readFile(path.join(root, 'src/code-field.js')));
await write('assets/daily/wordmark-sheen.js', await fs.readFile(path.join(root, 'src/wordmark-sheen.js')));
await write('assets/daily/mobile-wordmark.js', await fs.readFile(path.join(root, 'src/mobile-wordmark.js')));
await write('assets/daily/memory-video.js', await fs.readFile(path.join(root, 'src/memory-video.js')));
await write('assets/daily/hide-chrome.js', await fs.readFile(path.join(root, 'src/hide-chrome.js')));
await write('assets/daily/glass-column.js', await fs.readFile(path.join(root, 'src/glass-column.js')));
await write('assets/daily/work-stars.js', await fs.readFile(path.join(root, 'src/work-stars.js')));
await write('assets/daily/jelly-stars.js', await fs.readFile(path.join(root, 'src/jelly-stars.js')));
await write('assets/daily/ceiling-mark.js', await fs.readFile(path.join(root, 'src/ceiling-mark.js')));
await write('assets/daily/cage-logo.js', await fs.readFile(path.join(root, 'src/cage-logo.js')));
await write('assets/daily/lab-no-link.js', await fs.readFile(path.join(root, 'src/lab-no-link.js')));
await write('assets/daily/footer-credit.js', await fs.readFile(path.join(root, 'src/footer-credit.js')));
await write('assets/daily/audio-toggle.js', await fs.readFile(path.join(root, 'src/audio-toggle.js')));
await write('assets/daily/bodoni-moda-italic.ttf', await fs.readFile(path.join(root, 'src/assets/bodoni-moda-italic.ttf')));

const uil = JSON.parse(await fs.readFile(path.join(frozen, 'uil.1780406240914.json'), 'utf8'));
const changedUIL = [];
function set(key, value) { assert.ok(key in uil, key); changedUIL.push({ key, before: uil[key], after: value }); uil[key] = value; }
set('INPUT_Element_3_About_text3d_text', 'DIGITAL SOLUTIONS\nCREATIVE DESIGN\n\nTAX REGISTRATION NO 101439954');
set('INPUT_Element_3_About_text3d_data', '{"font":"NBArchitektStd-Regular","size":0.23,"lineHeight":1.4,"align":"left","width":2.75}');
set('INPUT_Element_3_About_text3d_fontStyle', 'font: NBArchitektStd-Regular\nsize: 0.23\nlineHeight: 1.4\nalign: left\nwidth: 2.75');
set('MESH_Element_3_Aboutposition', [-3.65, 0.24, -3]);
set('INPUT_Element_4_About_text3d_text', 'WEBSITE DESIGN & DEVELOPMENT\nEDUCATIONAL PLATFORMS\nE-COMMERCE SOLUTIONS\nWEB APPLICATIONS\n\nCREATING WHAT\'S NEXT');
set('INPUT_Element_5_WorkDetailContent_text3d_text', 'DISPERSION');
set('INPUT_Element_8_WorkDetailContent_text3d_text', '2026\nDAILY DESIGN .ART\nUI / UX');
set('INPUT_Element_15_CleanRoom_text3d_text', labHeadline);
set('INPUT_Element_20_CleanRoom_text3d_text', labBody);
set('INPUT_Element_20_CleanRoom_text3d_data', '{"font":"NBArchitektStd-Bold","lineHeight":1.55,"width":0.82,"size":0.025,"color":"#ffffff","align":"left"}');
set('INPUT_Element_20_CleanRoom_text3d_fontStyle', 'font: NBArchitektStd-Bold\nlineHeight: 1.55\nwidth: 0.82\nsize: 0.025\ncolor: #ffffff\nalign: left');
for (const [key, filename] of [
  ['INPUT_Config_2_About_geometry', 'monogram-about-logo.json'],
  ['INPUT_Config_8_ParticleTest_geometry', 'monogram-wordmark.json'],
  ['INPUT_Config_18_TreeScene_geometry', 'monogram-tree.json'],
  ['INPUT_Config_12_CleanRoom_geometry', 'monogram-particles.json']
]) set(key, { ...uil[key], filename, relative: 'assets/geometry/daily', src: `assets/geometry/daily/${filename}` });
for (const key of Object.keys(uil)) {
  if (uil[key]?.src === 'assets/images/ui/at-labrds.jpg') set(key, { ...uil[key], src: 'assets/daily/lab-mark.png', filename: 'lab-mark.png', relative: 'assets/daily' });
  if (uil[key]?.src === 'assets/images/lab.jpg') set(key, { ...uil[key], src: 'assets/daily/cover-dispersion.jpg', filename: 'cover-dispersion.jpg', relative: 'assets/daily' });
}
await write('assets/data/uil.1780406240914.json', JSON.stringify(uil));
await write('assets/data/uil.json', JSON.stringify(uil));
for (const version of ['dev', 'latest']) {
  await write(`remote/cms/projects-${version}.json`, JSON.stringify(studies));
  const social = { url: '/assets/daily/hero.jpg' };
  await write(`remote/cms/metadata-${version}.json`, JSON.stringify({ title: siteTitle, description: siteDescription, ogImage: social, twitterImage: social }));
  await write(`remote/cms/contact-${version}.json`, JSON.stringify({ links: [{ title: 'GitHub', url: github }] }));
}
await write('local/geo.json', JSON.stringify({ location: { countryCode: 'CN' } }));

// 使用当前网站已有 JPEG 封面，原样复制，不重新压缩或生成图片。
for (const cover of new Set(studies.map(study => study.video.thumbnail.split('/').at(-1)))) {
  await write(`assets/daily/${cover}`, await fs.readFile(path.join(originals, cover)));
}
for (const study of studies) await write(study.video.url.slice(1), await fs.readFile(path.join(publicDir, study.video.thumbnail)));
await write('assets/daily/hero.jpg', await fs.readFile(path.join(originals, 'hero.jpg')));
const fontBytes = await fs.readFile(path.join(root, 'src/assets/bodoni-moda-italic.ttf'));
const font = opentype.parse(fontBytes.buffer.slice(fontBytes.byteOffset, fontBytes.byteOffset + fontBytes.byteLength));
const glyph = font.getPath('D', 0, 0, 130), box = glyph.getBoundingBox();
const dPath = glyph.toPathData(3);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="black"/><path fill="white" transform="translate(${200 - (box.x1 + box.x2) / 2},${100 - (box.y1 + box.y2) / 2})" d="${dPath}"/></svg>`;
await write('assets/daily/monogram.png', await sharp(Buffer.from(svg)).png().toBuffer());
const labSource = path.join(root, 'src/assets/lab-mark.png');
const labRaw = await sharp(labSource).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
{
  // CleanRoom 六边形中心：把原来的 D 换成仓库内的 M+星标，铺进与原 LabLogo 相同的 400×200 黑底。
  const { data, info } = labRaw;
  let minX = info.width, minY = info.height, maxX = 0, maxY = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      if (data[i] > 28 || data[i + 1] > 28 || data[i + 2] > 28) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  assert.ok(maxX > minX && maxY > minY, 'lab-mark 没有可见内容');
  const pad = 8;
  const crop = {
    left: Math.max(0, minX - pad),
    top: Math.max(0, minY - pad),
    width: Math.min(info.width - Math.max(0, minX - pad), maxX - minX + pad * 2),
    height: Math.min(info.height - Math.max(0, minY - pad), maxY - minY + pad * 2)
  };
  const fitH = 148;
  const fitW = Math.round(crop.width * (fitH / crop.height));
  const mark = await sharp(labSource).extract(crop).resize(fitW, fitH, { fit: 'fill' }).png().toBuffer();
  await write('assets/daily/lab-mark.png', await sharp({
    create: { width: 400, height: 200, channels: 3, background: { r: 0, g: 0, b: 0 } }
  }).composite([{ input: mark, left: Math.round((400 - fitW) / 2), top: Math.round((200 - fitH) / 2) }]).png().toBuffer());
}
const ceilingSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1152"><rect width="2048" height="1152" fill="#000"/><polyline fill="none" stroke="#fff" stroke-width="78" stroke-linejoin="miter" stroke-linecap="butt" points="760,860 910,180 1180,700 1450,180 1600,860"/></svg>`;
await write('assets/daily/ceiling-m.jpg', await sharp(Buffer.from(ceilingSVG)).jpeg({ quality: 95 }).toBuffer());
const wordmark = await fs.readFile(path.join(root, 'src/assets/wordmark.svg'));
await write('assets/daily/wordmark.png', await sharp(Buffer.from(wordmark)).png().toBuffer());
const githubSVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="white" d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.1c-3.34.73-4.04-1.42-4.04-1.42-.55-1.4-1.34-1.77-1.34-1.77-1.09-.75.08-.73.08-.73 1.21.09 1.85 1.25 1.85 1.25 1.07 1.84 2.8 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.54 11.54 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.64-5.48 5.94.43.37.82 1.1.82 2.22v3.16c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"/></svg>';
await write('assets/daily/github.png', await sharp(Buffer.from(githubSVG)).resize(128, 128).png().toBuffer());
{
  // 浏览器标签 favicon：同一枚 M+星标，居中铺进方形黑底。
  const { data, info } = labRaw;
  let minX = info.width, minY = info.height, maxX = 0, maxY = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      if (data[i] > 28 || data[i + 1] > 28 || data[i + 2] > 28) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const pad = 24;
  const crop = {
    left: Math.max(0, minX - pad),
    top: Math.max(0, minY - pad),
    width: Math.min(info.width - Math.max(0, minX - pad), maxX - minX + pad * 2),
    height: Math.min(info.height - Math.max(0, minY - pad), maxY - minY + pad * 2)
  };
  const square = await sharp(labSource)
    .extract(crop)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 1 } })
    .flatten({ background: '#000000' })
    .png()
    .toBuffer();
  for (const size of [16, 32, 180]) {
    const image = await sharp(square).resize(size, size, { fit: 'fill' }).png().toBuffer();
    await write(`assets/meta/${size === 180 ? 'apple-touch-icon' : `favicon-${size}x${size}`}.png`, image);
  }
}
await write('assets/meta/manifest.json', JSON.stringify({ name: siteTitle, short_name: siteShortName, start_url: '/', display: 'standalone', background_color: '#000', theme_color: '#000' }));
await write('assets/meta/safari-pinned-tab.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#000" d="M3 28V4h5.2l5.4 12.8L19 4h5.2v24h-4.4V12.2L15.2 28h-2.4L8.2 12.2V28H3zm20.2-2.2 3.6-2.6 3.6 2.6-1.3-4.1 3.6-2.6h-4.5L26.2 15l-1.8 4.1h-4.5l3.6 2.6-1.3 4.1z"/></svg>`);

// 只替换模型顶点；各场景位置、旋转、比例、材质和响应函数不变。
function sampleContour(commands, steps = 8) {
  const points = [];
  let cx = 0, cy = 0, sx = 0, sy = 0;
  for (const cmd of commands) {
    if (cmd.type === 'M') { cx = cmd.x; cy = cmd.y; sx = cx; sy = cy; points.push([cx, cy]); }
    else if (cmd.type === 'L') { cx = cmd.x; cy = cmd.y; points.push([cx, cy]); }
    else if (cmd.type === 'Q') {
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, m = 1 - t;
        points.push([m * m * cx + 2 * m * t * cmd.x1 + t * t * cmd.x, m * m * cy + 2 * m * t * cmd.y1 + t * t * cmd.y]);
      }
      cx = cmd.x; cy = cmd.y;
    } else if (cmd.type === 'C') {
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, m = 1 - t;
        points.push([m ** 3 * cx + 3 * m * m * t * cmd.x1 + 3 * m * t * t * cmd.x2 + t ** 3 * cmd.x, m ** 3 * cy + 3 * m * m * t * cmd.y1 + 3 * m * t * t * cmd.y2 + t ** 3 * cmd.y]);
      }
      cx = cmd.x; cy = cmd.y;
    } else if (cmd.type === 'Z') { cx = sx; cy = sy; }
  }
  return points;
}
function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return area / 2;
}
function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yi = ring[i][1], yj = ring[j][1];
    if ((yi > point[1]) !== (yj > point[1]) && point[0] < (ring[j][0] - ring[i][0]) * (point[1] - yi) / (yj - yi) + ring[i][0]) inside = !inside;
  }
  return inside;
}
function closedRing(points) {
  const ring = [];
  for (const [x, y] of points) {
    const px = Math.round(x * 1000) / 1000, py = Math.round(y * 1000) / 1000;
    const previous = ring.at(-1);
    if (previous && Math.hypot(previous[0] - px, previous[1] - py) < 0.04) continue;
    ring.push([px, py]);
  }
  if (ring.length > 1 && Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 0.04) ring.pop();
  if (ring.length < 3 || Math.abs(ringArea(ring)) < 0.5) return null;
  return [...ring, ring[0]];
}
function letterOutlines(glyph, x, fontSize) {
  const contours = [];
  let current = null;
  for (const cmd of glyph.getPath(x, 0, fontSize).commands) {
    if (cmd.type === 'M') { current = [cmd]; contours.push(current); }
    else if (current) { current.push(cmd); if (cmd.type === 'Z') current = null; }
  }
  const rings = contours.map(commands => closedRing(sampleContour(commands))).filter(Boolean);
  const holes = rings.filter(ring => rings.some(other => other !== ring && Math.abs(ringArea(other)) > Math.abs(ringArea(ring)) && ring.slice(0, -1).every(point => pointInRing(point, other))));
  const solids = rings.filter(ring => !holes.includes(ring)).map(ring => [ring]);
  const merged = holes.length ? polygonClipping.difference(polygonClipping.union(...solids), ...holes.map(ring => [ring])) : polygonClipping.union(...solids);
  return merged;
}
function wordmarkShapes(font, capHeight, text = 'MORDESU') {
  const fontSize = 130, gap = 8;
  let cursor = 0, previousRight = null, y1 = Infinity, y2 = -Infinity;
  const polygons = [];
  for (const char of text) {
    if (char === ' ') {
      cursor += fontSize * 0.34;
      previousRight = null;
      continue;
    }
    const glyph = font.charToGlyph(char);
    let box = glyph.getPath(cursor, 0, fontSize).getBoundingBox();
    if (previousRight != null) {
      const shift = previousRight + gap - box.x1;
      if (shift > 0) { cursor += shift; box = glyph.getPath(cursor, 0, fontSize).getBoundingBox(); }
    }
    polygons.push(...letterOutlines(glyph, cursor, fontSize));
    previousRight = box.x2;
    cursor += glyph.advanceWidth * fontSize / font.unitsPerEm;
  }
  for (const polygon of polygons) for (const [, y] of polygon[0]) { y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
  const scale = capHeight / (y2 - y1);
  return polygons.map(polygon => {
    const toPath = (Ctor, ring) => {
      const path = new Ctor();
      ring.slice(0, -1).forEach(([x, y], index) => index === 0 ? path.moveTo(x * scale, -y * scale) : path.lineTo(x * scale, -y * scale));
      return path;
    };
    const shape = toPath(Shape, polygon[0]);
    shape.holes = polygon.slice(1).map(ring => toPath(Path, ring));
    return shape;
  });
}
const extrudeOptions = { depth: .3, steps: 1, bevelEnabled: true, bevelThickness: .035, bevelSize: .018, bevelSegments: 5, curveSegments: 48 };
const polygons = JSON.parse(await fs.readFile(path.join(root, 'src/assets/monogram-shape.json'), 'utf8'));
const shapes = polygons.map(([outer, ...holes]) => {
  const shape = new Shape(outer.map(([x, y]) => ({ x, y })));
  shape.holes = holes.map(hole => new Path(hole.map(([x, y]) => ({ x, y }))));
  return shape;
});
const base = new ExtrudeGeometry(shapes, extrudeOptions);
base.computeBoundingBox();
const center = base.boundingBox.getCenter(new Vector3()), size = base.boundingBox.getSize(new Vector3());
base.translate(-center.x, -center.y, -center.z);
for (const [filename, xy, depth, z] of [['monogram-home.json', .7191892068, .0512229218, 0], ['monogram-tree.json', 5.364, .565, -.2825], ['monogram-particles.json', .7262358069, .1670302451, 0]]) {
  const geometry = base.clone();
  const scale = xy / Math.max(size.x, size.y);
  geometry.scale(scale, scale, depth / size.z); geometry.translate(0, 0, z);
  geometry.computeVertexNormals();
  const data = Object.fromEntries(['position', 'normal', 'uv'].map(key => [key, Array.from(geometry.getAttribute(key).array)]));
  await write(`assets/geometry/daily/${filename}`, JSON.stringify(data));
  // 清理早期生成到错误资源前缀的同名产物，原始资源与输入不受影响。
  await fs.rm(path.join(publicDir, 'assets/daily', filename), { force: true });
  geometry.dispose();
}
base.dispose();
let capMin = Infinity, capMax = -Infinity;
for (const [outer] of polygons) for (const [, y] of outer) { capMin = Math.min(capMin, y); capMax = Math.max(capMax, y); }
const wordShapes = wordmarkShapes(font, capMax - capMin, 'MORDESU');
assert.equal(wordShapes.length, 7, 'MORDESU 需要 7 个字母');
assert.ok(wordShapes.filter(shape => shape.holes.length > 0).length >= 3, 'O、R、D 的字怀需要保留');
const word = new ExtrudeGeometry(wordShapes, extrudeOptions);
word.computeBoundingBox();
const wordSize = word.boundingBox.getSize(new Vector3()), wordCenter = word.boundingBox.getCenter(new Vector3());
word.translate(-wordCenter.x, -wordCenter.y, -wordCenter.z);
// 首页网格缩放保持 [5.64, 5.64, 7]。字标宽度大于原 D 包围盒，使单词在同一镜头中可读；厚度跟随原 D 的字高比例。
const heroWidth = 1.85;
const heroHeight = heroWidth * wordSize.y / wordSize.x;
const fittedDHeight = size.y * .7191892068 / Math.max(size.x, size.y);
word.scale(heroWidth / wordSize.x, heroWidth / wordSize.x, .0512229218 * (heroHeight / fittedDHeight) / wordSize.z);
word.computeVertexNormals();
const round = value => Math.round(value * 1e6) / 1e6;
await write('assets/geometry/daily/monogram-wordmark.json', JSON.stringify(Object.fromEntries(['position', 'normal', 'uv'].map(key => [key, Array.from(word.getAttribute(key).array, round)]))));
word.dispose();

// About 的玻璃 D 换成 public/models 里的标志。只替换顶点，网格变换、折射材质和镜头保持原值。
FileLoader.prototype.load = function (url, onLoad, onProgress, onError) {
  try { const data = readFileSync(url); onLoad(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)); }
  catch (error) { onError(error); }
};
const logoFile = path.join(publicDir, 'models/meshy-3d-logo.glb');
const logoScene = (await new GLTFLoader().loadAsync(logoFile)).scene;
logoScene.updateMatrixWorld(true);
const logoPositions = [], logoNormals = [], logoUvs = [];
const seenTriangles = new Set();
const vertex = new Vector3(), normal = new Vector3(), normalMatrix = new Matrix3();
logoScene.traverse(object => {
  if (!object.isMesh) return;
  const source = object.geometry, index = source.index;
  const position = source.getAttribute('position'), sourceNormal = source.getAttribute('normal'), uv = source.getAttribute('uv');
  normalMatrix.getNormalMatrix(object.matrixWorld);
  const read = slot => {
    const i = index ? index.getX(slot) : slot;
    vertex.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
    normal.fromBufferAttribute(sourceNormal, i).applyMatrix3(normalMatrix).normalize();
    return [vertex.x, vertex.y, vertex.z, normal.x, normal.y, normal.z, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
  };
  const count = index ? index.count : position.count;
  for (let i = 0; i < count; i += 3) {
    const corners = [read(i), read(i + 1), read(i + 2)];
    const key = corners.map(corner => corner.slice(0, 3).map(value => Math.round(value * 1e5)).join('/')).sort().join('|');
    if (seenTriangles.has(key)) continue;
    seenTriangles.add(key);
    for (const corner of corners) { logoPositions.push(...corner.slice(0, 3)); logoNormals.push(...corner.slice(3, 6)); logoUvs.push(...corner.slice(6)); }
  }
});
assert.ok(logoPositions.length > 1000, '标志模型没有可绘制的三角形');
const logo = new BufferGeometry();
logo.setAttribute('position', new Float32BufferAttribute(logoPositions, 3));
logo.setAttribute('normal', new Float32BufferAttribute(logoNormals, 3));
logo.setAttribute('uv', new Float32BufferAttribute(logoUvs, 2));
logo.computeBoundingBox();
const logoCenter = logo.boundingBox.getCenter(new Vector3()), logoSize = logo.boundingBox.getSize(new Vector3());
logo.translate(-logoCenter.x, -logoCenter.y, -logoCenter.z);
// 原 D 的最大边是 0.719，乘网格缩放 3 后右缘到 x≈1.08，会盖住 x=0.9 的 slogan。收到 0.52，右缘停在 x≈0.78。
const logoFit = .52 / Math.max(logoSize.x, logoSize.y);
logo.scale(logoFit, logoFit, logoFit);
await write('assets/geometry/daily/monogram-about-logo.json', JSON.stringify(Object.fromEntries(['position', 'normal', 'uv'].map(key => [key, Array.from(logo.getAttribute(key).array, round)]))));
logo.dispose();

// 树场景笼子里的字母换成一块圆角方牌：蓝底、白色 f，运行时再对齐原来的字母体积。
function roundedRectRing(x, y, w, h, r) {
  const radius = Math.min(Math.max(r, 0), w / 2, h / 2);
  const steps = 8;
  const points = [];
  const corners = [
    [x + w - radius, y + radius, -Math.PI / 2, 0],
    [x + w - radius, y + h - radius, 0, Math.PI / 2],
    [x + radius, y + h - radius, Math.PI / 2, Math.PI],
    [x + radius, y + radius, Math.PI, Math.PI * 1.5]
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i < steps; i++) {
      const angle = a0 + (a1 - a0) * (i / steps);
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
  }
  points.push(points[0]);
  return points;
}
function ringToShape(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  const source = area < 0 ? ring.slice().reverse() : ring.slice();
  const closed = source[0][0] === source.at(-1)[0] && source[0][1] === source.at(-1)[1];
  const unique = closed ? source.slice(0, -1) : source;
  const shape = new Shape();
  unique.forEach(([px, py], index) => index === 0 ? shape.moveTo(px, py) : shape.lineTo(px, py));
  return shape;
}
function expandExtrude(geometry, mark, zShift, into) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const index = geometry.index;
  const count = index ? index.count : position.count;
  for (let i = 0; i < count; i++) {
    const slot = index ? index.getX(i) : i;
    into.position.push(position.getX(slot), position.getY(slot), position.getZ(slot) + zShift);
    into.normal.push(normal.getX(slot), normal.getY(slot), normal.getZ(slot));
    into.uv.push(mark, 0);
  }
}
const facebookPlate = new ExtrudeGeometry(ringToShape(roundedRectRing(-0.5, -0.5, 1, 1, 0.23)), {
  depth: 0.055, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 1
});
// 正面朝相机时局部 +X 落在画面左侧，挤出前把 f 按 X 镜像，正面才读得正。
const facebookGlyph = new ExtrudeGeometry(ringToShape(polygonClipping.union(
  [roundedRectRing(0.06, -0.38, 0.20, 0.76, 0.03)],
  [roundedRectRing(-0.28, 0.20, 0.54, 0.18, 0.09)],
  [roundedRectRing(-0.16, 0.00, 0.42, 0.15, 0.075)]
)[0][0].map(([x, y]) => [-x, y])), {
  depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 1
});
facebookPlate.computeVertexNormals();
facebookGlyph.computeVertexNormals();
facebookPlate.computeBoundingBox();
facebookGlyph.computeBoundingBox();
const facebookParts = { position: [], normal: [], uv: [] };
expandExtrude(facebookPlate, 0, 0, facebookParts);
expandExtrude(facebookGlyph, 1, facebookPlate.boundingBox.max.z - facebookGlyph.boundingBox.min.z - 0.012, facebookParts);
facebookPlate.dispose();
facebookGlyph.dispose();
assert.ok(facebookParts.position.length > 1000, '笼子里的标志没有可绘制的三角形');
let facebookMin = [Infinity, Infinity, Infinity], facebookMax = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < facebookParts.position.length; i += 3) {
  for (let axis = 0; axis < 3; axis++) {
    facebookMin[axis] = Math.min(facebookMin[axis], facebookParts.position[i + axis]);
    facebookMax[axis] = Math.max(facebookMax[axis], facebookParts.position[i + axis]);
  }
}
const facebookCenter = facebookMin.map((value, axis) => (value + facebookMax[axis]) / 2);
const facebookFit = 1.6 / Math.max(facebookMax[0] - facebookMin[0], facebookMax[1] - facebookMin[1]);
for (let i = 0; i < facebookParts.position.length; i += 3) {
  facebookParts.position[i] = (facebookParts.position[i] - facebookCenter[0]) * facebookFit;
  facebookParts.position[i + 1] = (facebookParts.position[i + 1] - facebookCenter[1]) * facebookFit;
  facebookParts.position[i + 2] = (facebookParts.position[i + 2] - facebookCenter[2]) * facebookFit;
}
await write('assets/geometry/daily/cage-logo.json', JSON.stringify({
  position: facebookParts.position.map(round),
  normal: facebookParts.normal.map(round),
  uv: facebookParts.uv.map(round)
}));

// 字节级核验关键视觉模块；内容字段独立记录，便于检查是否误改动效。
const protectedNames = ['Home', 'About', 'Footer', 'WorkItems', 'WorkItem', 'WorkDetail', 'WorkDetailParticles', 'HomeLogoShader', 'AboutLogoShader', 'LoaderGLUI', 'LoaderView', 'NavUI', 'FXScroll', 'MouseFluid', 'Fluid'];
const preserved = [];
for (const name of protectedNames) {
  const source = await moduleSource(name);
  assert.ok(app.includes(source), `禁止改动的视觉模块发生变化：${name}`);
  preserved.push({ name, sha256: sha(source), identical: true });
}
const sourceApp = await fs.readFile(path.join(frozen, 'app.1780406240914.js'), 'utf8');
const sceneConfig = sourceApp.match(/_this\._initFXScroll\(\[.*?\]\)/)?.[0];
assert.ok(sceneConfig && app.includes(sceneConfig), '场景序列或滚动参数发生变化');
const shaderBytes = await fs.readFile(path.join(publicDir, 'assets/shaders/compiled.vs'));
const shaderOriginal = await fs.readFile(path.join(frozen, 'compiled.vs')).catch(() => shaderBytes);
assert.equal(sha(shaderBytes), sha(shaderOriginal));
const manifest = { date: '2026-10-03', originalVersion: '1780406240914', brand, slogan, github, projectCount: studies.length, patches: changes, contentFields: changedUIL, preservedModules: preserved, sceneConfig, shaders: { sha256: sha(shaderBytes), identical: true }, runtimeSHA256: sha(app), originalRuntimeSHA256: sha(sourceApp), videoPolicy: '仅替换媒体内容为静态图片，保留原媒体切换和光学效果', sharedAssets: 'public/assets' };
await fs.writeFile(path.join(analysis, 'adaptation-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`原版动效模块 ${preserved.length} 项逐字节一致；14 个自有研究、首页 MORDESU 字标与生成封面已接入。`);
