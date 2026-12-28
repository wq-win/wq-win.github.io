(function (global) {
    let index = null;
    let root = '../';
    let indexRequest = null;
    let indexFailed = false;
    let bound = false;
    let searchInvoker = null;

    const lobby = 'game/index.html';
    const solo = 'game/paodekuai.html';
    const roomFragment = '#friend-rooms-title';
    const roomQueries = new Set(['南昌麻将', '好友开房', '好友联机', '开房间', '房间号',
        '跑得快联机', '在线跑得快', '跑得快房间', '南昌麻将联机',
        '房间码', '六位房间码', '六位房间号', '6位房间号', '好友牌桌', '加入房间', '跑得快开房', '南昌麻将开房',
        '6位房间码', '输入房间码', '跑得快好友开房', '跑得快房间码', '南昌麻将房间码', '开房间的模式', '手机开房',
        '跑得快怎么和好友玩', '手机版跑得快联机', '怎么加入跑得快房间',
        '好友联机南昌麻将', '南昌麻将好友联机', '好友联机跑得快']);
    const snakeRoomQueries = new Set(['蛇蛇好友房', '蛇蛇糖果场好友房', '贪吃蛇好友房', '贪吃蛇联机', '好友联机贪吃蛇', '蛇蛇糖果场联机']);
    const englishStages = { 小学: 'primary', 初中: 'junior', 高中: 'senior', 大学: 'college' };

    function englishStageResult(query) {
        const match = /^(?:(小学|初中|高中|大学)英语|英语(小学|初中|高中|大学))$/.exec(query.replace(/\s/g, ''));
        if (!match) return null;
        const label = match[1] || match[2], stage = englishStages[label];
        return { url: 'english/index.html?stage=' + stage + '#stage-' + stage,
            cardTitle: label + '英语课程', seriesLabel: '英语学习', question: '打开课程目录，按学段选课' };
    }

    function languageFoundationResult(query) {
        const intent = query.replace(/\s/g, '');
        if (/^日语(?:平假名|片假名)$/.test(intent)) {
            return { url: 'languages/ja.html#kana', cardTitle: '日语 · 平假名与片假名',
                seriesLabel: '日语学习', question: '打开第 1 课：五元音、两套假名与长音基础（文字课程）' };
        }
        if (/^德语(?:字母发音|发音)$/.test(intent)) {
            return { url: 'languages/de.html#sounds', cardTitle: '德语 · 字母和常见字母组合',
                seriesLabel: '德语学习', question: '打开第 1 课：ei、ie、sch 等常见拼读组合（文字课程）' };
        }
        if (/^俄语(?:西里尔字母|重音)$/.test(intent)) {
            return { url: 'languages/ru.html#cyrillic', cardTitle: '俄语 · 西里尔字母与重音',
                seriesLabel: '俄语学习', question: '打开第 1 课：字母辨认与重音基础（文字课程）' };
        }
        return null;
    }

    function foldWidth(text) {
        return text.replace(/[\uFF01-\uFF5E\u3000]/g, (char) =>
            char === '\u3000' ? ' ' : String.fromCharCode(char.charCodeAt(0) - 0xFEE0));
    }

    function preferredPath(normalizedQuery) {
        const intent = normalizedQuery.replace(/\s/g, '');
        const roomIntent = intent.replace(/\?$/, '');
        const roomQuestion = /^(?:(?:怎么|如何)(?:加入房间|开房间)|(?:跑得快|南昌麻将)(?:怎么|如何)开房)$/.test(roomIntent);
        return roomQueries.has(roomIntent) || roomQuestion ? lobby : intent === '跑得快单机' ? solo : null;
    }

    function resultHref(item, preferred) {
        if (preferred !== lobby || item.url !== lobby) return root + item.url;
        const target = new URL(root + lobby, global.location.href);
        const here = global.location;
        const directory = target.pathname.slice(0, -'index.html'.length);
        if (target.origin === here.origin && (here.pathname === target.pathname || here.pathname === directory)) {
            return here.pathname + here.search + roomFragment;
        }
        return root + lobby + roomFragment;
    }

    function normalize(text) {
        return foldWidth(String(text || ''))
            .toLowerCase()
            .replace(/[‐‑–—]/g, '-')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function numberedPaperQuery(query) {
        const match = /^(强化学习|大语言模型|机器人学习|机器人经典基础|rl|llm)\s*(?:系列\s*)?(第\s*)?(\d{1,3})\s*(篇)?$/.exec(query);
        if (!match || (!match[2] && !match[4])) return null;
        const series = {
            '强化学习': 'rl', rl: 'rl', '大语言模型': 'llm', llm: 'llm',
            '机器人学习': 'robot-learn', '机器人经典基础': 'robot-classic'
        }[match[1]];
        const number = Number(match[3]);
        return { series, number };
    }

    function languageTermKey(query) {
        const reverse = /^((?:[3-9]|1[012]|[三四五六七八九])年级|高[一二三123])([上下](?:册|学期)?)(日语|德语|俄语)(?:学习)?$/.exec(query.replace(/\s/g, ''));
        if (reverse) query = reverse[3] + reverse[1] + reverse[2];
        const match = /^(日语|德语|俄语)(?:学习)?(?:([1-9]|1[012]|[一二三四五六七八九])年级|高([一二三123]))([上下])(?:册|学期)?$/
            .exec(query.replace(/\s/g, ''));
        if (!match) return null;
        const [, language, grade, high, term] = match;
        const number = high
            ? 9 + (Number(high) || '一二三'.indexOf(high) + 1)
            : Number(grade) || '一二三四五六七八九'.indexOf(grade) + 1;
        return language + 'g' + number + (term === '上' ? 'a' : 'b');
    }

    function schoolQuery(query) {
        const match = /^(?:([3-9三四五六七八九])年级|(高[一二三]))\s*(?:([上下])(?:学期|册|(?=\s|$))\s*)?(.*)$/.exec(query);
        if (!match) return null;
        const [, level, high, semester, topic] = match;
        const grade = high || (/^[3-9]$/.test(level) ? '三四五六七八九'[Number(level) - 3] : level) + '年级';
        return { grade, semester, topic };
    }

    function subsequence(needle, hay) {
        let i = 0;
        for (let j = 0; j < hay.length && i < needle.length; j += 1) {
            if (hay[j] === needle[i]) i += 1;
        }
        return i === needle.length;
    }

    function ngrams(text, size) {
        const grams = [];
        if (text.length < size) {
            if (text) grams.push(text);
            return grams;
        }
        for (let i = 0; i <= text.length - size; i += 1) {
            grams.push(text.slice(i, i + size));
        }
        return grams;
    }

    function editClose(a, b) {
        if (!a || !b) return false;
        if (Math.abs(a.length - b.length) > 2) return false;
        if (a.length < 4 && b.length < 4) return a === b;
        const long = a.length >= b.length ? a : b;
        const short = a.length >= b.length ? b : a;
        if (long.includes(short) && short.length >= 4) return true;
        let misses = 0;
        let i = 0;
        let j = 0;
        while (i < a.length && j < b.length) {
            if (a[i] === b[j]) {
                i += 1;
                j += 1;
            } else {
                misses += 1;
                if (misses > 2) return false;
                if (a.length > b.length) i += 1;
                else if (b.length > a.length) j += 1;
                else {
                    i += 1;
                    j += 1;
                }
            }
        }
        misses += (a.length - i) + (b.length - j);
        return misses <= 2;
    }

    function scoreItem(item, q) {
        if (!q) return 0;
        const hay = normalize([
            item.title, item.cardTitle, item.question, item.excerpt,
            item.seriesLabel, item.year, item.era, item.kind
        ].join(' '));
        // An exact series-name query should lead to its reading directory.
        const isSeriesHub = item.kind === 'page' && item.id === item.series + ':index';
        let score = isSeriesHub && q === normalize(item.seriesLabel) ? 200 : 0;
        if (hay.includes(q)) score += 120;
        if (normalize(item.cardTitle).includes(q)) score += 80;
        if (normalize(item.title).includes(q)) score += 50;
        const tokens = q.split(' ').filter(Boolean);
        tokens.forEach((token) => {
            if (hay.includes(token)) score += 24;
            else if (subsequence(token, hay)) score += 10;
            else if (editClose(token, normalize(item.cardTitle).replace(/\s/g, ''))) score += 16;
        });
        ngrams(q.replace(/\s/g, ''), 2).forEach((gram) => {
            if (gram && hay.includes(gram)) score += 3;
        });
        return score;
    }

    function scoreForQuery(item, query, school) {
        if (!school || item.series !== 'english' || item.kind !== 'lesson') return scoreItem(item, query);
        // The index publishes the grade in era and the term as the second label in question.
        if (item.era !== school.grade) return 0;
        if (school.semester && item.question.split(' · ', 2)[1] !== school.semester) return 0;
        const score = school.topic ? scoreItem(item, school.topic) : 24;
        return score >= 18 ? score + 120 : 0;
    }

    function highlight(text, query) {
        const source = String(text || '');
        const q = query.trim();
        if (!q) return source;
        const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Each folded character maps to one code unit in the displayed source.
        let out = '', start = 0;
        for (const match of foldWidth(source).matchAll(new RegExp(escaped, 'ig'))) {
            const end = match.index + match[0].length;
            out += source.slice(start, match.index) + '<mark>' + source.slice(match.index, end) + '</mark>';
            start = end;
        }
        return out + source.slice(start);
    }

    function renderResults(rawQuery) {
        const box = document.getElementById('site-search-results');
        if (!box) return;
        if (!index) {
            const state = indexFailed ? 'failed' : 'loading';
            if (box.firstElementChild?.dataset.searchIndexState === state) return;
            box.innerHTML = indexFailed
                ? '<p data-search-index-state="failed" class="text-gray-500 py-4 text-center" role="status">搜索索引加载失败。</p>' +
                    '<button type="button" id="site-search-retry" class="mx-auto block min-h-[44px] rounded-lg border border-gray-300 px-4 py-2 text-primary">重试搜索</button>'
                : '<p data-search-index-state="loading" class="text-gray-500 py-6 text-center" role="status">正在加载搜索索引…</p>';
            return;
        }
        const query = foldWidth(rawQuery);
        if (!query.trim()) {
            box.innerHTML = '<p class="text-gray-500 py-6 text-center">输入标题、方法名、年份或中文关键词。拼写差一点也可以。</p>';
            return;
        }
        const normalizedQuery = normalize(query);
        const preferred = preferredPath(normalizedQuery);
        const school = schoolQuery(normalizedQuery);
        const paper = numberedPaperQuery(normalizedQuery);
        const termKey = languageTermKey(normalizedQuery);
        const ranked = termKey
            ? index.filter((item) => item.kind === 'course-term' && item.termKey === termKey)
                .map((item) => ({ item }))
            : paper
            ? index.filter((item) => item.kind === 'paper' && item.series === paper.series
                && Number(/^(\d+)-/.exec(item.id.slice(paper.series.length + 1))?.[1]) === paper.number)
                .map((item) => ({ item }))
            : index
            .filter((item) => item.kind !== 'course-term')
            .map((item) => ({ item, score: scoreForQuery(item, normalizedQuery, school), promoted: preferred === item.url }))
            .filter((entry) => entry.promoted || entry.score >= 18)
            .sort((a, b) => Number(b.promoted) - Number(a.promoted) || b.score - a.score)
            .slice(0, 20);
        const shortcut = snakeRoomQueries.has(normalizedQuery.replace(/\s/g, '').replace(/\?$/, ''))
            ? { url: 'game/snake-arena.html#friend-room-entry', cardTitle: '蛇蛇糖果场 · 好友房',
                seriesLabel: '好友联机', question: '2–4 人同场，手机开房或输入六位房间号' }
            : englishStageResult(normalizedQuery) || languageFoundationResult(normalizedQuery) ||
                (/^生活动态$/.test(normalizedQuery.replace(/\s/g, '')) ? { url: 'life/', cardTitle: '生活动态',
                    seriesLabel: 'MyLog', question: '按日期浏览照片和文字记录' } : null);
        if (shortcut) {
            ranked.unshift({ item: shortcut });
            ranked.length = Math.min(ranked.length, 20);
        }
        if (!ranked.length) {
            box.innerHTML = '<p class="text-gray-500 py-6 text-center">没有匹配。可以试试 PPO、注意力、A*、DMP。</p>';
            return;
        }
        box.innerHTML = ranked.map(({ item }) => `
            <a class="site-search-hit" href="${resultHref(item, preferred)}">
                <div class="flex justify-between gap-3 mb-1">
                    <span class="font-medium text-gray-800">${highlight(item.cardTitle, query)}</span>
                    <span class="text-xs text-gray-400 shrink-0">${item.seriesLabel}${item.year ? ' · ' + item.year : ''}</span>
                </div>
                <p class="text-gray-500">${highlight(item.question || item.excerpt, query)}</p>
            </a>
        `).join('');
    }

    function openModal(event) {
        const modal = document.getElementById('site-search-modal');
        const input = document.getElementById('site-search-input');
        if (!modal) return;
        if (modal.classList.contains('hidden')) {
            searchInvoker = event?.currentTarget || document.activeElement;
            modal.classList.remove('hidden');
        }
        if (input) {
            input.focus();
            renderResults(input.value);
        }
    }

    function closeModal(target = searchInvoker) {
        const modal = document.getElementById('site-search-modal');
        if (!modal || modal.classList.contains('hidden')) return;
        modal.classList.add('hidden');
        searchInvoker = null;
        if (target?.isConnected) target.focus({ preventScroll: true });
    }

    function bind() {
        if (bound) return;
        bound = true;
        const button = document.getElementById('site-search-button');
        const modal = document.getElementById('site-search-modal');
        const input = document.getElementById('site-search-input');
        if (button) button.addEventListener('click', openModal);
        const close = document.getElementById('site-search-close');
        if (close) {
            close.addEventListener('click', () => closeModal());
            close.hidden = false;
        }
        if (modal) {
            modal.addEventListener('click', (event) => {
                if (event.target === modal) closeModal();
                if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
                    event.ctrlKey || event.shiftKey || event.altKey) return;
                const link = event.target.closest('.site-search-hit');
                if (!link) return;
                const term = /\/languages\/(?:ja|de|ru)-(?:primary|junior|senior)\.html$/.test(link.pathname)
                    && /^#g(?:[3-9]|1[012])[ab]$/.test(link.hash);
                const foundation = /\/languages\/ja\.html$/.test(link.pathname) && link.hash === '#kana'
                    || /\/languages\/de\.html$/.test(link.pathname) && link.hash === '#sounds'
                    || /\/languages\/ru\.html$/.test(link.pathname) && link.hash === '#cyrillic';
                if (link.hash !== roomFragment && !term && !foundation) return;
                const target = new URL(link.href);
                const here = global.location;
                if (target.origin !== here.origin || target.pathname !== here.pathname || target.search !== here.search) return;
                const heading = document.getElementById(link.hash.slice(1));
                if (!heading) {
                    closeModal();
                    return;
                }
                if (!heading.hasAttribute('tabindex')) {
                    heading.setAttribute('tabindex', '-1');
                    heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
                }
                closeModal(heading);
            });
        }
        if (input) {
            input.addEventListener('input', () => renderResults(input.value));
        }
        const results = document.getElementById('site-search-results');
        if (results) {
            results.addEventListener('click', (event) => {
                if (!event.target.closest('#site-search-retry')) return;
                if (input) input.focus();
                init(root);
            });
        }
        document.addEventListener('keydown', (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                openModal();
            }
            if (event.key === 'Escape') closeModal();
        });
    }

    function init(pathRoot) {
        root = pathRoot || '../';
        if (index) return Promise.resolve();
        if (indexRequest) return indexRequest;

        const script = document.querySelector('script[src*="search.js"], script[src*="site-chrome.js"]');
        const input = document.getElementById('site-search-input');
        indexFailed = false;
        if (input) renderResults(input.value);

        indexRequest = fetch(new URL('../data/search-index.json', script.src).href)
            .then((response) => {
                if (!response.ok) throw new Error('Search index request failed');
                return response.json();
            })
            .then((data) => {
                if (!Array.isArray(data)) throw new Error('Invalid search index');
                index = data;
            })
            .catch(() => {
                indexFailed = true;
            })
            .finally(() => {
                indexRequest = null;
                if (input) renderResults(input.value);
            });
        return indexRequest;
    }

    global.SiteSearch = { init, bind, open: openModal };
})(window);
