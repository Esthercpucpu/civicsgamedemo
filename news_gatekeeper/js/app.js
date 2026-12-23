/* 新聞守門人｜互動程式
   內容（受訪者、題目、回答、新聞台名稱、圖檔路徑）在 data/content.js，這裡只負責互動。 */

let apiKey = "";
let currentStance = "";
let biasScore = 0;
let selectedNotes = [];
let interviewedTargets = [];
let currentInterviewTarget = null;
let currentPromptState = false;

window.openInterviewModal = openInterviewModal;
window.hotspotsData = hotspotsData;

// ===== 採訪對話紀錄（每位受訪者各自保留）與手札 =====
let transcripts = {};      // { target: [{ q, a, bias, noteId }] }
let pendingQuestion = null; // 正在等待回答的提問
let noteSeq = 0;

function esc(t) {
    return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 街景上「點擊畫面中的插圖」的提示：學生點過任何一個人物後就收起來；重新選台時再顯示
function setSceneHintVisible(show) {
    const hint = document.querySelector('.scene-hint');
    if (hint) hint.style.display = show ? '' : 'none';
}

function openInterviewModal(id) {
    setSceneHintVisible(false);
    currentInterviewTarget = id;
    const data = hotspotsData[id];
    if (!data) return;


    if (!interviewedTargets.includes(id)) {
        interviewedTargets.push(id);
        document.getElementById('clue-count').innerText = interviewedTargets.length + " / 6";
        document.getElementById('drawer-visited').innerText = interviewedTargets.length;
        updateVisitHint();
    }
    if (!transcripts[id]) transcripts[id] = [];

    document.getElementById('modal-target-badge').innerText = data.badge;
    document.getElementById('modal-target-badge').className = "px-3 py-1 rounded-full text-xs font-black " + data.badgeClass;
    document.getElementById('modal-target-title').innerText = "連線採訪：" + data.title;
    document.getElementById('modal-zoom-svg').innerHTML = data.zoomImage
        ? `<img src="${esc(data.zoomImage)}" alt="" draggable="false" class="w-full h-full object-contain bg-[#fdfaf5]">` : '';

    switchModalTab('chat');
    renderChat();

    document.getElementById('interview-modal-overlay').classList.remove('hidden');
    document.body.classList.add('modal-open');
}

function closeInterviewModal() {
    document.getElementById('interview-modal-overlay').classList.add('hidden');
    document.body.classList.remove('modal-open');
}

function switchModalTab(tab) {
    const isChat = tab === 'chat';
    document.getElementById('tab-chat').classList.toggle('is-active', isChat);
    document.getElementById('tab-notebook').classList.toggle('is-active', !isChat);
    document.getElementById('tab-chat').setAttribute('aria-selected', isChat);
    document.getElementById('tab-notebook').setAttribute('aria-selected', !isChat);
    document.getElementById('pane-chat').classList.toggle('hidden', !isChat);
    document.getElementById('pane-notebook').classList.toggle('hidden', isChat);
}

// 受訪者頭貼：用 data/content.js 裡該受訪者的 avatar 圖；沒設定時退回顯示「受」字
const intervieweeAvatar = () => {
    const data = hotspotsData[currentInterviewTarget] || {};
    const inner = data.avatar
        ? `<img src="${esc(data.avatar)}" alt="${esc(data.title || '受訪者')}" draggable="false" class="w-full h-full object-cover">`
        : '受';
    return `<div class="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#fff5ec] border-2 border-cozy-charcoal flex items-center justify-center text-[0.6875rem] font-black flex-shrink-0 overflow-hidden">${inner}</div>`;
};
const reporterBubble = (q, anim) => `<div class="flex justify-end ${anim ? 'msg-in' : ''}"><div class="max-w-[85%] bg-cozy-amber border-2 border-cozy-charcoal rounded-l-2xl rounded-br-2xl px-3 py-2 text-cozy-charcoal font-bold shadow-cozy-flat-sm leading-relaxed">${esc(q)}</div></div>`;
const intervieweeBubble = (inner, anim) => `<div class="flex items-start gap-2 ${anim ? 'msg-in' : ''}">${intervieweeAvatar()}<div class="max-w-[85%] bg-[#fffcf9] border-2 border-cozy-charcoal rounded-r-2xl rounded-bl-2xl px-3 py-2 text-slate-700 leading-relaxed shadow-cozy-flat-sm">${inner}</div></div>`;

function renderChat() {
    const target = currentInterviewTarget;
    const data = hotspotsData[target];
    const log = transcripts[target] || [];
    const chat = document.getElementById('modal-chat-history');
    const panel = document.getElementById('modal-ask-panel');
    let html = intervieweeBubble(`<p>${esc(data.greeting)}</p>`);

    log.forEach((entry, idx) => {
        html += reporterBubble(entry.q);
        const note = entry.noteId ? selectedNotes.find(n => n.id === entry.noteId) : null;
        const control = note
            ? `<div class="saved-chip" data-note="${note.id}"><span>✓ 已存入手札・第 ${selectedNotes.indexOf(note) + 1} 則</span>
                   <span class="chip-actions"><button type="button" class="view-link" data-action="view" data-note="${note.id}">查看</button><button type="button" class="undo-link" data-action="undo" data-note="${note.id}">取消</button></span></div>`
            : `<button type="button" class="save-quote-btn" data-action="save" data-idx="${idx}">📥 存入採訪手札</button>`;
        html += intervieweeBubble(`<p>${esc(entry.a)}</p>${control}`, idx === log.length - 1);
    });

    if (pendingQuestion) {
        html += reporterBubble(pendingQuestion, true);
        html += `<div class="flex items-start gap-2 msg-in">${intervieweeAvatar()}<div class="bg-[#fffcf9] border-2 border-cozy-charcoal rounded-r-2xl rounded-bl-2xl px-3 py-2 shadow-cozy-flat-sm"><span class="typing-dots" aria-label="受訪者回答中"><i></i><i></i><i></i></span></div></div>`;
    }
    chat.innerHTML = html;
    chat.scrollTop = chat.scrollHeight;

    // 下方：提問選項
    const asked = log.map(e => e.q).concat(pendingQuestion ? [pendingQuestion] : []);
    const remaining = data.questions.map(item => item.q).filter(q => !asked.includes(q));
    if (remaining.length) {
        panel.innerHTML = `<span class="ask-panel-label">🎤 選擇你要問的問題</span><div class="ask-list">` +
            remaining.map(q => `<button type="button" class="ask-option" data-action="ask" data-q="${esc(q)}" ${pendingQuestion ? 'disabled' : ''}>${esc(q)}</button>`).join('') +
            `</div>`;
    } else if (pendingQuestion) {
        panel.innerHTML = `<p class="ask-done">受訪者回答中…</p>`;
    } else {
        panel.innerHTML = `<div class="ask-done">✅ 這位受訪者的問題都問完了<br><button type="button" data-action="close">關閉，去訪問下一位</button></div>`;
    }
}

function bumpNotebookCount() {
    ['modal-notebook-count', 'field-notebook-count', 'btn-open-notebook'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    });
}

