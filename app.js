const DIMENSIONS = [
  "personal_domain_stability", "public_belief_sensitivity", "dream_gate_affinity",
  "rule_naming", "self_verification", "observer_director_tendency", "sacrifice_risk"
];
const LABELS = {
  personal_domain_stability: "区域稳定", public_belief_sensitivity: "公共感知",
  dream_gate_affinity: "梦门亲和", rule_naming: "规则命名",
  self_verification: "自我校验", observer_director_tendency: "叙事干预",
  sacrifice_risk: "边界开放"
};
const CHAPTERS = ["个人区域", "公共区域", "梦门", "他人区域", "替身与献祭", "终局抉择"];
const CHAPTER_NUMBERS = ["第一章", "第二章", "第三章", "第四章", "第五章", "第六章"];

const ARCHETYPES = {
  "梦门见证者": { char: "梦", domain: "雾潮尽头的圆顶车站", ability: "入口回声", source: "你对梦境路径与公共残响的同时感知", beliefs: ["预兆", "通行", "回返"], access: ["重复出现的梦", "未说完的告别"], verdict: "你总能比别人更早听见门轴转动，但每一道门都在问你是否还记得归途。" },
  "规则命名者": { char: "名", domain: "无昼分类馆", ability: "真名削弱", source: "你为异常建立名称、边界与触发条件的能力", beliefs: ["秩序", "证据", "可解释"], access: ["被准确描述的恐惧", "不成立的规则"], verdict: "你不以无畏对抗未知；你让未知先拥有一个可以被质疑的名字。" },
  "现实锚点": { char: "锚", domain: "雨夜中的记忆档案室", ability: "选择复位", source: "你持续确认哪些记忆与选择真正属于自己", beliefs: ["真实", "边界", "承担"], access: ["亲手做出的选择", "被保留的旧物"], verdict: "当所有人都能讲述你的过去，你仍靠此刻愿意承担的选择辨认自己。" },
  "观众导演": { char: "幕", domain: "永不谢幕的侧台剧院", ability: "场景重排", source: "你识别叙事结构并移动关键细节的视角", beliefs: ["视角", "因果", "转场"], access: ["重复发生的一天", "无人落座的观众席"], verdict: "你看见事件如何被讲述，也知道只移动一盏灯，就能让结局暴露破绽。" },
  "残响收集者": { char: "响", domain: "潮声下的失物博物馆", ability: "残响分流", source: "你允许无主情绪靠近，却仍能辨认它们的来处", beliefs: ["倾听", "见证", "归还"], access: ["无人认领的情绪", "共同沉默的地点"], verdict: "别人避开的回声会在你身边停下；你的责任不是占有，而是替它找到归处。" },
  "边界守卫者": { char: "界", domain: "北风尽头的白色堡垒", ability: "静默封锁", source: "你对退出权、自我完整与区域边界的坚持", beliefs: ["完整", "守望", "撤回"], access: ["被允许的来访", "清楚说出的拒绝"], verdict: "你的门从不自行开启。你守护的不只是自己，也是每个人说“不”的权利。" },
  "伪面行者": { char: "面", domain: "千镜之间的换装走廊", ability: "叙事借形", source: "你理解身份如何被观看、承认并暂时借用", beliefs: ["流动", "伪装", "破绽"], access: ["被他人承认的名字", "无人记得的角色"], verdict: "你能穿过别人的故事而不惊动布景；真正的考验，是离场时还认得自己的脚步。" },
  "反抗火种": { char: "火", domain: "黎明前的地下广播站", ability: "共识逆燃", source: "你察觉压迫性共识并夺回解释权的冲动", beliefs: ["拒绝", "唤醒", "重写"], access: ["被压低的声音", "尚未熄灭的愤怒"], verdict: "你能让沉默者重新发声；但火焰必须照见道路，而不是只寻找可以吞没的东西。" }
};

let questions = [];
let current = 0;
let answers = {};
let aiEnabled = false;
let lastResult = null;

