# MyLog

[![中文](https://img.shields.io/badge/中文-阅读中文版-64748b?style=for-the-badge)](README.zh-CN.md)
[![English](https://img.shields.io/badge/English-Current-2563eb?style=for-the-badge)](README.md)

Paper-reading notes, language courses, interactive algorithm demos, and browser games by **wq-win**.

[Visit the site](https://wq-win.github.io/) · [Demos & games](https://wq-win.github.io/game/) · [Life timeline](https://wq-win.github.io/life/) · [RSS](https://wq-win.github.io/rss.xml) · [Report an issue](https://github.com/wq-win/wq-win.github.io/issues)

The site is built with HTML, CSS, and JavaScript and hosted on GitHub Pages. Its articles and game interfaces are primarily in Chinese; the buttons above switch the README language.

## Explore

### Paper-reading series

| Series | Papers | Focus |
| --- | ---: | --- |
| [Reinforcement learning](https://wq-win.github.io/rl/) | 100 | Value estimation, policies, world models, and language-model RL |
| [Large language models](https://wq-win.github.io/llm/) | 100 | Representations, pretraining, retrieval, alignment, and reasoning |
| [Robot learning](https://wq-win.github.io/robot-learn/) | 100 | Demonstrations, interaction, motion primitives, and vision-language-action models |
| [Classic robotics](https://wq-win.github.io/robot-classic/) | 100 | Geometry, estimation, planning, control, and SLAM |

Each series begins with a Day 0 reading guide, followed by a timeline and closing overview. Notes distinguish the paper's claims, evidence from the original source, and explanatory derivations.

- Search across series and browse by research era
- Read Markdown-based articles with formulas, diagrams, and previous/next navigation
- Explore the [concept map](https://wq-win.github.io/map.html), [glossary](https://wq-win.github.io/glossary.html), and related papers
- Read with section-aware navigation and symbols, bilingual first-occurrence notes, and accessible mobile term dialogs
- Search the shared 104-concept glossary and 70 scoped symbol entries
- Use light/dark themes and responsive layouts; choose Static, Floating Light, Aurora or Stardust with strength, speed and pause in the appearance menu

### Reinforcement Learning Algorithms

[Reinforcement Learning Algorithms / 大话强化学习算法](https://wq-win.github.io/dahua-rl/) is a separate five-part Chinese tutorial covering DDPG, PPO, TD3, SAC, and TQC through a running racing example. It is not part of the 400-paper collection above.

### Language learning

The [language hub](https://wq-win.github.io/languages/) groups the existing 171 English lessons with 53 original lessons each in [Japanese](https://wq-win.github.io/languages/ja.html), [German](https://wq-win.github.io/languages/de.html), and [Russian](https://wq-win.github.io/languages/ru.html). Each new track has five preparation lessons, two lessons per term from Grade 3 through Grade 12, and two lessons in each of four college skills modules. The tracks include worked examples, explained practice and links to further resources. Grade bands describe progression, not alignment with a particular textbook or exam.

[English learning](https://wq-win.github.io/english/) follows primary, junior-secondary, senior-secondary and university ability stages. Each original lesson includes instruction, worked examples, exercises and explained answers. Browse by stage/grade/module, use the shared search, and read the explained answers.

Jiangxi/PEP textbook alignment is provisional, not a verified unit-by-unit or word-by-word match. The course excludes listening; 80%/95% are written-practice goals, not guaranteed exam scores. The [coverage table](https://wq-win.github.io/english/coverage.html) links authored objectives to real teaching and practice; [sources and scope](https://wq-win.github.io/english/sources.html) separate that evidence from uncompleted external textbook/standards audits.

English has an independent static build and tests: see [ENGLISH_BUILD.md](ENGLISH_BUILD.md). It does not change the existing paper audits or treat opening a lesson as mastery.

### 3D world

The [3D world hub](https://wq-win.github.io/world/) opens the [neighborhood walkthrough](https://wq-win.github.io/world/neighborhood.html), a fictional WebGL prototype with orbit and walking views, building selection, collision boundaries and a scale-preserving expansion from 240 × 200 m (10 buildings) to 496 × 440 m (18 buildings). The scenes are illustrative, not a real map. Uses bundled Three.js under its [MIT license](world/THREE-LICENSE.txt). See [the reproducible source](tools/world-src/README.md).
The [Linchuan 3D walkthrough V5](https://wq-win.github.io/world/linchuan.html) uses public map footprints and a fixed metric coordinate frame, including 775 footprint shapes over 1,950 × 1,500 m, simulated pedestrians, traffic and original music. Initial loading prioritizes the two residential areas, preparing the surrounding blocks in the background. Twelve simulated dog walkers and 128 illustrative road covers appear at walking/close-view distance, with dedicated look-at controls. Heights, facade and entrances are illustrative; model numbers are not official building numbers. [Data and licenses](world/linchuan-data-license.txt).


### Interactive demos

The [demo hub](https://wq-win.github.io/game/) includes 29 algorithm demos:

- Reinforcement learning (7): Q-learning, value iteration, REINFORCE, SARSA vs. Q-learning, Dyna-Q, DQN, and PPO
- Language models (7): attention, positional encoding, Softmax temperature, BPE, LoRA, RoPE, and KV Cache
- Classic robotics (9): A*, RRT, Kalman filtering, potential fields, PID, ICP, PRM, RRT*, and MPC
- Robot learning (6): DMP, DAgger, domain randomization, ProMP, HER, and Diffusion Policy

### Browser games

- [Rhythm Preview / 提肛节拍](https://wq-win.github.io/game/pelvic-rhythm.html): 159 public-domain or CC0 recordings (124 independent vocal tracks, 59 with creator-published lyrics, some with approximate partial line synchronization); continuous cue/beat preview, searchable shuffled library, and a separate 300-title annual pop reference catalog (2021–2026, metadata only) with local-only audio import. Preview only; charts await listening review.
- [Sweet Serpents / 蛇蛇糖果场](https://wq-win.github.io/game/snake-arena.html): continuous steering, boosts and loot drops in endless, timed and three-team AI matches. A separate [2–4-player friend room](https://wq-win.github.io/game/snake-arena.html#friend-room-entry) lets you host from your phone or join with a six-digit code.
- [Snow Camp / 雪境营地](https://wq-win.github.io/game/snow-camp.html): an original single-player snow-town survival prototype. Assign eight residents, gather fuel and food, upgrade the camp, and survive five days. Local browser saves; no account or server needed.
- [Mini Tower Defense / 迷你塔防](https://wq-win.github.io/game/tower-defense.html): defend a forest path through 20 increasingly difficult levels of six waves each with arrow, magic, and cannon towers. Build, upgrade, pause, or speed up the battle.
- [Net / 接线谜题](https://wq-win.github.io/game/net.html): rotate wire tiles to connect the source and light the terminals. Twenty levels grow from 5×5 to 14×15 cells, with solvable generated boards, reset, hints, and keyboard controls.

- [Solo Paodekuai / 跑得快（单机）](https://wq-win.github.io/game/paodekuai.html): play against two computer opponents with 16 cards each. Includes tap/drag selection, cycling legal-move hints, automatic passes when no response is possible, and a public-information card counter. The counter subtracts your hand and played cards without revealing either opponent's hand.
- [Friend rooms / 好友联机](https://wq-win.github.io/game/#friend-rooms-title): three-player Paodekuai and 2–4-player Nanchang Mahjong, which also supports solo play. Join with a six-digit room code.
- [Doudizhu endgames / 斗地主残局](https://wq-win.github.io/game/doudizhu.html): 16 one-on-one, face-up puzzles with strategic hints, restart confirmation, saved completion progress, and explicit replay/next-level controls. Hints select a move without playing it; a search-limit fallback is labeled as a legal suggestion rather than a guaranteed win.
- [Spider Solitaire](https://wq-win.github.io/game/spider.html), [Sudoku](https://wq-win.github.io/game/sudoku.html), and [Jianghu Slay](https://wq-win.github.io/game/jianghu-slay/)

All individual games and algorithm demos offer a player-style fullscreen control. Supported touch browsers also attempt landscape orientation; unsupported browsers use an in-page immersive mode with a rotation hint. Entering or leaving the screen mode does not reload the game or clear progress.

Paodekuai and Doudizhu share blue-and-gold table styling, original character portraits, and illustrated court cards. See the [asset notes](game/assets/paodekuai/README.md) for their provenance.

## Run locally

Requirements: Git and Python 3. Node.js 20+ is needed to rebuild the site or run regression tests.

```sh
git clone https://github.com/wq-win/wq-win.github.io.git
cd wq-win.github.io
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://localhost:8000/> in a browser. Serve the repository root over HTTP so root-relative assets and the fetched search index work correctly. No package installation or build step is needed to preview the committed site. Some article-rendering libraries load from CDNs and require internet access.

## Project structure

```text
wq-win.github.io/
├── index.html                 # Site homepage
├── README.md                  # English guide
├── README.zh-CN.md             # Chinese guide
├── rl/                        # Reinforcement-learning series
├── llm/                       # Language-model series
├── robot-learn/               # Robot-learning series
├── robot-classic/             # Classic-robotics series
│   └── (each series has HTML pages, posts/, and js/catalog.js)
├── dahua-rl/                  # Five-part reinforcement learning tutorial
├── game/                      # Games and grouped algorithm demos
│   └── assets/paodekuai/       # Shared card-table artwork
├── life/                      # Life updates: text and photos by date
├── css/                       # Site and game styles
├── fonts/                     # Local icon fonts
├── js/                        # Site scripts, renderers, and game engines
├── data/search-index.json     # Generated cross-series search index
├── scripts/                   # Paper-series generation scripts
├── tools/                     # Site-data builder and regression tests
├── map.html                   # Cross-series concept map
├── glossary.html              # Terminology glossary
├── rss.xml                    # RSS feed
└── sitemap.xml                # Sitemap
```

## Maintain the site

### Articles and navigation

1. Keep Markdown sources in the relevant series' `posts/` directory.
2. Update the corresponding HTML page and `js/catalog.js` in that series. Article pages embed their Markdown, so changing a `.md` source alone does not update the published article.
3. Use the current `npm run build` and `npm test` workflow in [READING_BUILD.md](READING_BUILD.md), including matching public source/figure records. Counts are derived from validated catalogs. The old `scripts/build-rl.py` and `scripts/build-paper-series.py` are legacy importers with author-specific source paths, not the current reading build.
4. After updating pages and catalogs, regenerate the search index, related-paper data, sitemap, RSS, and robots file:

```sh
python3 tools/build-site-data.py
```

Site identity and navigation are configured in `js/site-config.js`. Shared appearance lives in `css/style.css`; individual HTML pages also define Tailwind settings. Card-game styles and controllers have their own files under `css/` and `js/`.

### Game checks

Run from the repository root with Node.js:

```sh
npm run test:games
node tools/paodekuai-ui-test.js
node tools/doudizhu-ui-test.js
git diff --check
```

Install dependencies with `npm ci`. The full game suite and the focused scripts above do not replace browser checks for layout, touch and accessibility. Test friend rooms in separate browser sessions by creating and joining a room, syncing a play, and reconnecting after refresh. See the [Paodekuai checklist](tools/paodekuai-qa.md) and [Doudizhu checklist](tools/doudizhu-qa.md).

### Reading-layer checks

The 400 paper pages and four Day 0 guides include static text and local KaTeX math, so the article remains readable without JavaScript. Shared scripts add the reading tools. See the [reading build and QA guide](tools/reading-qa.md) for source-preservation checks, regeneration commands and the original LSTM formula caveat.

### GitHub Pages

The committed files form a static site and can be served directly from the repository root. If you fork the project, update site URLs in `js/site-config.js` and `tools/build-site-data.py`, regenerate site data, and configure GitHub Pages for your own repository. Root-relative asset paths assume the site is hosted at the domain root.

## Dependencies and credits

- HTML, CSS, and vanilla JavaScript
- Tailwind CSS v3 and Font Awesome for styling and icons
- AOS for scroll animations
- Marked, KaTeX, and Mermaid for article rendering
- Original blog design inspiration: Lilian Weng's blog
- Card-table artwork: [creation and reuse notes](game/assets/paodekuai/README.md)

## License

MIT, as declared in the original README. A standalone `LICENSE` file is not currently included in this repository. Third-party dependencies retain their own licenses.