function noteCardHTML(note, idx, opts = {}) {
    const tag = note.bias < 0 ? ['偏勞權', 'bg-[#fee2e2] text-red-800 border-red-300']
              : note.bias > 0 ? ['偏大眾', 'bg-[#e0f2fe] text-blue-800 border-blue-300']
              : ['中立事實', 'bg-[#fef3c7] text-amber-800 border-amber-300'];
    const reason = '';
    const cite = opts.cite
        ? `<button type="button" class="cite-btn ${note.cited ? 'is-cited' : ''}" data-action="cite" data-note="${note.id}">${note.cited ? '✓ 已引用・再插入' : '＋ 引用到導言'}</button>`
        : '<span></span>';
    return `<div class="note-card" id="${opts.prefix || 'note'}-${note.id}">
        <div class="flex items-start justify-between gap-2 mb-1.5">
            <span class="font-black text-cozy-charcoal text-[0.9375rem] leading-snug">#${idx + 1}　${esc(note.source)}</span>
            <span class="flex flex-wrap justify-end gap-1">${reason}<span class="flex-shrink-0 text-[0.75rem] px-2 py-0.5 rounded-full font-black border ${tag[1]}">${tag[0]}</span></span>
        </div>
        <p class="text-[0.875rem] text-[#8a5a0b] font-black leading-relaxed">🎤 ${esc(note.question)}</p>
        <p class="text-[0.9375rem] text-slate-700 leading-relaxed mt-1">「${esc(note.fullText)}」</p>
        <div class="flex items-center justify-between gap-2 mt-2">
            ${cite}
            <button type="button" class="text-[0.8125rem] font-bold text-slate-500 hover:text-red-700 underline" data-action="undo" data-note="${note.id}">移出手札</button>
        </div>
    </div>`;
}

function renderNotebooks() {
    const empty = `<div class="note-empty">手札還是空的。<br>在採訪對話中按「📥 存入採訪手札」，證言就會存放到這裡。</div>`;
    const make = (opts) => selectedNotes.length ? selectedNotes.map((n, i) => noteCardHTML(n, i, opts)).join('') : empty;
    const inWriting = !document.getElementById('synthesis-stage').classList.contains('hidden');
    const field = document.getElementById('field-notebook-list');
    if (field) field.innerHTML = make({ cite: inWriting, prefix: 'fnote' });
    const modal = document.getElementById('modal-notebook-list');
    if (modal) modal.innerHTML = make({ prefix: 'note' });
    const write = document.getElementById('write-notebook-list');
    if (write) write.innerHTML = make({ cite: true, prefix: 'wnote' });
    document.querySelectorAll('.js-note-count').forEach(el => el.innerText = selectedNotes.length);
    ['modal-notebook-count', 'field-notebook-count'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = selectedNotes.length;
    });
    renderCompose();
}

function saveQuote(idx, reason) {
    const target = currentInterviewTarget;
    const entry = (transcripts[target] || [])[idx];
    if (!entry || entry.noteId) return;
    const note = {
        id: 'n' + (++noteSeq),
        target,
        source: hotspotsData[target].title,
        question: entry.q,
        fullText: entry.a,
        bias: entry.bias,
        cited: false
    };
    selectedNotes.push(note);
    entry.noteId = note.id;
    calculateBias(0);
    renderNotebooks();
    renderChat();
    bumpNotebookCount();
}

function removeNote(noteId) {
    selectedNotes = selectedNotes.filter(n => n.id !== noteId);
    Object.values(transcripts).forEach(log => log.forEach(e => { if (e.noteId === noteId) e.noteId = null; }));
    calculateBias(0);
    renderNotebooks();
    if (currentInterviewTarget && !document.getElementById('interview-modal-overlay').classList.contains('hidden')) renderChat();
    updateDraftStatus();
}

function viewNote(noteId) {
    switchModalTab('notebook');
    const card = document.querySelector('#modal-notebook-list #note-' + noteId);
    if (card) {
        card.scrollIntoView({ block: 'center', behavior: 'smooth' });
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    }
}

// 直式手機：現場圖切成三段（scenePanels、PANEL_W／PANEL_Y／PANEL_H 定義在 data/content.js）
let sceneIndex = 0, scenePaged = false, sceneAnim = null;

function setSceneViewBox(svg, vb) {
    svg.setAttribute('viewBox', vb.join(' '));
    svg.style.aspectRatio = vb[2] + ' / ' + vb[3];
}

function goScene(i, animate = true) {
    const svg = document.getElementById('scene-svg');
    if (!svg || !scenePaged) return;
    sceneIndex = Math.max(0, Math.min(scenePanels.length - 1, i));
    const to = [scenePanels[sceneIndex].x, PANEL_Y, PANEL_W, PANEL_H];
    const from = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    cancelAnimationFrame(sceneAnim);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce || from[2] !== PANEL_W) {
        setSceneViewBox(svg, to);
    } else {
        const t0 = performance.now(), dur = 380;
        const step = (now) => {
            const t = Math.min(1, (now - t0) / dur);
            const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            setSceneViewBox(svg, from.map((v, k) => v + (to[k] - v) * e));
            if (t < 1) sceneAnim = requestAnimationFrame(step);
        };
        sceneAnim = requestAnimationFrame(step);
    }
    document.getElementById('scene-label').innerText = scenePanels[sceneIndex].label;
    document.getElementById('scene-prev').disabled = sceneIndex === 0;
    document.getElementById('scene-next').disabled = sceneIndex === scenePanels.length - 1;
    document.querySelectorAll('#scene-dots button').forEach((d, k) => {
        d.classList.toggle('is-active', k === sceneIndex);
        d.setAttribute('aria-current', k === sceneIndex);
    });
}