const $ = (id) => document.getElementById(id);
const screens = ["landing", "quiz", "generating", "result"];
function show(name) {
  screens.forEach((screen) => $(`${screen}-screen`).classList.toggle("active", screen === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function boot() {
  try {
    const questionResponse = await fetch("./question-bank.json");
    if (!questionResponse.ok) throw new Error("题库加载失败");
    questions = await questionResponse.json();
    try {
      const statusResponse = await fetch("./api/status");
      if (!statusResponse.ok) throw new Error("静态模式");
      const status = await statusResponse.json();
      aiEnabled = status.aiEnabled;
    } catch {
      aiEnabled = false;
    }
    $("mode-pill").classList.toggle("ai", aiEnabled);
    $("mode-pill").querySelector("span").textContent = aiEnabled ? "AI 档案生成已连接" : "本地档案模式可用";
  } catch (error) {
    $("mode-pill").querySelector("span").textContent = "入口连接失败";
    $("start-button").disabled = true;
    $("start-button").querySelector("span").textContent = "请通过启动文件进入";
  }
}

function startQuiz() {
  current = 0;
  answers = {};
  show("quiz");
  renderQuestion();
}

function renderQuestion() {
  const question = questions[current];
  const chapterIndex = CHAPTERS.indexOf(question.chapter);
  $("chapter-label").textContent = CHAPTER_NUMBERS[chapterIndex];
  $("chapter-name").textContent = question.chapter;
  $("question-number").textContent = String(current + 1).padStart(2, "0");
  $("progress-bar").style.width = `${((current + 1) / questions.length) * 100}%`;
  $("question-text").textContent = question.text;
  $("back-button").disabled = current === 0;
  $("options").innerHTML = "";
  question.options.forEach((option) => {
    const button = document.createElement("button");
    button.className = `option${answers[question.id] === option.id ? " selected" : ""}`;
    button.innerHTML = `<b>${option.id}</b><span>${option.text}</span>`;
    button.addEventListener("click", () => choose(question, option, button));
    $("options").append(button);
  });
  $("question-card").classList.remove("changing");
}

function choose(question, option, button) {
  answers[question.id] = option.id;
  document.querySelectorAll(".option").forEach((item) => item.classList.remove("selected"));
  button.classList.add("selected");
  setTimeout(() => {
    if (current < questions.length - 1) {
      $("question-card").classList.add("changing");
      current += 1;
      setTimeout(renderQuestion, 170);
    } else {
      finishQuiz();
    }
  }, 260);
}

function selectedOption(question) {
  return question.options.find((option) => option.id === answers[question.id]);
}

function calculateScores() {
  const raw = Object.fromEntries(DIMENSIONS.map((d) => [d, 0]));
  const min = Object.fromEntries(DIMENSIONS.map((d) => [d, 0]));
  const max = Object.fromEntries(DIMENSIONS.map((d) => [d, 0]));
  questions.forEach((question) => {
    DIMENSIONS.forEach((dimension) => {
      const values = question.options.map((option) => option.scores[dimension] ?? 0);
      min[dimension] += Math.min(...values);
      max[dimension] += Math.max(...values);
      raw[dimension] += selectedOption(question)?.scores[dimension] ?? 0;
    });
  });
  return Object.fromEntries(DIMENSIONS.map((dimension) => [
    dimension,
    Math.round(((raw[dimension] - min[dimension]) / (max[dimension] - min[dimension])) * 100)
  ]));
}

function determineArchetypes(s) {
  const inv = (n) => 100 - n;
  const c = {
    "梦门见证者": .55*s.dream_gate_affinity+.30*s.public_belief_sensitivity+.15*s.self_verification,
    "规则命名者": .55*s.rule_naming+.30*s.personal_domain_stability+.15*s.self_verification,
    "现实锚点": .50*s.self_verification+.35*s.personal_domain_stability+.15*inv(s.sacrifice_risk),
    "观众导演": .55*s.observer_director_tendency+.25*s.self_verification+.20*s.rule_naming,
    "残响收集者": .50*s.public_belief_sensitivity+.30*s.dream_gate_affinity+.20*s.sacrifice_risk,
    "边界守卫者": .55*s.personal_domain_stability+.30*inv(s.sacrifice_risk)+.15*s.self_verification,
    "伪面行者": .50*s.observer_director_tendency+.35*s.sacrifice_risk+.15*s.public_belief_sensitivity,
    "反抗火种": .40*s.public_belief_sensitivity+.35*s.self_verification+.25*s.sacrifice_risk
  };
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name);
}

function riskLevel(score) { return score <= 34 ? "低" : score <= 66 ? "中" : "高"; }

function keyChoices() {
  return questions.map((question) => {
    const option = selectedOption(question);
    const salience = Object.values(option.scores).reduce((sum, n) => sum + Math.abs(n), 0);
    return { chapter: question.chapter, salience, text: `面对“${question.text}”，你选择：${option.text}` };
  }).sort((a, b) => b.salience - a.salience)
    .filter((item, index, all) => all.findIndex((other) => other.chapter === item.chapter) === index)
    .slice(0, 6).map((item) => item.text);
}

function buildLocalReport(payload) {
  const a = ARCHETYPES[payload.primaryArchetype];
  const top = payload.topDimensions.map((d) => LABELS[d]);
  const low = LABELS[payload.lowestDimension];
  const open = payload.scoreProfile.sacrifice_risk;
  const risk = riskLevel(open);
  const boundary = risk === "高"
    ? "你的边界更像可渗透的薄膜。它让你能交换视角、借用身份，也要求你反复确认哪些声音该被归还。"
    : risk === "中"
      ? "你会在需要时开放区域，但倾向先协商权限。真正的风险来自那些没有被明确说出口的默认同意。"
      : "你的边界坚固，退出权几乎不可让渡。这能隔绝污染，也可能让援助与新的可能一并停在门外。";
  const visual = {
    "梦门见证者": "雾在废弃站台间缓慢涨落，圆顶玻璃映出不属于同一夜晚的星空，铜制时刻表只显示尚未发生的抵达。",
    "规则命名者": "成排抽屉沿黑色回廊延伸，纸签会在异常出现时自行书写，中央长桌上放着一把没有刀刃的裁纸刀。",
    "现实锚点": "窗外永远落着细雨，贴有日期的木抽屉围成环形，桌灯下保存着几件只有你知道来历的旧物。",
    "观众导演": "红色幕布后藏着无数侧台，空座椅坐满不同年龄的你，追光灯会自动停在被叙事忽略的人身上。",
    "残响收集者": "潮水淹到展柜底部，失物标签写着情绪而非姓名，远处的留声机循环播放无人承认说过的话。",
    "边界守卫者": "白墙、风塔与冻结的护城河组成层层边界，每一扇门内侧都有可从本人手中撤回的钥匙。",
    "伪面行者": "镜面走廊没有尽头，衣架挂着被公共区域承认过的身份，地板却只记录你真正的脚步。",
    "反抗火种": "地下广播站亮着琥珀色信号灯，墙上贴满被删去的句子，旧发射塔正把沉默重新送回城市。"
  }[payload.primaryArchetype];
  return {
    archetype: payload.primaryArchetype,
    secondaryArchetype: payload.secondaryArchetype,
    fileNumber: `IW-${new Date().getFullYear()}-${String(Math.abs(hash(JSON.stringify(answers))) % 99999).padStart(5, "0")}`,
    verdict: a.verdict,
    domainName: a.domain,
    domainAppearance: `${visual} 这里同时带有“${top[0]}”与“${top[1]}”留下的结构痕迹：它不是你的装饰，而是你维持自我的方式。`,
    domainRule: `任何进入者都必须先留下一个可被本人撤回的称呼；未经确认的记忆只能停留到下一次钟响。`,
    domainAnomaly: `当你开始怀疑自己的选择，区域里所有文字会短暂变成旁人的笔迹，最远处的门则向公共区域自行偏转。`,
    coreBeliefs: a.beliefs,
    spiritPowerSource: a.source,
    abilityName: a.ability,
    abilityDescription: `你能借助${top.join("与")}，在异常结构中建立一处短暂而可靠的立足点。它无法替你消灭恐惧，却能让恐惧不再冒充事实。`,
    accessKeys: a.access,
    blindSpot: `你最少依赖的是“${low}”。这不意味着缺失，而意味着在压力下，你更可能用熟悉的强项绕过它；久而久之，绕路本身会成为新的盲区。`,
    sacrificeRiskLevel: risk,
    sacrificeRisk: boundary,
    dangerousWhisper: risk === "高" ? "把名字交给我，你就能成为任何人。" : risk === "低" ? "只要永远不开门，就不会再失去什么。" : "不必确认，他们替你决定也是一样的。",
    growthPath: `试着在保留${top[0]}的同时，主动练习“${low}”：不是背叛自己的结构，而是为个人区域增加一扇能由你亲手开关的新门。`,
    narrativeReport: `档案显示，你不会轻易把“我是谁”交给单一证据。你更相信持续发生的选择：面对陌生记忆，你会建立处理方式；面对公共意识，你会寻找它如何获得力量；面对替身，你最终仍要决定哪些东西值得由此刻的自己承担。\n\n你的主结构接近${payload.primaryArchetype}，但${payload.secondaryArchetype}的影子让它不至于单一。前者决定你如何行动，后者决定你如何留下退路。你的力量并非来自毫无裂缝，而是来自知道裂缝出现时应先守住哪一块地面。` 
  };
}

function hash(text) {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) value = ((value << 5) - value + text.charCodeAt(i)) | 0;
  return value;
}

async function finishQuiz() {
  show("generating");
  const copies = ["校验记忆锚点与公共残响……", "测量个人区域边界……", "比对梦门路径与身份回声……", "档案正在装订，请勿离开入口……"];
  let copyIndex = 0;
  const timer = setInterval(() => { copyIndex = (copyIndex + 1) % copies.length; $("generating-copy").textContent = copies[copyIndex]; }, 650);
  const scoreProfile = calculateScores();
  const ranked = Object.entries(scoreProfile).sort((a, b) => b[1] - a[1]);
  const [primaryArchetype, secondaryArchetype] = determineArchetypes(scoreProfile);
  const payload = {
    scoreProfile, primaryArchetype, secondaryArchetype,
    topDimensions: ranked.slice(0, 2).map(([key]) => key),
    lowestDimension: ranked.at(-1)[0],
    selectedOptionsSummary: keyChoices(),
    sacrificeRiskLevel: riskLevel(scoreProfile.sacrifice_risk)
  };
  let report;
  try {
    if (!aiEnabled) throw new Error("local");
    const response = await fetch("./api/generate-report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error("fallback");
    report = (await response.json()).report;
  } catch {
    report = buildLocalReport(payload);
  }
  await new Promise((resolve) => setTimeout(resolve, 1500));
  clearInterval(timer);
  lastResult = { report, scores: scoreProfile };
  renderResult(report, scoreProfile);
  show("result");
}

function renderResult(report, scores) {
  const fields = {
    "file-number": report.fileNumber, "archetype-name": report.archetype,
    "secondary-name": `副原型 · ${report.secondaryArchetype}`, verdict: `“${report.verdict}”`,
    "domain-name": report.domainName, "domain-appearance": report.domainAppearance,
    "domain-rule": report.domainRule, "domain-anomaly": report.domainAnomaly,
    "power-source": report.spiritPowerSource, "ability-name": report.abilityName,
    "ability-description": report.abilityDescription, "risk-level": report.sacrificeRiskLevel,
    "risk-text": report.sacrificeRisk, "blind-spot": report.blindSpot,
    "dangerous-whisper": `“${report.dangerousWhisper}”`, "narrative-report": report.narrativeReport,
    "growth-path": report.growthPath
  };
  Object.entries(fields).forEach(([id, value]) => { $(id).textContent = value; });
  $("seal-char").textContent = ARCHETYPES[report.archetype]?.char || "档";
  $("beliefs").innerHTML = report.coreBeliefs.map((item) => `<span>${item}</span>`).join("");
  $("access-keys").innerHTML = report.accessKeys.map((item) => `<span>${item}</span>`).join("");
  renderRadar(scores);
}

function renderRadar(scores) {
  const size = 240, center = 120, radius = 88, count = DIMENSIONS.length;
  const point = (index, value) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / count);
    const r = radius * value;
    return `${center + Math.cos(angle) * r},${center + Math.sin(angle) * r}`;
  };
  const grids = [.25, .5, .75, 1].map((level) => `<polygon class="radar-grid" points="${DIMENSIONS.map((_, i) => point(i, level)).join(" ")}"/>`).join("");
  const axes = DIMENSIONS.map((_, i) => `<line class="radar-axis" x1="${center}" y1="${center}" x2="${point(i, 1).split(",")[0]}" y2="${point(i, 1).split(",")[1]}"/>`).join("");
  const shape = DIMENSIONS.map((d, i) => point(i, scores[d] / 100)).join(" ");
  const dots = DIMENSIONS.map((d, i) => { const [x, y] = point(i, scores[d] / 100).split(","); return `<circle class="radar-dot" cx="${x}" cy="${y}" r="2.5"/>`; }).join("");
  $("radar-chart").innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="七维区域结构图">${grids}${axes}<polygon class="radar-shape" points="${shape}"/>${dots}</svg>`;
  $("score-legend").innerHTML = DIMENSIONS.map((d) => `<span><i>${LABELS[d]}</i><b>${scores[d]}</b></span>`).join("");
}

async function copyArchive() {
  if (!lastResult) return;
  const r = lastResult.report;
  const text = `【里世界档案 · ${r.fileNumber}】\n主原型：${r.archetype}\n个人区域：${r.domainName}\n${r.verdict}\n\n特殊能力：${r.abilityName}\n危险低语：${r.dangerousWhisper}\n成长路线：${r.growthPath}`;
  try { await navigator.clipboard.writeText(text); $("copy-button").textContent = "档案已复制"; }
  catch { $("copy-button").textContent = "复制失败，请手动保存"; }
  setTimeout(() => { $("copy-button").textContent = "复制我的档案"; }, 1800);
}

$("start-button").addEventListener("click", startQuiz);
$("back-button").addEventListener("click", () => { if (current > 0) { current -= 1; renderQuestion(); } });
$("restart-button").addEventListener("click", startQuiz);
$("home-button").addEventListener("click", () => show("landing"));
$("copy-button").addEventListener("click", copyArchive);
boot();
