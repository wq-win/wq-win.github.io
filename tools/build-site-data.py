#!/usr/bin/env python3
"""Generate search index, related-paper map, sitemap, RSS, and robots.txt."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://wq-win.github.io"

SERIES = [
    {
        "id": "rl",
        "dir": "rl",
        "label": "强化学习",
        "catalog": "rl/js/catalog.js",
        "marker": "window.RL_POSTS",
    },
    {
        "id": "llm",
        "dir": "llm",
        "label": "大语言模型",
        "catalog": "llm/js/catalog.js",
        "marker": "window.SERIES_POSTS",
    },
    {
        "id": "robot-learn",
        "dir": "robot-learn",
        "label": "机器人学习",
        "catalog": "robot-learn/js/catalog.js",
        "marker": "window.SERIES_POSTS",
    },
    {
        "id": "robot-classic",
        "dir": "robot-classic",
        "label": "机器人经典基础",
        "catalog": "robot-classic/js/catalog.js",
        "marker": "window.SERIES_POSTS",
    },
]

ALIASES = {
    "ppo": ["ppo"],
    "trpo": ["trpo"],
    "gae": ["gae"],
    "reinforce": ["reinforce"],
    "q-learning": ["q-learning", "double-q", "double-dqn", "dqn", "dueling-dqn", "qr-dqn"],
    "dqn": ["dqn", "double-dqn", "dueling-dqn", "rainbow", "per", "c51", "qr-dqn"],
    "ddpg": ["dpg", "ddpg", "td3", "naf"],
    "sac": ["sac"],
    "her": ["her"],
    "gps": ["gps"],
    "gail": ["gail"],
    "dagger": ["dagger"],
    "dreamer": ["dreamer", "dreamerv3", "daydreamer"],
    "mbpo": ["mbpo"],
    "pets": ["pets"],
    "cql": ["cql"],
    "awac": ["awac"],
    "iql": ["iql"],
    "dpo": ["dpo", "mbdpo", "ipo", "kto"],
    "instructgpt": ["instructgpt", "rlaif"],
    "grpo": ["grpo", "dr-grpo"],
    "r1": ["r1"],
    "dapo": ["dapo"],
    "transformer": ["transformer", "transformer-xl"],
    "attention": ["attention", "flashattention", "gqa"],
    "bert": ["bert", "roberta", "albert", "electra"],
    "gpt": ["gpt", "gpt2", "gpt3", "gpt4"],
    "lora": ["lora", "qlora", "adapters", "prefix-tuning", "prompt-tuning"],
    "rag": ["rag", "self-rag", "dpr", "realm", "fid", "graphrag"],
    "clip": ["clip", "clipport", "blip2", "flamingo", "llava"],
    "moe": ["sparse-moe", "switch", "gshard", "mixtral"],
    "mamba": ["mamba", "mamba2"],
    "llama": ["llama", "llama2"],
    "astar": ["astar", "dstar", "dstar-lite", "anytime-dstar"],
    "rrt": ["rrt", "rrt-connect", "rrtstar", "informed-rrtstar", "bitstar"],
    "slam": ["graphslam", "fastslam", "orbslam", "orbslam2", "orbslam3", "lsdslam", "svo", "dso", "ptam"],
    "kalman": ["kalman", "isam", "isam2", "g2o", "se-sync"],
    "icp": ["icp", "kissicp", "loam", "legoloam", "liosam", "fastlio2"],
    "occupancy": ["occupancy", "octomap"],
    "dmp": ["dmp", "promp"],
    "diffusion": ["diffusion-policy", "diffuser", "dp3", "diffusion-rl", "rdt"],
    "vla": ["rt1", "rt2", "openvla", "openvla-oft", "pi0", "pi05", "smolvla", "groot", "octo"],
    "saycan": ["saycan", "palm-e", "voxposer"],
    "worldmodel": ["dreamer", "dreamerv3", "daydreamer", "worldsample", "tdmpc", "tdmpc2"],
}

EXTRA_EDGES = [
    ("rl:61-cpo", "rl:14-trpo"),
    ("rl:62-qr-dqn", "rl:28-c51"),
    ("rl:16-dqn", "game:rl-dqn"),
    ("rl:27-ppo", "game:rl-ppo"),
    ("llm:046-rope", "game:llm-rope"),
    ("llm:073-gqa", "game:llm-kv-cache"),
    ("robot-classic:062-rrtstar", "game:classic-rrt-star"),
    ("robot-classic:094-cheetah-mpc", "game:classic-mpc"),
    ("robot-learn:022-her", "game:learn-her"),
    ("robot-learn:061-diffusion-policy", "game:learn-diffusion-policy"),
    ("rl:03-dyna", "game:rl-dyna"),
    ("llm:047-lora", "game:llm-lora"),
    ("robot-classic:035-prm", "game:classic-prm"),
    ("robot-learn:008-promp", "game:learn-promp"),
    ("rl:27-ppo", "llm:054-instructgpt"),
    ("rl:47-instructgpt", "llm:054-instructgpt"),
    ("rl:49-dpo", "llm:075-dpo"),
    ("rl:52-grpo", "llm:086-deepseekmath"),
    ("rl:52-grpo", "llm:094-r1"),
    ("rl:53-r1", "llm:094-r1"),
    ("rl:54-dapo", "llm:097-dapo"),
    ("rl:12-gps", "robot-learn:009-gps"),
    ("rl:23-gail", "robot-learn:015-gail"),
    ("rl:99-apprenticeship-irl", "robot-learn:002-apprenticeship"),
    ("rl:100-maximum-entropy-irl", "robot-learn:003-maxent-irl"),
    ("rl:26-her", "robot-learn:022-her"),
    ("rl:17-ddpg", "robot-learn:011-ddpg"),
    ("rl:30-sac", "robot-learn:025-sac"),
    ("rl:31-td3", "robot-learn:026-td3"),
    ("rl:35-pets", "robot-learn:029-pets"),
    ("rl:39-mbpo", "robot-learn:033-mbpo"),
    ("rl:40-dreamer", "robot-learn:037-dreamer"),
    ("rl:42-cql", "robot-learn:038-cql"),
    ("rl:43-awac", "robot-learn:039-awac"),
    ("rl:46-iql", "robot-learn:047-iql"),
    ("rl:56-mbdpo", "robot-learn:097-mbdpo"),
    ("rl:57-worldsample", "robot-learn:099-worldsample"),
    ("llm:043-clip", "robot-learn:046-clipport"),
    ("llm:043-clip", "robot-learn:065-rt2"),
    ("llm:060-react", "robot-learn:051-saycan"),
    ("llm:071-llava", "robot-learn:082-openvla"),
    ("robot-learn:001-dmp", "robot-classic:065-min-snap"),
    ("robot-learn:014-hand-eye", "robot-classic:024-hand-eye"),
    ("robot-classic:003-astar", "robot-classic:040-rrt"),
    ("robot-classic:002-kalman", "robot-classic:041-mcl"),
    ("rl:04-q-learning", "game:rl-q-learning"),
    ("rl:04-q-learning", "game:rl-value"),
    ("llm:007-attention", "game:llm-attention"),
    ("llm:015-transformer", "game:llm-attention"),
    ("robot-classic:003-astar", "game:classic-astar"),
    ("robot-classic:040-rrt", "game:classic-rrt"),
    ("robot-learn:001-dmp", "game:learn-dmp"),
    ("rl:05-reinforce", "game:rl-pg"),
    ("rl:02-td-lambda", "game:rl-value"),
    ("llm:015-transformer", "game:llm-pe"),
    ("llm:017-gpt", "game:llm-softmax"),
    ("robot-classic:002-kalman", "game:classic-kalman"),
    ("robot-classic:014-potential-field", "game:classic-potential"),
    ("robot-learn:006-dagger", "game:learn-dagger"),
    ("rl:06-sarsa", "game:rl-cliff"),
    ("llm:011-bpe", "game:llm-bpe"),
    ("robot-classic:013-impedance", "game:classic-pid"),
    ("robot-classic:028-icp", "game:classic-icp"),
    ("robot-learn:018-domain-randomization", "game:learn-dr"),
]

STATIC_PAGES = [
    {"url": "game/function-visualizer.html", "title": "函数实验室 · 常见函数参数可视化", "cardTitle": "函数实验室", "question": "正态分布 均值 标准差 三角函数 幅值 频率 相位 多项式 指数 对数 幂函数 Sigmoid tanh 绝对值 反比例 平方根 阶跃 ReLU 高斯混合 Beta 泊松 正弦阻尼 二元高斯 相关系数", "excerpt": "调整 23 种常见函数的参数，实时观察曲线。正态分布使用均值 μ 和标准差 σ，并显示方差 σ²。", "series": "game", "seriesLabel": "函数可视化", "year": 2026, "id": "game:function-visualizer"},
    {"url": "game/rl/dqn.html", "title": "DQN：经验回放与目标网络", "cardTitle": "DQN：经验回放与目标网络", "question": "dqn", "excerpt": "真实小型神经网络如何从回放样本学习动作价值。", "series": "game", "seriesLabel": "强化学习演示", "year": 2026, "id": "game:rl-dqn"},
    {"url": "game/rl/ppo.html", "title": "PPO：裁剪代理目标", "cardTitle": "PPO：裁剪代理目标", "question": "ppo", "excerpt": "比较正负优势下的概率比与裁剪目标，理解更新激励。", "series": "game", "seriesLabel": "强化学习演示", "year": 2026, "id": "game:rl-ppo"},
    {"url": "game/llm/rope.html", "title": "RoPE：旋转位置编码", "cardTitle": "RoPE：旋转位置编码", "question": "rope", "excerpt": "旋转查询和键，观察相对位置如何进入点积。", "series": "game", "seriesLabel": "大语言模型演示", "year": 2026, "id": "game:llm-rope"},
    {"url": "game/llm/kv-cache.html", "title": "KV Cache：Prefill 与 Decode", "cardTitle": "KV Cache：Prefill 与 Decode", "question": "kv-cache", "excerpt": "因果注意力如何缓存旧 K/V，只为新 token 计算 Q/K/V。", "series": "game", "seriesLabel": "大语言模型演示", "year": 2026, "id": "game:llm-kv-cache"},
    {"url": "game/robot-classic/rrt-star.html", "title": "RRT*：选择父节点与重连", "cardTitle": "RRT*：选择父节点与重连", "question": "rrt-star", "excerpt": "共享采样下对比 RRT 与 RRT*，观察路径成本传播。", "series": "game", "seriesLabel": "机器人经典演示", "year": 2026, "id": "game:classic-rrt-star"},
    {"url": "game/robot-classic/mpc.html", "title": "MPC：预测、优化、只执行一步", "cardTitle": "MPC：预测、优化、只执行一步", "question": "mpc", "excerpt": "受约束小系统的滚动时域控制，与 PID 并排比较。", "series": "game", "seriesLabel": "机器人经典演示", "year": 2026, "id": "game:classic-mpc"},
    {"url": "game/robot-learn/her.html", "title": "HER：重新标记目标", "cardTitle": "HER：重新标记目标", "question": "her", "excerpt": "把实际到达的状态变成目标，重新计算奖励并回放。", "series": "game", "seriesLabel": "机器人学习演示", "year": 2026, "id": "game:learn-her"},
    {"url": "game/robot-learn/diffusion-policy.html", "title": "Diffusion Policy：条件去噪动作", "cardTitle": "Diffusion Policy：条件去噪动作", "question": "diffusion-policy", "excerpt": "在解析教学分布中逐步去噪动作序列，理解条件生成。", "series": "game", "seriesLabel": "机器人学习演示", "year": 2026, "id": "game:learn-diffusion-policy"},
    {"url": "game/rl/dyna-q.html", "title": "Dyna-Q：真实经验与模型规划", "cardTitle": "Dyna-Q：真实经验与模型规划", "question": "dyna-q", "excerpt": "真实交互更新一次，再用学到的模型重放经验。", "series": "game", "seriesLabel": "强化学习演示", "year": 2026, "id": "game:rl-dyna"},
    {"url": "game/llm/lora.html", "title": "LoRA：低秩更新", "cardTitle": "LoRA：低秩更新", "question": "lora", "excerpt": "把低秩矩阵乘积逐项展开，理解冻结权重和可训练参数。", "series": "game", "seriesLabel": "大语言模型演示", "year": 2026, "id": "game:llm-lora"},
    {"url": "game/robot-classic/prm.html", "title": "PRM 概率路线图", "cardTitle": "PRM 概率路线图", "question": "prm", "excerpt": "先采样和连边，再在同一路线图上查询不同起终点。", "series": "game", "seriesLabel": "机器人经典演示", "year": 2026, "id": "game:classic-prm"},
    {"url": "game/robot-learn/promp.html", "title": "ProMP：轨迹分布与条件化", "cardTitle": "ProMP：轨迹分布与条件化", "question": "promp", "excerpt": "看示范轨迹的均值与不确定性如何在经过点约束后改变。", "series": "game", "seriesLabel": "机器人学习演示", "year": 2026, "id": "game:learn-promp"},
    {
        "url": "index.html",
        "title": "MyLog 首页",
        "cardTitle": "首页",
        "question": "论文精读与英语学习",
        "excerpt": "四个论文精读系列，以及小学至大学的英语分阶段学习资料。",
        "series": "site",
        "seriesLabel": "站点",
        "year": 2026,
    },
    {
        "url": "glossary.html",
        "title": "关键概念名词表",
        "cardTitle": "名词表",
        "question": "术语解释",
        "excerpt": "精读里反复出现的概念：价值、策略、注意力、规划、SLAM、VLA。",
        "series": "site",
        "seriesLabel": "站点",
        "year": 2026,
    },
    {
        "url": "map.html",
        "title": "跨系列概念图",
        "cardTitle": "概念图",
        "question": "相关篇跳转",
        "excerpt": "把四套精读里互相引用的方法放在同一张图上。",
        "series": "site",
        "seriesLabel": "站点",
        "year": 2026,
    },
    {
        "url": "game/index.html",
        "title": "演示与游戏",
        "cardTitle": "演示与游戏",
        "question": "南昌麻将联机或单机 · 跑得快联机 · 好友开房",
        "excerpt": "数独、蜘蛛纸牌、斗地主残局、跑得快、江湖 Slay 与四套算法演示。南昌麻将支持 2–4 人和好友联机。在线跑得快房间可用手机开房间，朋友凭六位房间号加入。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/sudoku.html",
        "title": "Sudoku",
        "cardTitle": "Sudoku",
        "question": "数独",
        "excerpt": "可在线游玩的数独。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/spider.html",
        "title": "蜘蛛纸牌",
        "cardTitle": "蜘蛛纸牌",
        "question": "纸牌",
        "excerpt": "十列蜘蛛纸牌，可选一色、两色、四色。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/doudizhu.html",
        "title": "斗地主残局",
        "cardTitle": "斗地主残局",
        "question": "明牌残局",
        "excerpt": "1v1 明牌残局，先顶出对手的大牌，过关后自动下一关。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/paodekuai.html",
        "title": "跑得快（单机）",
        "cardTitle": "跑得快（单机）",
        "question": "有牌必压",
        "excerpt": "和两位电脑牌友打三人十六张，有牌必压，黑桃 3 先出。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/jianghu-slay/",
        "title": "江湖 Slay",
        "cardTitle": "江湖 Slay",
        "question": "卡牌对战",
        "excerpt": "浏览器单机江湖 Slay，支持 1v1 / 1v2 人机对战与本地续玩。",
        "series": "game",
        "seriesLabel": "演示",
        "year": 2026,
    },
    {
        "url": "game/rl/q-learning.html",
        "title": "Q-learning 迷宫",
        "cardTitle": "Q-learning 迷宫",
        "question": "价值学习",
        "excerpt": "必须绕行的迷宫里，Q-learning 如何更新动作价值。",
        "series": "game",
        "seriesLabel": "强化学习演示",
        "year": 2026,
        "id": "game:rl-q-learning",
    },
    {
        "url": "game/llm/attention.html",
        "title": "注意力可视化",
        "cardTitle": "注意力可视化",
        "question": "注意力",
        "excerpt": "相同词和动宾互相对齐，而不是位置编码的对角线。",
        "series": "game",
        "seriesLabel": "大语言模型演示",
        "year": 2026,
        "id": "game:llm-attention",
    },
    {
        "url": "game/robot-classic/astar.html",
        "title": "A* 与 Dijkstra",
        "cardTitle": "A* 与 Dijkstra",
        "question": "A* 寻路 · 图搜索",
        "excerpt": "在网格上比较两种算法展开的格子和路径长度。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-astar",
    },
    {
        "url": "game/robot-classic/rrt.html",
        "title": "RRT 路径树",
        "cardTitle": "RRT 路径树",
        "question": "采样规划",
        "excerpt": "观察随机树如何在连续空间里生长并连向目标。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-rrt",
    },
    {
        "url": "game/robot-learn/dmp.html",
        "title": "DMP 运动基元",
        "cardTitle": "DMP 运动基元",
        "question": "运动表示",
        "excerpt": "把一条示范轨迹写成可改目标的动力系统。",
        "series": "game",
        "seriesLabel": "机器人学习演示",
        "year": 2026,
        "id": "game:learn-dmp",
    },
    {
        "url": "game/rl/value-iteration.html",
        "title": "价值迭代",
        "cardTitle": "价值迭代",
        "question": "贝尔曼最优",
        "excerpt": "从终点把价值备份扩散到迷宫。",
        "series": "game",
        "seriesLabel": "强化学习演示",
        "year": 2026,
        "id": "game:rl-value",
    },
    {
        "url": "game/rl/policy-gradient.html",
        "title": "REINFORCE 倒立摆",
        "cardTitle": "REINFORCE 倒立摆",
        "question": "策略梯度",
        "excerpt": "用回合回报更新倒立摆左右推力的概率。",
        "series": "game",
        "seriesLabel": "强化学习演示",
        "year": 2026,
        "id": "game:rl-pg",
    },
    {
        "url": "game/llm/positional.html",
        "title": "正弦位置编码",
        "cardTitle": "正弦位置编码",
        "question": "位置编码",
        "excerpt": "不同频率的 sin/cos，邻近位置更相似。",
        "series": "game",
        "seriesLabel": "大语言模型演示",
        "year": 2026,
        "id": "game:llm-pe",
    },
    {
        "url": "game/llm/softmax.html",
        "title": "Softmax 与温度",
        "cardTitle": "Softmax 与温度",
        "question": "采样",
        "excerpt": "温度如何把 logit 变成词表分布。",
        "series": "game",
        "seriesLabel": "大语言模型演示",
        "year": 2026,
        "id": "game:llm-softmax",
    },
    {
        "url": "game/robot-classic/kalman.html",
        "title": "Kalman 跟踪",
        "cardTitle": "Kalman 跟踪",
        "question": "状态估计",
        "excerpt": "噪声观测、滤波估计和协方差椭圆。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-kalman",
    },
    {
        "url": "game/robot-classic/potential.html",
        "title": "人工势场",
        "cardTitle": "人工势场",
        "question": "势场规划",
        "excerpt": "吸引、排斥和局部最小。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-potential",
    },
    {
        "url": "game/robot-learn/dagger.html",
        "title": "行为克隆 vs DAgger",
        "cardTitle": "行为克隆 vs DAgger",
        "question": "模仿学习",
        "excerpt": "只克隆专家会冲出弯道；DAgger 在学习者状态上问专家。",
        "series": "game",
        "seriesLabel": "机器人学习演示",
        "year": 2026,
        "id": "game:learn-dagger",
    },
    {
        "url": "game/rl/cliff.html",
        "title": "悬崖：SARSA vs Q-learning",
        "cardTitle": "悬崖：SARSA vs Q",
        "question": "on-policy",
        "excerpt": "Q-learning 贴着悬崖抄近路；SARSA 把探索掉下去的风险算进价值，选择绕远。",
        "series": "game",
        "seriesLabel": "强化学习演示",
        "year": 2026,
        "id": "game:rl-cliff",
    },
    {
        "url": "game/llm/bpe.html",
        "title": "BPE 分词",
        "cardTitle": "BPE 分词",
        "question": "子词",
        "excerpt": "从字符开始反复合并最高频相邻对。",
        "series": "game",
        "seriesLabel": "大语言模型演示",
        "year": 2026,
        "id": "game:llm-bpe",
    },
    {
        "url": "game/robot-classic/pid.html",
        "title": "PID 跟踪",
        "cardTitle": "PID 跟踪",
        "question": "反馈控制",
        "excerpt": "比例、积分、微分如何把带阻尼的质点拉向目标。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-pid",
    },
    {
        "url": "game/robot-classic/icp.html",
        "title": "ICP 点云配准",
        "cardTitle": "ICP 点云配准",
        "question": "配准",
        "excerpt": "最近邻对应后，用刚体变换把扫描对齐到目标形状。",
        "series": "game",
        "seriesLabel": "机器人经典演示",
        "year": 2026,
        "id": "game:classic-icp",
    },
    {
        "url": "game/robot-learn/domain-rand.html",
        "title": "域随机化",
        "cardTitle": "域随机化",
        "question": "sim-to-real",
        "excerpt": "只在单一质量和风力下克隆会失败；训练时随机动力学更稳。",
        "series": "game",
        "seriesLabel": "机器人学习演示",
        "year": 2026,
        "id": "game:learn-dr",
    },
]

# Public lobby destinations that are not already registered above. Keep this list
# explicit so fixtures and unlisted game files never enter search or the sitemap.
LOBBY_PAGES = [
    ("pelvic-rhythm", "pelvic-rhythm.html", "提肛节拍 · 音乐试听", "游戏小筑",
     "音乐 节拍 流行 古典 本地导入 提肛 谱面 年度热歌 抖音 许嵩 周杰伦 孙燕姿", "159 首授权音乐直接点播（59 首有原文歌词，部分自动同步），连续谱面及音乐拍点试听；300 首年度热歌清单仅歌曲信息，支持随机与本地分析，不上传。"),
    ("snake-arena", "snake-arena.html", "蛇蛇糖果场 · 竞技贪吃蛇", "游戏小筑",
     "贪吃蛇 蛇蛇 糖果场 无尽 限时 团战 摇杆", "吃糖变长，冲刺截住对手。手机摇杆操作，三种单机 AI 模式。"),
    ("sheep-triple", "sheep-triple.html", "牧场叠叠消", "游戏小筑",
     "三消 层叠卡牌", "在七格卡槽中凑齐三张同类卡牌，挑战五关随机牌局。"),
    ("water-sort", "water-sort.html", "倒水分色", "游戏小筑",
     "颜色分类 玻璃瓶", "在玻璃瓶之间倒水，让每种颜色各归其位。"),
    ("sum-ten", "sum-ten.html", "框选凑十", "游戏小筑",
     "数字消除 加法", "滑动框选合计为十的数字，九十秒内尽可能多地消除。"),
    ("tile-frontier", "tile-frontier.html", "翻格筑城", "游戏小筑",
     "策略 迷雾 岛屿", "翻开迷雾、采木建营，规划行动并夺下六座岛屿的据点。"),
    ("hanzi-battle", "hanzi-battle.html", "字阵出征", "游戏小筑",
     "汉字 合字 布阵", "组合汉字并布阵，让纸上小兵守住城门。"),
    ("screws", "screws.html", "拧螺丝", "游戏小筑",
     "颜色分类 木板", "收集同色螺丝，腾出五格托盘，拆开层叠的木板机关。"),
    ("parking", "parking.html", "挪车出库", "游戏小筑",
     "停车场 益智", "看清车头朝向，按顺序给堵在一起的小车让路。"),
    ("yarn", "yarn.html", "拆毛线", "游戏小筑",
     "织物 颜色分类", "找出露在外面的线头，收齐同色线团，拆开彩色织物。"),
    ("snow-camp", "snow-camp.html", "雪境营地", "游戏小筑",
     "生存 资源管理", "分配居民、采集燃料、维持暖炉，带领营地挺过五日寒潮。"),
    ("tower-defense", "tower-defense.html", "迷你塔防", "游戏小筑",
     "箭塔 魔法塔 炮塔", "建造和升级防御塔，挑战二十个战术关卡。"),
    ("net", "net.html", "接线谜题", "游戏小筑",
     "旋转 电路 益智", "旋转线路点亮每个终点，挑战逐步扩大的二十关棋盘。"),
    ("life-dream", "life/dream.html", "解梦", "生活趣玩",
     "梦境 自我反思 本地 AI", "写下梦境，在支持 WebGPU 的设备上获取本地 AI 生成的反思灵感。"),
    ("life-fortune", "life/fortune.html", "今日运势", "生活趣玩",
     "每日运势 幸运元素 本地 AI", "用本地 AI 探索每日运势和幸运元素，纯属娱乐。"),
    ("life-food", "life/food.html", "今天吃什么", "生活趣玩",
     "菜单 食材 外卖", "随机选外卖，或用现有食材搭配今日菜单。"),
    ("rl-index", "rl/index.html", "强化学习演示", "精读演示",
     "迷宫 价值迭代 倒立摆 悬崖 Dyna-Q DQN PPO", "用七个交互演示观察价值传播、策略更新与探索。"),
    ("llm-index", "llm/index.html", "大语言模型演示", "精读演示",
     "注意力 位置编码 Softmax BPE LoRA RoPE KV Cache", "动手探索分词、注意力、位置编码、采样和参数更新。"),
    ("classic-index", "robot-classic/index.html", "机器人经典演示", "精读演示",
     "A* RRT Kalman 势场 PID ICP PRM RRT* MPC", "动手探索路径规划、状态估计、反馈控制和点云配准。"),
    ("learn-index", "robot-learn/index.html", "机器人学习演示", "精读演示",
     "DMP DAgger 域随机化 ProMP HER Diffusion Policy", "动手探索轨迹表示、模仿学习、重标记目标和扩散策略。"),
]


TOKEN_RE = re.compile(r"^\d+-")


def extract_json_array(text: str, marker: str):
    idx = text.find(marker)
    if idx < 0:
        raise ValueError(f"marker not found: {marker}")
    start = text.find("[", idx)
    depth = 0
    for i, ch in enumerate(text[start:], start):
        if ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                return json.loads(text[start : i + 1])
    raise ValueError("unbalanced array")


def token_of(slug: str) -> str:
    return TOKEN_RE.sub("", str(slug or "")).lower()


def alias_group(token: str) -> str:
    for group, members in ALIASES.items():
        if token in members or group == token:
            return group
    return token


def normalize_kind(post: dict) -> str:
    if post.get("kind"):
        return post["kind"]
    slug = str(post.get("slug") or "")
    if "timeline" in slug:
        return "overview"
    if "epilogue" in slug:
        return "epilogue"
    return "paper"


def collect_items():
    items = []
    for series in SERIES:
        posts = extract_json_array((ROOT / series["catalog"]).read_text(), series["marker"])
        # Series landing pages are navigation destinations, not paper/RSS nodes.
        paper_count = sum(normalize_kind(post) == "paper" for post in posts)
        items.append({
            "id": f"{series['id']}:index", "series": series["id"],
            "seriesLabel": series["label"], "slug": "index",
            "url": f"{series['dir']}/index.html",
            "title": f"{series['label']} 系列目录",
            "cardTitle": f"{series['label']} 系列目录",
            "question": f"浏览全部 {paper_count} 篇论文，选择阅读起点。",
            "excerpt": f"{series['label']}论文精读总目录，包含入门导读、发展时间线和系列收尾。",
            "year": None, "era": "系列目录", "kind": "page", "token": "",
        })
        for post in posts:
            slug = post["slug"]
            items.append(
                {
                    "id": f"{series['id']}:{slug}",
                    "series": series["id"],
                    "seriesLabel": series["label"],
                    "slug": slug,
                    "url": f"{series['dir']}/{slug}.html",
                    "title": post.get("title") or post.get("cardTitle") or slug,
                    "cardTitle": post.get("cardTitle") or post.get("shortTitle") or post.get("title") or slug,
                    "question": post.get("question") or "",
                    "excerpt": re.sub(r"\*\*", "", str(post.get("excerpt") or ""))[:280],
                    "year": post.get("year"),
                    "era": post.get("eraLabel") or "",
                    "kind": normalize_kind(post),
                    "token": token_of(slug),
                }
            )
    lobby_pages = [
        {
            "id": f"game:{slug}", "url": f"game/{path}", "series": "game",
            "seriesLabel": label, "title": title, "cardTitle": title,
            "question": keywords, "excerpt": summary,
        }
        for slug, path, title, label, keywords, summary in LOBBY_PAGES
    ]
    for page in STATIC_PAGES + lobby_pages:
        items.append(
            {
                "id": page.get("id") or f"site:{page['url']}",
                "series": page["series"],
                "seriesLabel": page["seriesLabel"],
                "slug": page["url"],
                "url": page["url"],
                "title": page["title"],
                "cardTitle": page["cardTitle"],
                "question": page["question"],
                "excerpt": page["excerpt"],
                "year": page.get("year"),
                "era": "",
                "kind": "page",
                "token": "",
            }
        )
    for slug, title, question, excerpt in [
        ("index", "三维世界", "3D 三维数字沙盘 虚拟街区", "独立栏目：公开地图街区漫游与虚构原型，以同一米制比例扩展街区。"),
        ("neighborhood", "街区漫游 · 三维原型", "3D 小区漫游 建筑物 鸟瞰 步行 城市扩展", "虚构小区及扩展街道，可浏览建筑外立面、切换视角、步行和选择建筑。"),
        ("linchuan", "临川府 · 三维街区漫游 V5", "抚州 临川 碧桂园 玺园 锦园 3D 小区 三维世界 步行 行人 音乐", "开放地图建筑底面，固定米制比例；775 个建筑轮廓、天气、模拟车辆和行人及原创背景音乐。 碧桂园临川府 抚州临川府 玺园锦园 小区三维漫游"),
    ]:
        items.append({"id": f"world:{slug}", "series": "world", "seriesLabel": "三维世界",
                      "slug": slug, "url": f"world/{slug}.html", "title": title, "cardTitle": title,
                      "question": question, "excerpt": excerpt, "year": None, "era": "", "kind": "page", "token": ""})
    # The five Dahua tutorials preserve their own source and are not paper-audit nodes.
    dahua_catalog = ROOT / "dahua-rl/catalog.json"
    if dahua_catalog.exists():
        for post in json.loads(dahua_catalog.read_text()):
            items.append({
                "id": f"dahua-rl:{post['slug']}", "series": "dahua-rl", "seriesLabel": "大话强化学习算法",
                "slug": post["slug"], "url": f"dahua-rl/{post['slug']}.html",
                "title": post["title"], "cardTitle": post["title"],
                "question": post["question"], "excerpt": post["excerpt"],
                "year": None, "era": "算法详解", "kind": "tutorial", "token": "",
            })
        items.append({"id": "dahua-rl:index", "series": "dahua-rl", "seriesLabel": "大话强化学习算法",
                      "slug": "index", "url": "dahua-rl/index.html", "title": "大话强化学习算法 系列导读",
                      "cardTitle": "大话强化学习算法 系列导读", "question": "DDPG PPO TD3 SAC TQC 阅读路线",
                      "excerpt": "从赛车例子出发，对照五种算法的直觉、网络分工、公式与数字推演。",
                      "year": None, "era": "系列导读", "kind": "tutorial", "token": ""})
    # English is an authored course, never a scholarly paper or a paper-alias node.
    english_catalog = ROOT / "english/catalog.json"
    if english_catalog.exists():
        for lesson in json.loads(english_catalog.read_text()):
            items.append({
                "id": lesson["id"], "series": "english", "seriesLabel": "英语学习",
                "slug": lesson["slug"], "url": lesson["url"],
                "title": lesson["title"], "cardTitle": lesson["title"],
                "question": " · ".join([lesson["gradeLabel"], lesson["semester"]] + lesson.get("tags", [])),
                "excerpt": "；".join(objective["text"] for objective in lesson["objectives"])[:280],
                "year": None, "era": lesson["gradeLabel"], "kind": "lesson", "token": "",
            })
        for slug, title in [("index", "英语学习：小学到大学"), ("coverage", "英语课程目标与练习覆盖"), ("sources", "英语课程来源与范围"), ("vocabulary", "本站已讲英语词汇索引")]:
            items.append({"id": f"english:{slug}", "series": "english", "seriesLabel": "英语学习",
                          "slug": slug, "url": f"english/{slug}.html", "title": title, "cardTitle": title,
                          "question": "英语课程 词汇 语法 阅读 写作 翻译", "excerpt": title,
                          "year": None, "era": "", "kind": "course", "token": ""})
    guide_catalog = ROOT / "english/guide-catalog.json"
    if guide_catalog.exists():
        for guide in json.loads(guide_catalog.read_text()):
            items.append({"id": f"english:guide:{guide['slug']}", "series": "english", "seriesLabel": "英语学习指南",
                          "slug": guide["slug"], "url": guide["url"], "title": guide["title"], "cardTitle": guide["title"],
                          "question": "教材主题路线 进度 学习指南 目标覆盖", "excerpt": guide["title"],
                          "year": None, "era": "", "kind": "course", "token": ""})
    language_pages = [
        ("index", "语言学习：英语、日语、德语、俄语", "外语课程 学外语", "英语及日语、德语、俄语的分阶段学习入口。"),
        ("ja", "日语入门", "日语学习 学日语 日本语 Japanese 平假名 片假名 五十音", "从假名、寒暄和数字学到点单与问路。"),
        ("de", "德语入门", "德语学习 学德语 Deutsch German 冠词 发音", "从拼读、自我介绍和冠词学到点单与问路。"),
        ("ru", "俄语入门", "俄语学习 学俄语 Русский Russian 西里尔字母 重音", "从西里尔字母、问候和身份表达学到点单与问路。"),
    ]
    for lang_id, lang_label in [("ja", "日语"), ("de", "德语"), ("ru", "俄语")]:
        for stage_id, stage_label, grade_keywords in [
            ("primary", "小学", ""),
            ("junior", "初中", ""),
            ("senior", "高中", ""),
            ("college", "大学", "读写衔接 学术阅读 实用写作 综合应用"),
        ]:
            language_pages.append((f"{lang_id}-{stage_id}", f"{lang_label}学习 · {stage_label}",
                                   f"{stage_label}{lang_label} {grade_keywords}".strip(), f"{lang_label}{stage_label}阶段的分组讲解、例句、练习与解析。"))
    for slug, title, keywords, summary in language_pages:
        items.append({"id": f"languages:{slug}", "series": "languages", "seriesLabel": "语言学习",
                      "slug": slug, "url": f"languages/{slug}.html", "title": title, "cardTitle": title,
                      "question": keywords, "excerpt": summary, "year": None, "era": "", "kind": "course", "token": ""})
    courses = json.loads((ROOT / "languages/lessons.json").read_text(encoding="utf-8"))
    for code, course in courses.items():
        groups = json.loads((ROOT / f"languages/content/{code}.json").read_text(encoding="utf-8"))
        for group, lessons in groups.items():
            match = re.fullmatch(r"g([3-9]|1[012])([ab])", group)
            if not match:
                continue
            grade, term = int(match[1]), match[2]
            stage = "primary" if grade <= 6 else "junior" if grade <= 9 else "senior"
            label = ("三四五六七八九"[grade-3] + "年级") if grade <= 9 else "高" + "一二三"[grade-10]
            title = f"{course['name']}{label}{'上' if term == 'a' else '下'}册"
            items.append({"id": f"languages:{code}:{group}", "series": "languages",
                          "seriesLabel": "语言学习", "slug": f"{code}:{group}",
                          "url": f"languages/{code}-{stage}.html#{group}", "title": title,
                          "cardTitle": title, "question": " · ".join(lesson[1] for lesson in lessons),
                          "excerpt": "", "year": None, "era": label, "kind": "course-term",
                          "termKey": f"{course['name']}{group}", "token": ""})
    return items


def build_related(items):
    by_id = {item["id"]: item for item in items}
    groups = {}
    for item in items:
        if item["kind"] in {"page", "lesson", "course", "tutorial", "course-term"}:
            continue
        group = alias_group(item["token"])
        if not group:
            continue
        groups.setdefault(group, []).append(item["id"])

    related = {}

    def add(src, dst, reason):
        if not src or not dst or src == dst or dst not in by_id:
            return
        related.setdefault(src, [])
        if any(entry["id"] == dst for entry in related[src]):
            return
        related[src].append({"id": dst, "reason": reason})

    # Alias groups are topical, not a claim of algorithmic equivalence.
    companion_labels = {"guide": "导读", "overview": "总览", "epilogue": "结语"}
    for ids in groups.values():
        for src in ids:
            for dst in ids:
                source, target = by_id[src], by_id[dst]
                scope = "同系列" if source["series"] == target["series"] else "跨系列"
                add(src, dst, scope + companion_labels.get(target["kind"], "相关方法"))

    for src, dst in EXTRA_EDGES:
        add(src, dst, "对照阅读")
        add(dst, src, "对照阅读")

    packed = {}
    for item in items:
        if item["kind"] in {"page", "lesson", "course", "tutorial", "course-term"}:
            continue
        entries = related.get(item["id"], [])
        entries.sort(key=lambda entry: 0 if entry["id"].split(":")[0] != item["series"] else 1)
        packed[item["id"]] = []
        for entry in entries[:8]:
            target = by_id[entry["id"]]
            packed[item["id"]].append(
                {
                    "id": target["id"],
                    "url": target["url"],
                    "title": target["cardTitle"],
                    "seriesLabel": target["seriesLabel"],
                    "reason": entry["reason"],
                    "kind": target["kind"],
                }
            )
    return packed


def xml_escape(text: str) -> str:
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def write_sitemap(items):
    urls = "\n".join(f"  <url><loc>{ORIGIN}/{item['url']}</loc></url>" for item in items if item["kind"] != "course-term")
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n</urlset>\n"
    )


def write_rss(items):
    # Keep the complete catalog: a fixed prefix silently excludes later series.
    # Catalog order is stable; paper years are not site-publication dates.
    papers = [item for item in items if item["kind"] == "paper"]
    entries = []
    for item in papers:
        entries.append(
            f"""
    <item>
      <title>{xml_escape(item['seriesLabel'] + '｜' + item['cardTitle'])}</title>
      <link>{ORIGIN}/{item['url']}</link>
      <guid>{ORIGIN}/{item['url']}</guid>
      <description>{xml_escape(item['excerpt'] or item['question'])}</description>
    </item>"""
        )
    (ROOT / "rss.xml").write_text(
        f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>MyLog 论文精读</title>
    <link>{ORIGIN}/</link>
    <description>强化学习、大语言模型、机器人学习与机器人经典基础论文精读。</description>
    <language>zh-CN</language>
    {''.join(entries)}
  </channel>
</rss>
"""
    )


def main():
    items = collect_items()
    related = build_related(items)
    search = [
        {
            "id": item["id"],
            "url": item["url"],
            "title": item["title"],
            "cardTitle": item["cardTitle"],
            "question": item["question"],
            "excerpt": item["excerpt"],
            "series": item["series"],
            "seriesLabel": item["seriesLabel"],
            "year": item["year"],
            "era": item["era"],
            "kind": item["kind"],
            **({"termKey": item["termKey"]} if "termKey" in item else {}),
        }
        for item in items
    ]
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data/search-index.json").write_text(json.dumps(search, ensure_ascii=False, indent=2))
    (ROOT / "js/related-data.js").write_text(
        "window.RELATED_PAPERS = " + json.dumps(related, ensure_ascii=False) + ";\n"
    )
    write_sitemap(items)
    write_rss(items)
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n")
    print(f"Indexed {len(search)} entries; {len(related)} related maps")


if __name__ == "__main__":
    main()