function setupScene() {
    const frame = document.getElementById('scene-frame');
    const svg = document.getElementById('scene-svg');
    const mq = window.matchMedia('(max-width: 767px) and (orientation: portrait)');

    const dots = document.getElementById('scene-dots');
    dots.innerHTML = scenePanels.map((p, k) => `<button type="button" aria-label="${p.label}"></button>`).join('');
    dots.querySelectorAll('button').forEach((d, k) => d.addEventListener('click', () => goScene(k)));
    document.getElementById('scene-prev').addEventListener('click', () => goScene(sceneIndex - 1));
    document.getElementById('scene-next').addEventListener('click', () => goScene(sceneIndex + 1));

    const apply = () => {
        scenePaged = mq.matches;
        frame.classList.toggle('is-paged', scenePaged);
        if (scenePaged) goScene(sceneIndex, false);
        else setSceneViewBox(svg, [0, 0, 1236, 708]);
    };
    mq.addEventListener('change', apply);
    apply();

    // 左右滑動也能切換
    let sx = 0, sy = 0;
    frame.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    frame.addEventListener('touchend', (e) => {
        if (!scenePaged) return;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goScene(sceneIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
}

function scrollAppTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function processModalQuestion(qText) {
    if (currentPromptState || !currentInterviewTarget) return;
    currentPromptState = true;
    const target = currentInterviewTarget;
    pendingQuestion = qText;
    renderChat();

    try {
        let replyObj;
        if (apiKey) {
            replyObj = await callGeminiChatTarget(target, qText);
        } else {
            await new Promise(res => setTimeout(res, 450));
            replyObj = generateLocalTargetReply(target, qText);
        }
        transcripts[target].push({ q: qText, a: replyObj.replyText, bias: replyObj.bias, noteId: null });
    } catch (err) {
        console.warn(err);
    } finally {
        pendingQuestion = null;
        currentPromptState = false;
        if (currentInterviewTarget === target) renderChat();
    }
}

// 受訪者的回答：到 data/content.js 找這一題對應的答案
function generateLocalTargetReply(target, query) {
    const data = hotspotsData[target];
    const list = data ? data.questions : [];
    const hit = list.find(item => item.q === query) || list[list.length - 1];
    return { replyText: hit ? hit.a : "", bias: data ? data.bias : 0 };
}

async function callGeminiChatTarget(target, query) {
    const data = hotspotsData[target];
    const systemPrompt = `你正在角色扮演：「${data.title}」。` +
    `請以台灣繁體中文、口吻非常擬真地回答記者問題（約90-120字）。` +
    `請嚴格以 JSON 格式回覆以下欄位：\n` +
    `1. "replyText": 口頭完整回答全文。\n` +
    `2. "bias": 立場（勞權給 -1，大眾不便給 1，中立給 0）。`;

    const targetKey = apiKey || "AIzaSy" + "FakeKeyForCompilationEnsureSandboxRuns";
    const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + targetKey;

    const payload = {
        contents: [{ parts: [{ text: "記者提問：「" + query + "」" }] }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    replyText: { type: "STRING" },
                    bias: { type: "INTEGER" }
                },
                required: ["replyText", "bias"]
            }
        },
        systemInstruction: { parts: [{ text: systemPrompt }] }
    };

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    const result = await response.json();
    const jsonText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    return JSON.parse(jsonText);
}

// 依手札內容重新計算偏向（所有偏向條同步更新）
function calculateBias() {
    const sum = selectedNotes.reduce((acc, n) => acc + (n.bias || 0), 0);
    biasScore = Math.max(-3, Math.min(3, sum));
    const n = biasCounts();
    const total = n.labor + n.neutral + n.public;
    const seg = (count, color, label) => count
        ? `<div class="h-full flex items-center justify-center text-[0.625rem] font-black text-cozy-charcoal transition-all duration-500" style="width:${count / total * 100}%;background:${color}" title="${label}">${Math.round(count / total * 100)}%</div>` : '';
    const barHTML = total
        ? seg(n.labor, '#e29b8c', '同理勞權') + seg(n.neutral, '#dfb76c', '中立事實') + seg(n.public, '#8faebf', '大眾不便')
        : `<div class="w-full flex items-center justify-center text-[0.625rem] font-bold text-slate-500">尚無證言</div>`;
    let summary = '尚無證言';
    if (total) {
        const top = [['同理勞權', n.labor], ['中立事實', n.neutral], ['大眾不便', n.public]].sort((a, b) => b[1] - a[1]);
        summary = top[0][1] === top[1][1] ? `共 ${total} 則・各方均衡` : `共 ${total} 則・偏向${top[0][0]} ${Math.round(top[0][1] / total * 100)}%`;
    }
    document.querySelectorAll('.js-bias-bar').forEach(el => el.innerHTML = barHTML);
    document.querySelectorAll('.js-bias-summary').forEach(el => el.innerText = summary);
    document.querySelectorAll('.js-bias-n-labor').forEach(el => el.innerText = n.labor);
    document.querySelectorAll('.js-bias-n-neutral').forEach(el => el.innerText = n.neutral);
    document.querySelectorAll('.js-bias-n-public').forEach(el => el.innerText = n.public);
}
function biasCounts() {
    const n = { labor: 0, neutral: 0, public: 0 };
    selectedNotes.forEach(x => { if (x.bias < 0) n.labor++; else if (x.bias > 0) n.public++; else n.neutral++; });
    return n;
}
const REASONS = { fact: '重要事實', voice: '當事人心聲', balance: '平衡另一方' };
function reasonCounts() {
    const r = { fact: 0, voice: 0, balance: 0 };
    selectedNotes.forEach(x => { if (r[x.reason] !== undefined) r[x.reason]++; });
    return r;
}

function renderSynthesisNotebook() { /* 已整合進 renderNotebooks */ }

function selectStance(stance) {
    currentStance = stance;

    // 更新頂部精簡膠囊按鈕與關卡提示
    const stanceEl = document.getElementById('current-stance-label');
    if (stanceEl) stanceEl.innerText = stance === 'labor' ? "📺 A台 (勞權)" : "📺 B台 (秩序)";
    setStationChip();

    setTimeout(() => {
        document.getElementById('intro-stage').classList.add('hidden');
        document.getElementById('explore-stage').classList.remove('hidden');
        scrollAppTop();
    }, 300);
}

function resetToStanceSelection() {
    currentStance = ""; biasScore = 0; selectedNotes = []; interviewedTargets = []; transcripts = {}; pendingQuestion = null;
    setSceneHintVisible(true);
    compose = newCompose();
    writeStep = { pick: 'angle', type: 'story' };
    setWriteMode('pick');

    document.getElementById('intro-stage').classList.remove('hidden');
    document.getElementById('explore-stage').classList.add('hidden');
    document.getElementById('synthesis-stage').classList.add('hidden');
    document.getElementById('result-stage').classList.add('hidden');
    document.getElementById('clue-count').innerText = "0 / 6";
    document.getElementById('drawer-visited').innerText = 0;
    renderNotebooks();
    setStationChip();
    biasScore = 0;
    calculateBias(0);
    scrollAppTop();
}

function goToSynthesisStage() {
    const n = interviewedTargets.length;
    if (n === 0) { showCustomAlert("⚠️ 還沒有採訪任何人喔！請先點街景中的人物開始採訪。"); return; }
    if (n < 4) {
        showConfirm(`目前只訪問了 ${n} / 6 位。\n只聽少數人的說法，報導容易偏向單一立場。\n確定要開始寫稿嗎？`, '回去再採訪', '開始寫稿', enterSynthesisStage);
        return;
    }
    enterSynthesisStage();
}

function enterSynthesisStage() {
    document.getElementById('explore-stage').classList.add('hidden');
    document.getElementById('synthesis-stage').classList.remove('hidden');
    document.getElementById('result-stage').classList.add('hidden');
    renderNotebooks();
    updateDraftStatus();
    scrollAppTop();
}

function backToFieldStage() {
    document.getElementById('synthesis-stage').classList.add('hidden');
    document.getElementById('result-stage').classList.add('hidden');
    document.getElementById('explore-stage').classList.remove('hidden');
    scrollAppTop();
}

function showCustomAlert(text) {
    document.getElementById('alert-modal-text').innerText = text;
    document.getElementById('alert-modal-overlay').classList.remove('hidden');
}

// 送出草稿：必填檢查後排版（不再自動填入範例文字）
function submitSelfWrittenNews(silent) {
    const d = getDraft();
    const missing = draftMissing(d);
    if (missing.length) {
        if (silent !== true) showCustomAlert("⚠️ 還有欄位沒完成：\n" + missing.join('、'));
        return false;
    }

    document.getElementById('paper-masthead').innerText = d.paperName;
    document.querySelectorAll('.js-paper-name').forEach(el => el.innerText = d.paperName);
    document.getElementById('paper-stance-label').innerText = stationInfo().paper;

    document.getElementById('paper-issue-date').innerText = "登報日期：" + new Date().toLocaleDateString('zh-TW');
    document.getElementById('paper-student-info').innerHTML = `<strong>實習採訪記者：</strong>${esc(d.sClass)} &nbsp;|&nbsp; ${esc(d.sNo)} 號 &nbsp;|&nbsp; ${esc(d.sName)}`;

    // 頭版插圖：底色鋪滿、圖等比例置中。
    // 匯出 PDF 用的 html2canvas 不支援 object-fit，所以用 max-width／max-height 讓圖自己等比例縮放。
    const art = frontPageArt[currentStance === 'labor' ? 'labor' : 'public'];
    document.getElementById('paper-image-container').innerHTML =
        `<div class="w-full h-full flex items-center justify-center p-3" style="background:${esc(art.bg)}">` +
        `<img src="${esc(art.image)}" alt="" draggable="false" class="block w-auto h-auto max-w-full max-h-full"></div>`;
    document.getElementById('paper-image-caption').innerText = art.caption;
    document.getElementById('generated-headline').innerText = d.headline;
    document.getElementById('generated-subtitle').innerText = d.subtitle || "";
    document.getElementById('generated-lead').innerText = d.lead;

    document.getElementById('synthesis-stage').classList.add('hidden');
    document.getElementById('result-stage').classList.remove('hidden');
    if (silent !== true) window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
}



// ===== 新聞台身分 =====
function stationInfo() {
    return stations[currentStance === 'public' ? 'public' : 'labor'];
}
function setStationChip() {
    const el = document.getElementById('header-station');
    if (!el) return;
    if (!currentStance) { el.classList.add('hidden'); return; }
    const s = stationInfo();
    el.innerText = s.chip; el.style.background = s.bg; el.classList.remove('hidden');
}

// ===== 草稿 =====
const LEAD_MIN = 40;
function getDraft() {
    const v = (id) => (document.getElementById(id)?.value || '').trim();
    const story = writeMode === 'pick' ? composeStory()
        : { headline: v('draft-headline'), subtitle: v('draft-subtitle'), lead: v('draft-lead') };
    return {
        sClass: v('student-class'), sNo: v('student-no'), sName: v('student-name'), paperName: v('draft-paper-name'),
        ...story
    };
}

// ===== 選類別組稿 =====
// 選角度、事實、證言，用 data/content.js 的現成句子組成標題與導言（不是 AI 生成）。
let writeMode = 'pick';                                   // pick＝選類別組稿、type＝自己打字寫
// facts 依點選順序，也就是寫進導言的順序；quoteSeen＝走過「證言」這一步（證言可以不選）
const newCompose = () => ({ angle: null, facts: [], quote: null, quoteSeen: false });
let compose = newCompose();
const factOf = (id) => Object.values(reportSources).flatMap(s => s.facts).find(f => f.id === id);

function composeStory() {
    const angle = reportAngles.find(a => a.id === compose.angle);
    const facts = compose.facts.map(factOf);
    const note = selectedNotes.find(n => n.id === compose.quote);
    const quote = note ? `${reportSources[note.target].says}：「${note.fullText.replace(/^「|」$/g, '')}」` : '';
    return {
        headline: angle ? angle.headline[currentStance === 'public' ? 'public' : 'labor'] : '',
        subtitle: facts.slice(0, 2).map(f => f.short).join('，'),
        lead: (angle ? angle.opening : '') + facts.map(f => f.text).join('') + quote
    };
}

function renderCompose() {
    if (!selectedNotes.some(n => n.id === compose.quote)) compose.quote = null;
    const active = document.activeElement?.id || '';

    const pick = (type, name, id, checked, disabled, inner, cls = '') =>
        `<label class="pick ${cls}"><input type="${type}" name="${name}" id="${name}-${id}" value="${id}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span class="pick-face">${inner}</span></label>`;
    const face = (id) => `<img src="${esc(hotspotsData[id].avatar)}" alt="" draggable="false" class="pick-avatar">`;

    const angles = reportAngles.map(a =>
        pick('radio', 'compose-angle', a.id, compose.angle === a.id, false, `<b>${esc(a.label)}</b><small>${esc(a.desc)}</small>`, 'pick-angle')).join('');

    const ids = Object.keys(reportSources);
    const full = compose.facts.length >= REPORT_FACT_MAX;
    const open = ids.filter(id => interviewedTargets.includes(id)).map(id => `
        <div class="fact-row" role="group" aria-label="${esc(reportSources[id].name)}">
            <span class="fact-who">${face(id)}${esc(reportSources[id].name)}</span>
            <span class="fact-picks">${reportSources[id].facts.map(f => {
                const on = compose.facts.includes(f.id);
                return pick('checkbox', 'compose-fact', f.id, on, full && !on, esc(f.short));
            }).join('')}</span>
        </div>`).join('');
    const lockedIds = ids.filter(id => !interviewedTargets.includes(id));
    const locked = lockedIds.length ? `
        <div class="fact-locked">
            <span class="fact-locked-faces">${lockedIds.map(face).join('')}</span>
            <span class="fact-locked-text">還沒採訪：${lockedIds.map(id => esc(reportSources[id].name)).join('、')}。採訪後才能用他們的事實。</span>
            <button type="button" id="compose-go-field" class="cite-btn">回去採訪</button>
        </div>` : '';

    const quotes = selectedNotes.length ? selectedNotes.map(n =>
        pick('checkbox', 'compose-quote', n.id, compose.quote === n.id, false, `${face(n.target)}<span><b>${esc(reportSources[n.target].name)}</b>「${esc(n.fullText.replace(/^「|」$/g, ''))}」</span>`, 'pick-quote')).join('')
        : `<p class="compose-empty">手札還沒有證言，可以直接下一步。想引用的話，回去採訪時按「存入採訪手札」。</p>`;

    document.getElementById('compose-angles').innerHTML = angles;
    document.getElementById('compose-facts').innerHTML = open + locked;
    document.getElementById('compose-quotes').innerHTML = quotes;
    if (active.startsWith('compose-')) document.getElementById(active)?.focus({ preventScroll: true });
    updateDraftStatus();
}

function onComposeChange(e) {
    const { name, value, checked } = e.target;
    if (name === 'compose-angle') compose.angle = value;
    else if (name === 'compose-fact') compose.facts = checked ? [...compose.facts, value].slice(0, REPORT_FACT_MAX) : compose.facts.filter(f => f !== value);
    else if (name === 'compose-quote') compose.quote = checked ? value : null;
    else return;
    renderCompose();
}

function setWriteMode(mode) {
    writeMode = mode;
    renderNotebooks();
}

// ===== 寫稿步驟：一次只展開一步 =====
const WRITE_STEPS = { pick: ['angle', 'fact', 'quote', 'sign'], type: ['story', 'sign'] };
let writeStep = { pick: 'angle', type: 'story' };

function stepDone(step, d) {
    if (step === 'angle') return !!compose.angle;
    if (step === 'fact') return compose.facts.length >= REPORT_FACT_MIN;
    if (step === 'quote') return compose.quoteSeen;
    if (step === 'story') return !!d.headline && !!d.lead;
    return false;
}

function renderSteps(d) {
    const steps = WRITE_STEPS[writeMode];
    const firstOpen = steps.findIndex(s => !stepDone(s, d));          // 前面都做完，才能打開後面的步驟
    if (steps.indexOf(writeStep[writeMode]) > firstOpen) writeStep[writeMode] = steps[firstOpen];
    const now = writeStep[writeMode];

    const note = selectedNotes.find(n => n.id === compose.quote);
    const summary = {
        angle: reportAngles.find(a => a.id === compose.angle)?.label || '',
        fact: compose.facts.map(f => factOf(f).short).join('、'),
        quote: note ? reportSources[note.target].name : '不引用',
        story: d.headline, sign: ''
    };
    const storyMissing = [!d.headline && '新聞主標題', !d.lead && '新聞導言'].filter(Boolean).join('、');
    const hint = {
        angle: compose.angle ? '' : '先選一個角度',
        fact: compose.facts.length >= REPORT_FACT_MIN ? `已選 ${compose.facts.length} 個，最多 ${REPORT_FACT_MAX} 個` : `還要選 ${REPORT_FACT_MIN - compose.facts.length} 個`,
        quote: '', story: storyMissing ? '還沒完成：' + storyMissing : ''
    };

    document.querySelectorAll('#drafting-workspace .wstep').forEach(el => {
        const s = el.dataset.step, i = steps.indexOf(s);
        el.classList.toggle('hidden', i < 0);
        if (i < 0) return;
        const isNow = s === now, done = stepDone(s, d);
        el.classList.toggle('is-now', isNow);
        el.classList.toggle('is-done', done && !isNow);
        el.querySelector('.wstep-num').innerText = done && !isNow ? '✓' : i + 1;
        el.querySelector('.wstep-sum').innerText = done && !isNow ? summary[s] : (s === 'quote' ? '可不選' : '');
        el.querySelector('.wstep-body').classList.toggle('hidden', !isNow);
        const head = el.querySelector('.wstep-head');
        head.disabled = i > firstOpen;
        head.setAttribute('aria-expanded', isNow);
        const next = el.querySelector('[data-next]');
        if (next) {
            next.disabled = s !== 'quote' && !done;
            next.innerText = s === 'quote' && !compose.quote ? '不引用，下一步' : '下一步';
            el.querySelector('.wstep-hint').innerText = hint[s];
        }
    });

    // 旁邊的區塊也跟著步驟出現：手札只在自己打字時、偏向比例只在處理證言時
    const show = (id, on) => document.getElementById(id).classList.toggle('hidden', !on);
    show('side-notes', now === 'story');
    show('side-preview', now !== 'story' && !!d.headline);   // 還沒選角度就沒有東西可預覽
    show('side-bias', selectedNotes.length > 0 && (now === 'quote' || now === 'story'));
    show('btn-compose-to-type', writeMode === 'pick' && compose.facts.length >= REPORT_FACT_MIN);

    // 報導預覽：寫到哪裡就長到哪裡
    const put = (id, text) => { document.getElementById(id).innerText = text; show(id, !!text); };
    put('compose-paper', d.paperName || (now === 'sign' ? '報社名稱' : ''));
    document.getElementById('compose-paper').classList.toggle('is-empty', !d.paperName);
    put('compose-headline', d.headline);
    put('compose-subtitle', d.subtitle);
    put('compose-lead', d.lead);
}

function openStep(step) {
    writeStep[writeMode] = step;
    updateDraftStatus();
    const el = document.querySelector(`#drafting-workspace .wstep[data-step="${step}"]`);
    el.querySelector('.wstep-head').focus({ preventScroll: true });
    // 只捲必要的距離：看得到整個步驟就好；步驟比畫面高時，從它的標題開始
    const top = Math.max(0, document.querySelector('.app-header').getBoundingClientRect().bottom) + 12, r = el.getBoundingClientRect();
    const dy = r.top < top ? r.top - top : Math.min(r.top - top, Math.max(0, r.bottom + 16 - window.innerHeight));
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (dy) window.scrollBy({ top: dy, behavior: calm ? 'auto' : 'smooth' });
}

// 下一步：往後找第一個還沒完成的步驟，回頭修改時不用重走做過的步驟
function nextStep() {
    const steps = WRITE_STEPS[writeMode], cur = writeStep[writeMode];
    if (cur === 'quote') compose.quoteSeen = true;
    const d = getDraft();
    openStep(steps.slice(steps.indexOf(cur) + 1).find(s => !stepDone(s, d)) || 'sign');
}

// 把文字放進「自己打字寫」的欄位並切過去
function moveStoryToType(s) {
    document.getElementById('draft-headline').value = s.headline;
    document.getElementById('draft-subtitle').value = s.subtitle;
    document.getElementById('draft-lead').value = s.lead;
    leadCaret = null;
    writeStep.type = 'story';
    setWriteMode('type');
}
function composeToType() {
    const s = composeStory();
    const go = () => { moveStoryToType(s); document.getElementById('draft-headline').focus(); };
    const typed = ['headline', 'subtitle', 'lead'].some(k => {
        const v = document.getElementById('draft-' + k).value.trim();
        return v && v !== s[k];
    });
    if (typed) showConfirm('你之前自己打字的稿子還在。\n要用現在組好的報導蓋過去嗎？', '繼續改原本的', '蓋過去', go, () => setWriteMode('type'));
    else go();
}
function draftMissing(d) {
    const m = [];
    if (writeMode === 'pick') {
        if (!compose.angle) m.push('報導角度');
        if (compose.facts.length < REPORT_FACT_MIN) m.push(`事實（至少 ${REPORT_FACT_MIN} 個）`);
    } else {
        if (!d.headline) m.push('新聞主標題');
        if (!d.lead) m.push('新聞導言');
    }
    if (!d.paperName) m.push('報社名稱');
    if (!d.sClass) m.push('班級');
    if (!d.sNo) m.push('座號');
    if (!d.sName) m.push('姓名');
    return m;
}
function updateDraftStatus() {
    const btn = document.getElementById('btn-submit-draft');
    if (!btn) return;
    const d = getDraft();
    const m = draftMissing(d);
    document.getElementById('draft-status').innerText = m.length ? '還沒完成：' + m.join('、') : '';
    btn.disabled = m.length > 0;
    renderSteps(d);
}
let leadCaret = null;
function trackLeadCaret() {
    const ta = document.getElementById('draft-lead');
    if (ta) leadCaret = [ta.selectionStart, ta.selectionEnd];
}
function citeNote(id) {
    const note = selectedNotes.find(n => n.id === id);
    const ta = document.getElementById('draft-lead');
    if (!note || !ta) return;
    const text = `${note.source}表示：「${note.fullText.replace(/^「|」$/g, '')}」`;
    // 用最後一次游標位置；沒點過導言就接在最後
    const start = leadCaret ? Math.min(leadCaret[0], ta.value.length) : ta.value.length;
    const end = leadCaret ? Math.min(leadCaret[1], ta.value.length) : ta.value.length;
    const before = ta.value.slice(0, start), after = ta.value.slice(end);
    const sep = before && !/[\s，。、]$/.test(before) ? '，' : '';
    ta.value = before + sep + text + after;
    const pos = (before + sep + text).length;
    ta.setSelectionRange(pos, pos);
    leadCaret = [pos, pos];
    ta.classList.remove('flash'); void ta.offsetWidth; ta.classList.add('flash');
    note.cited = true;
    renderNotebooks(); updateDraftStatus();
}

// ===== 進度提示與關卡指示 =====
function updateVisitHint() {
    const n = interviewedTargets.length;
    const el = document.getElementById('visit-hint');
    if (!el) return;
    el.innerText = n >= 4 ? '已聽到多方說法，可以開始寫稿了' : `建議至少訪問 4 位，聽到不同立場再寫稿（還差 ${4 - n} 位）`;
    el.style.color = n >= 4 ? '#2f5130' : '';
}
const STAGES = ['intro-stage', 'explore-stage', 'synthesis-stage', 'result-stage'];
const STAGE_NAMES = ['選台', '採訪', '寫稿', '登報'];
function currentStageNo() {
    const i = STAGES.findIndex(id => !document.getElementById(id).classList.contains('hidden'));
    return i < 0 ? 1 : i + 1;
}
function updateHeaderBack() {
    const btn = document.getElementById('btn-header-back');
    if (!btn) return;
    const cur = currentStageNo();
    const labels = { 2: '返回選台', 3: '返回採訪', 4: '返回寫稿' };
    btn.classList.toggle('hidden', cur === 1);
    btn.classList.toggle('inline-flex', cur !== 1);
    const lab = labels[cur] || '返回';
    document.getElementById('btn-header-back-label').innerText = lab;
    btn.setAttribute('aria-label', lab); btn.setAttribute('title', lab);
}
function goBackStage() {
    const cur = currentStageNo();
    if (cur === 4) backToEditDraft();
    else if (cur === 3) backToFieldStage();
    else if (cur === 2) showConfirm('回到選台會清除目前的採訪紀錄與手札。\n確定要重新選擇新聞台嗎？', '留在現場', '重新選台', resetToStanceSelection);
}
// 麵包屑：點走過的關卡，直接回到那一關
function goToStage(n) {
    const cur = currentStageNo();
    if (n >= cur) return;
    if (n === 1) showConfirm('回到選台會清除目前的採訪紀錄與手札。\n確定要重新選擇新聞台嗎？', cur === 2 ? '留在現場' : '留在這一關', '重新選台', resetToStanceSelection);
    else if (n === 2) backToFieldStage();
    else if (n === 3) backToEditDraft();
}
function backToEditDraft() {
    document.getElementById('result-stage').classList.add('hidden');
    document.getElementById('synthesis-stage').classList.remove('hidden');
    scrollAppTop();
}

function updateStepper() {
    updateHeaderBack();
    const cur = currentStageNo();
    document.querySelectorAll('#stage-stepper li, .stepper-dots i').forEach(el => {
        const n = parseInt(el.dataset.step, 10);
        el.classList.toggle('is-done', n < cur);
        el.classList.toggle('is-current', n === cur);
        if (el.tagName === 'LI') {
            if (n === cur) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
            // 麵包屑：只有走過的關卡可以點回去
            const crumb = el.querySelector('.crumb');
            if (crumb) crumb.disabled = n >= cur;
        }
    });
    const lab = document.getElementById('stage-compact-label');
    if (lab) lab.innerText = `${cur}/4 ${STAGE_NAMES[cur - 1]}`;
}

// ===== 確認對話框 =====
function showConfirm(text, cancelLabel, okLabel, onOk, onCancel) {
    const o = document.getElementById('confirm-overlay');
    document.getElementById('confirm-text').innerText = text;
    const ok = document.getElementById('confirm-ok'), cancel = document.getElementById('confirm-cancel');
    ok.innerText = okLabel; cancel.innerText = cancelLabel;
    const close = () => o.classList.add('hidden');
    ok.onclick = () => { close(); onOk && onOk(); };
    cancel.onclick = () => { close(); onCancel && onCancel(); };
    o.classList.remove('hidden');
    cancel.focus();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-stance-labor')?.addEventListener('click', () => selectStance('labor'));
    document.getElementById('btn-stance-public')?.addEventListener('click', () => selectStance('public'));
    // 彈窗移到 body 最外層，避免被頂部列或容器的疊層蓋住
    ['interview-modal-overlay', 'alert-modal-overlay'].forEach(id => {
        const el = document.getElementById(id);
        if (el) document.body.appendChild(el);
    });


    // 右上角「採訪手札」面板
    const drawer = document.getElementById('notebook-drawer');
    document.body.appendChild(drawer);
    const openDrawer = (half) => {
        renderNotebooks();
        drawer.classList.toggle('is-half', !!half);
        drawer.classList.remove('hidden');
        if (!half) document.body.classList.add('modal-open');
    };
    const closeDrawer = () => {
        drawer.classList.add('hidden');
        drawer.classList.remove('is-half');
        if (document.getElementById('interview-modal-overlay').classList.contains('hidden')) document.body.classList.remove('modal-open');
    };
    document.querySelectorAll('.js-open-notebook').forEach(b => b.addEventListener('click', () => openDrawer(b.dataset.half === '1' && window.innerWidth < 1024)));
    drawer.addEventListener('click', (e) => { if (e.target.closest('[data-close-drawer]')) closeDrawer(); });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        closeDrawer();
        document.getElementById('confirm-overlay').classList.add('hidden');
    });

    // 對話、手札內的按鈕（事件委派）
    const handleAction = (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const act = btn.dataset.action;
        if (act === 'ask') processModalQuestion(btn.dataset.q);
        else if (act === 'save') saveQuote(parseInt(btn.dataset.idx, 10), btn.dataset.reason);
        else if (act === 'cite') citeNote(btn.dataset.note);
        else if (act === 'view') viewNote(btn.dataset.note);
        else if (act === 'undo') removeNote(btn.dataset.note);
        else if (act === 'close') closeInterviewModal();
    };
    ['modal-chat-history', 'modal-ask-panel', 'modal-notebook-list', 'field-notebook-list', 'write-notebook-list'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', handleAction);
    });
    document.getElementById('tab-chat')?.addEventListener('click', () => switchModalTab('chat'));
    document.getElementById('tab-notebook')?.addEventListener('click', () => switchModalTab('notebook'));

    // 點遮罩關閉／Esc 關閉
    document.getElementById('interview-modal-overlay')?.addEventListener('click', (e) => {
        if (e.target.id === 'interview-modal-overlay') closeInterviewModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeInterviewModal();
    });


    // ---- 報紙可編修欄位 ----
    ['generated-headline', 'generated-subtitle'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); el.blur(); }
        });
    });
    document.querySelectorAll('.editable-field').forEach(el => {
        // 貼上時只保留純文字，避免帶入外部樣式而跑版
        el.addEventListener('paste', (e) => {
            e.preventDefault();
            const text = (e.clipboardData || window.clipboardData).getData('text');
            document.execCommand('insertText', false, el.id === 'generated-lead' ? text : text.replace(/\s*\n\s*/g, ' '));
        });
    });
    // 報紙上的修改同步回草稿欄位，返回修改時不會遺失
    const syncBack = { 'generated-headline': 'draft-headline', 'generated-subtitle': 'draft-subtitle', 'generated-lead': 'draft-lead' };
    Object.entries(syncBack).forEach(([from, to]) => {
        document.getElementById(from)?.addEventListener('blur', () => {
            // 組好的報導在報紙上改過字，就改用「自己打字寫」保存，返回時才不會被重新組稿蓋掉
            if (writeMode === 'pick') {
                const read = (id) => document.getElementById(id).innerText.trim();
                const now = { headline: read('generated-headline'), subtitle: read('generated-subtitle'), lead: read('generated-lead') };
                const s = composeStory();
                if (Object.keys(now).some(k => now[k] !== s[k])) moveStoryToType(now);
                return;
            }
            const v = document.getElementById(from).innerText.trim();
            if (v && v !== '（無副標題）') document.getElementById(to).value = v;
        });
    });

    document.getElementById('btn-close-interview-modal')?.addEventListener('click', closeInterviewModal);
    document.getElementById('btn-close-alert')?.addEventListener('click', () => {
        document.getElementById('alert-modal-overlay').classList.add('hidden');
    });

    document.getElementById('go-to-synthesis-btn')?.addEventListener('click', goToSynthesisStage);

    document.getElementById('btn-submit-draft')?.addEventListener('click', submitSelfWrittenNews);

    document.getElementById('btn-header-back')?.addEventListener('click', goBackStage);
    document.querySelectorAll('#stage-stepper .crumb').forEach(btn => {
        btn.addEventListener('click', () => goToStage(parseInt(btn.parentElement.dataset.step, 10)));
    });

    // ===== 匯出 PDF：把報紙頭版存成一頁 A4 PDF 檔（手機、電腦都直接下載） =====
    const loadScript = (src) => new Promise((res, rej) => {
        if (document.querySelector(`script[src="${src}"]`)) return res();
        const el = document.createElement('script');
        el.src = src; el.onload = res; el.onerror = () => rej(new Error('load failed'));
        document.head.appendChild(el);
    });

    const doExportPdf = async () => {
        if (document.getElementById('result-stage').classList.contains('hidden')) {
            showCustomAlert("⚠️ 請先完成寫稿，送交排版出版後，即可在第四關匯出 PDF 喔！");
            return;
        }
        const btn = document.getElementById('btn-export-pdf');
        const label = document.getElementById('export-pdf-label');
        const setLabel = (t) => { label.innerText = t; };
        btn.disabled = true;
        document.activeElement?.blur();

        try {
            setLabel('準備中…');
            await Promise.all([
                loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
                loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
            ]);
            if (document.fonts?.ready) await document.fonts.ready;
            setLabel('PDF 產生中…');

            // 1) 把報紙拍成一張高解析圖（用固定寬度的副本，手機上也不會太窄長）
            const paper = document.getElementById('newspaper-print-container');
            const stage = document.createElement('div');
            stage.style.cssText = 'position:fixed;left:-20000px;top:0;width:760px;pointer-events:none;';
            const copy = paper.cloneNode(true);
            copy.removeAttribute('id');
            copy.querySelectorAll('.no-print').forEach(el => el.remove());
            copy.querySelectorAll('[contenteditable]').forEach(el => {
                el.removeAttribute('contenteditable');
                el.classList.remove('editable-field');
                el.style.outline = 'none'; el.style.background = 'transparent';
            });
            // 有底色的小標籤：固定行高，避免截圖時底色位移
            copy.querySelectorAll('span[class*="bg-"]').forEach(el => {
                el.style.setProperty('display', 'inline-flex', 'important');
                el.style.setProperty('align-items', 'center', 'important');
                el.style.setProperty('line-height', '1', 'important');
                el.style.setProperty('padding', '1px 10px 9px', 'important'); // 補償截圖時中文字基線偏低
                el.style.setProperty('vertical-align', 'middle', 'important');
            });
            // 報頭大字：底部多留一點空間，避免截圖時壓到分隔線
            copy.querySelectorAll('h1').forEach(el => el.style.setProperty('padding-bottom', '0.3em', 'important'));
            stage.appendChild(copy);
            document.body.appendChild(stage);
            let shot;
            try {
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                shot = await html2canvas(copy, {
                    scale: 2.5,
                    backgroundColor: '#fbf8f0',
                    useCORS: true,
                    logging: false
                });
            } finally {
                stage.remove();
            }

            // 2) 放進 A4 直式頁面，置中並保留邊界
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
            const pageW = 210, pageH = 297, margin = 10;
            const ratio = Math.min((pageW - margin * 2) / shot.width, (pageH - margin * 2) / shot.height);
            const w = shot.width * ratio, h = shot.height * ratio;
            pdf.setFillColor(251, 248, 240);
            pdf.rect(0, 0, pageW, pageH, 'F');
            pdf.addImage(shot.toDataURL('image/jpeg', 0.92), 'JPEG', (pageW - w) / 2, margin, w, h);

            const paperName = (document.getElementById('paper-masthead').innerText || '實習記者報').trim();
            const dr = getDraft();
            const who = [dr.sClass, dr.sNo, dr.sName].filter(Boolean).join('_');
            pdf.setProperties({ title: `${paperName} 頭版`, author: who || '實習記者', creator: '新聞守門人' });
            pdf.save(`${who ? who + '_' : ''}${paperName}_頭版.pdf`);
        } catch (err) {
            console.warn(err);
            showCustomAlert(err && err.name === 'SecurityError'
                ? "⚠️ 直接雙擊開啟檔案時，瀏覽器不允許把頭版插圖存進 PDF。\n請改用網站網址開啟，或在本機起伺服器後再匯出。"
                : "⚠️ PDF 產生失敗，請確認網路連線後再試一次。");
        } finally {
            btn.disabled = false;
            setLabel('匯出 PDF');
        }
    };
    document.getElementById('btn-export-pdf')?.addEventListener('click', doExportPdf);

    try { localStorage.removeItem('newsGatekeeper.projection'); } catch (e) {}
    document.documentElement.classList.remove('projection');

    // 寫稿欄位：即時檢查
    document.getElementById('drafting-workspace')?.addEventListener('input', updateDraftStatus);
    ['keyup', 'click', 'select', 'input'].forEach(ev => document.getElementById('draft-lead')?.addEventListener(ev, trackLeadCaret));
    document.getElementById('drafting-workspace')?.addEventListener('change', updateDraftStatus);
    document.getElementById('generated-headline')?.addEventListener('blur', () => {
        const v = document.getElementById('generated-headline').innerText.trim();
        if (v && writeMode === 'type') document.getElementById('draft-headline').value = v;
    });

    // 選類別組稿
    const desk = document.getElementById('drafting-workspace');
    desk.addEventListener('change', onComposeChange);
    desk.addEventListener('click', (e) => {
        const head = e.target.closest('.wstep-head');
        if (head) openStep(head.closest('.wstep').dataset.step);
        else if (e.target.closest('[data-next]')) { if (e.detail < 2) nextStep(); }   // 連點兩下只算一次，避免跳過下一步
        else if (e.target.closest('#compose-go-field')) backToFieldStage();
    });
    document.getElementById('btn-compose-to-type')?.addEventListener('click', composeToType);
    document.getElementById('btn-type-to-compose')?.addEventListener('click', () => { setWriteMode('pick'); openStep(writeStep.pick); });

    // 頂部列高度（寫稿時左側手札固定用）
    const appHeader = document.querySelector('.app-header');
    const syncHeaderH = () => {
        const sticky = getComputedStyle(appHeader).position === 'sticky';
        document.documentElement.style.setProperty('--app-header-h', (sticky ? appHeader.offsetHeight : 0) + 'px');
    };
    window.addEventListener('resize', syncHeaderH);
    new ResizeObserver(syncHeaderH).observe(appHeader);   // 字型載入後頂部列會變高
    syncHeaderH();

    // 關卡切換：更新進度條
    const stageObs = new MutationObserver(() => { updateStepper(); renderNotebooks(); });
    STAGES.forEach(id => stageObs.observe(document.getElementById(id), { attributes: true, attributeFilter: ['class'] }));

    updateStepper(); updateVisitHint(); updateDraftStatus();

    // 不保存進度：重新整理就是從頭開始。順手清掉舊版存在瀏覽器裡的進度資料
    try { localStorage.removeItem('newsGatekeeper.v2'); } catch (e) {}

    calculateBias(0);
    renderNotebooks();
    const notesDetails = document.getElementById('synthesis-notes-details');
    if (notesDetails && window.matchMedia('(min-width: 1024px)').matches) notesDetails.open = true;
    setupScene();

    const introStage = document.getElementById('intro-stage');
    const syncIntro = () => document.body.classList.toggle('on-intro', !introStage.classList.contains('hidden'));
    new MutationObserver(syncIntro).observe(introStage, { attributes: true, attributeFilter: ['class'] });
    syncIntro();
});
