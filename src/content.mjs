export const github = 'https://github.com/Snychng/daily-design';
export const brand = 'Daily Design .Art';
export const slogan = 'Explore the art of UI, one day at a time.';
export const siteTitle = 'Mordesu Studio | Web Design & Development Studio';
export const siteDescription = 'At Mordesu Studio, we turn bold ideas into powerful digital experiences that inspire, perform, and leave a lasting impression.';
export const siteShortName = 'Mordesu Studio';
export const labHeadline = 'DIGITAL\nVISION\nBUILT';
export const labBody = 'WE ENGINEER MODERN WEBSITES,\nSMART PLATFORMS & CUSTOM\nDIGITAL SOLUTIONS';

const experiments = new Set();

// 外链作品：卡片点进详情，详情内图片点击打开站点；无 projectLogo 以露出 clientName。
const externalProjects = {
  Hoilamo: 'https://www.hoilamo.com/',
  'felseka academy': 'https://www.felseka-academy.com/',
  'GP Store': 'https://shop-v1s.vercel.app/',
  aftekasa: 'https://aftekasa.mordesu.tech/',
  'MHM Academy': 'https://www.mhm-online-school.com/',
  'rehla aseer': 'https://rehla-aseer.vercel.app/',
  'Hawai GAR': 'https://www.hawaigar.com/',
  zedny: 'https://zedny.mordesu.tech/',
  'dr gamer': 'https://www.dr-gamer.net/',
  abusreelaw: 'https://www.abusreelaw.com/',
  alkian: 'https://alkian.vercel.app/',
  'dr-mohamed seada': 'https://mohamed-seada.vercel.app/',
  'e score lms': 'https://e-score-lms.vercel.app/',
  'forsan tarekh': 'https://forsan-tarekh.vercel.app/'
};

// 前六项来自工作区实验；其余为 UI/UX 概念研究，均不声称商业交付。
// 卡片顺序：原第 3 位 GP Store 与第 1 位 Hoilamo 对调；CMS 按 priority 排序且不再 shuffle。
export const studies = [
  ['GP Store', 'gp-store', '88a9d1', 'Gaming, E-commerce', 'A gaming e-commerce storefront for consoles, digital catalogs and payment options. Product banners and category navigation carry the shop experience.', 'Gaming / E-commerce'],
  ['felseka academy', 'felseka', 'e9ae98', 'Education, Media Production', 'An education platform for media production, broadcasting, acting and dubbing. Course structure and instructor presence carry the academy brand.', 'Education / Media Production'],
  ['Hoilamo', 'hoilamo', 'd5b8ae', 'E-commerce, Coffee Brand', 'An e-commerce concept for a specialty coffee brand. Dark product photography, bilingual storefront rhythm, and a focused hero carry the brand presence.', 'E-commerce / Coffee Brand'],
  ['aftekasa', 'aftekasa', 'd3c7b8', 'Education, E-Learning', 'An e-learning platform for mathematics. Course entry points, instructor presence and support channels carry the learning experience.', 'Education / E-Learning'],
  ['Hawai GAR', 'hawai-gar', 'b4b5bc', 'Construction, Engineering', 'A contracting company site for construction delivery. Site photography, service navigation and trust signals carry the engineering brand.', 'Construction / Engineering'],
  ['rehla aseer', 'rehla-aseer', 'e5ab92', 'Education, History', 'A heritage education experience for Aseer landmarks. Search, bilingual entry and cultural patterns carry the journey through place and history.', 'Education / History'],
  ['MHM Academy', 'mhm-academy', 'a3c4b1', 'Education, E-Learning', 'An online school for Egyptian and Saudi curricula. Enrollment entry points and regional presence carry the academy brand.', 'Education / E-Learning'],
  ['zedny', 'zedny', 'dca391', 'Education, E-Learning', 'An e-learning platform with course discovery and bilingual entry. Brand presence and support channels carry the learning experience.', 'Education / E-Learning'],
  ['dr gamer', 'dr-gamer', 'b2c6b6', 'Gaming, E-commerce', 'A gaming e-commerce storefront for consoles, digital codes and platform catalogs. Promo banners and category navigation carry the shop experience.', 'gaming / E-commerce'],
  ['abusreelaw', 'abusreelaw', 'c5becb', 'Legal Services, Law & Attorney', 'A legal services site for consultation and representation. Authority, credentials and clear booking paths carry the attorney brand.', 'Legal Services / Law & Attorney'],
  ['alkian', 'alkian', '94adca', 'Health & Wellness, Training', 'A health and wellness academy for rehabilitation, training and consulting. Leadership presence and service entry points carry the brand.', 'Health & Wellness / Training'],
  ['dr-mohamed seada', 'dr-mohamed-seada', 'a7b7cb', 'Education, Special Education & Speech Therapy', 'A special education and speech therapy training platform. Course paths, consultations and certified learning carry the specialist brand.', 'Education / Special Education & Speech Therapy'],
  ['e score lms', 'e-score-lms', 'e7b49f', 'Education, E-Learning', 'An English learning LMS with certified instructors and curriculum programs. Instructor presence and course entry points carry the platform brand.', 'Education / E-Learning'],
  ['forsan tarekh', 'forsan-tarekh', 'c6c1be', 'Education, E-Learning', 'A history e-learning platform with instructor-led courses and exam readiness. Brand presence and support channels carry the learning experience.', 'Education / E-Learning']
].map(([name, cover, uiColor, tags, description, clientOverride], index) => {
  const externalURL = externalProjects[name];
  const study = {
    id: `daily-study-${index + 1}`,
    name, slug: name.toLowerCase().replaceAll(' ', '-'), description,
    clientName: clientOverride || (experiments.has(name) ? 'Daily Design .Art / Experiment' : 'Daily Design .Art / Concept'),
    completionDate: '2026-09-30T00:00:00.000Z', uiColor, tags,
    priority: index + 1,
    projectURL: externalURL || github,
    // 有 projectLogo 时原 UI 会隐藏 clientName 并显示字标；外链作品需要露出文案。
    ...(externalURL ? {} : { projectLogo: { url: '/assets/daily/wordmark.png', width: 400, height: 200 } }),
    // 原 WorkItem 以媒体 URL 判断当前卡片；每项保持唯一 URL，避免同时激活复用封面的卡片。
    video: { url: `/assets/daily/study-${name.toLowerCase().replaceAll(' ', '-')}.jpg`, thumbnail: `/assets/daily/cover-${cover}.jpg` }
  };
  return study;
});
