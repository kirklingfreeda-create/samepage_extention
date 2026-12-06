import {readFileSync,writeFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const write = (path, text) => writeFileSync(new URL(path, import.meta.url), text);
let panel = read('../frontend/services/samepage-panel.js');
const start = panel.indexOf('  const titleNode');
const end = panel.indexOf('  const sessionKey');
panel = panel.slice(0,start)+`  const origin = 'https://samepage-30hq.onrender.com';
  const question = /^\\/question\\/(\\d+)(?:\\/answer\\/(\\d+))?/.exec(location.pathname);
  const column = /^\\/p\\/(\\d+)/.exec(location.pathname);
  if (!question && !column) return;
  const answer = question?.[2];
  const answerCard = answer && ([...document.querySelectorAll('.AnswerItem')].find(card =>
    [...card.querySelectorAll('a[href*="/answer/"]')].some(link => link.pathname.endsWith('/answer/' + answer))
  ) || document.querySelector('.QuestionAnswer-content .AnswerItem'));
  const titleNode = document.querySelector(column ? '.Post-Title, main h1, h1' : '.QuestionHeader-title, main h1, h1');
  const bodyNode = column ? document.querySelector('.Post-RichText, .Post-Main .RichText, article .RichText')
    : answer ? answerCard?.querySelector('.RichContent-inner .RichText, .RichContent-inner')
    : document.querySelector('.QuestionHeader-detail .RichText, .AnswerItem .RichContent-inner .RichText, .QuestionHeader-main');
  if (!titleNode || !bodyNode || document.getElementById('samepage-extension-root')) return;
  const hasArticle = true;
  const embeddedPreview = false;
  const articleId = column ? 'zhuanlan-' + column[1] : answer ? 'zhihu-answer-' + answer : 'zhihu-question-' + question[1];
  const article = {
    id: articleId, content_id: articleId, title: titleNode.textContent.trim(),
    author: (answerCard || document).querySelector('.AuthorInfo-name')?.textContent.trim() || '',
    excerpt: bodyNode.innerText.trim().slice(0, 7000),
    url: location.origin + location.pathname,
    type: column ? '知乎专栏' : answer ? '知乎回答' : '知乎问题',
    platform: 'zhihu', is_demo: false,
  };
  bodyNode.classList.add('samepage-extension-reading-body');
  const mount = document.createElement('div');
  mount.id = 'samepage-extension-root';
  const ui = mount.attachShadow({ mode: 'open' });
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = chrome.runtime.getURL('panel.css');
  ui.append(style);
  document.body.append(mount);
  const libraryLink = (parameters = {}) => origin + '/library?' + new URLSearchParams(parameters);
`+panel.slice(end);
const replace=(before,after)=>{
  if (!panel.includes(before)) throw new Error('Snapshot adapter anchor missing: '+before);
  panel=panel.replaceAll(before,after);
};
replace(`    const response = await fetch(path, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || data.error || '请求失败，请稍后重试。');
    return data;`,`    const reply = await chrome.runtime.sendMessage({ type: 'samepage-api', path,
      method: options.method || 'GET', body: options.body === undefined ? undefined : JSON.parse(options.body) });
    if (!reply?.ok) throw new Error(reply?.error || '线上 SamePage 服务暂时无法连接。');
    return reply.data;`);
for (const node of ['toastNode','side','launcher','markButton']) replace('document.body.append('+node+');','ui.append('+node+');');
replace("!markButton.contains(event.target)", "!event.composedPath().includes(markButton)");
const workspaceStart = panel.indexOf('  function openJournalWorkspace()');
const workspaceEnd = panel.indexOf('\n  function ', workspaceStart + 1);
if (workspaceStart < 0 || workspaceEnd < 0) throw new Error('Workspace adapter anchor missing');
panel = panel.slice(0, workspaceStart) + `  function openJournalWorkspace() {
    persistCompanion();
    window.open(libraryLink({ view: 'library', arrange: '1', content_id: articleId, article_note: articleId }),
      '_blank', 'noopener,noreferrer');
  }
` + panel.slice(workspaceEnd);
replace("hasArticle ? '/library?view=library&article_note=' + encodeURIComponent(articleId) : '/library?view=library'","libraryLink({view:'library',article_note:articleId})");
replace("workspaceLink.href = '/library';","workspaceLink.href = libraryLink({view:'library'});");
replace("if (target) location.href = target;","if (target) { const url = new URL(target, origin); if (['http:', 'https:'].includes(url.protocol)) window.location.assign(url.href); }");
replace("is_demo: true","is_demo: false");
replace("isDemo: true","isDemo: false");
const demoStart=panel.indexOf('  if (hasArticle && article.is_demo');
const demoEnd=panel.indexOf('  if (hasArticle) {',demoStart);
panel=panel.slice(0,demoStart)+panel.slice(demoEnd);
const searchStart=panel.indexOf("  const searchInput = document.querySelector('#searchInput')");
const searchEnd=panel.indexOf("  if (new URLSearchParams(location.search)",searchStart);
panel=panel.slice(0,searchStart)+panel.slice(searchEnd);
replace("  const settingsButton = button(", "  const guideLink = el('a', 'sp-icon-btn', '?');\n  guideLink.href = origin + '/?tour=1';\n  guideLink.target = '_blank';\n  guideLink.rel = 'noopener noreferrer';\n  guideLink.setAttribute('aria-label', '完整引导');\n  const settingsButton = button(");
replace("head.append(heading, settingsButton, closeButton);","head.append(heading, guideLink, settingsButton, closeButton);");
replace("      if (hasArticle) list.append(el('div', 'sp-section-label',", `      const articleSummary = (library.articles || []).find(item =>
        (item.content_id || item.contentId || item.id) === articleId)?.articleNote;
      if (articleSummary?.summary) {
        const summaryCard = el('article', 'sp-card');
        summaryCard.append(el('div', 'sp-section-label', '✦ 书友整理'),
          el('p', 'sp-card-copy', articleSummary.summary));
        list.append(summaryCard);
      }
      if (hasArticle) list.append(el('div', 'sp-section-label',`);
const archive = read('../frontend/services/reading-archive.js');
const quoteRule = archive.match(/^const archiveQuote = .+;$/m)?.[0];
const typeRule = archive.match(/^function archiveNoteType\(note\) \{[\s\S]*?^\}/m)?.[0];
if (!quoteRule || !typeRule) throw new Error('Main-site material classification is missing');
replace("  const el = (tag, cls, text) => {", `  ${quoteRule}
  ${typeRule.replaceAll('\n', '\n  ')}

  const el = (tag, cls, text) => {`);
const editNoteAnchor = "        copy.append(button('编辑随记', 'sp-note-action', () => editNote(item)));";
replace(editNoteAnchor, `        copy.querySelector('.sp-meta').prepend(el('span', 'archive-material-type', archiveNoteType(item)), ' ');
${editNoteAnchor}`);
write('content.js', '// Main-site panel snapshot with a Zhihu adapter. Regenerate with node sync-main-panel.mjs.\n'+panel);
write('panel.css', read('../frontend/styles/samepage-panel.css').replaceAll(':root', ':host') + `
:host{all:initial;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*,*::before,*::after{box-sizing:border-box}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
a.sp-icon-btn{text-decoration:none}
`);
write('content.css', '.samepage-extension-reading-body mark.sp-reader-highlight{padding:0 .03em;border-radius:2px;background:#fff08a;color:inherit;box-decoration-break:clone}\n');

const archiveStyles = read('../frontend/styles/reading-archive.css');
const badgeStyle = archiveStyles.match(/^\.archive-material-type\{[^\n]+$/m)?.[0];
if (!badgeStyle) throw new Error('Main-site material badge style is missing');
write('panel.css', read('panel.css') + badgeStyle + '\n');