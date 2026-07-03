import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 4173);
const ROOT = resolve(process.cwd());
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const reportSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    archetype: { type: "string" },
    secondaryArchetype: { type: "string" },
    fileNumber: { type: "string" },
    verdict: { type: "string" },
    domainName: { type: "string" },
    domainAppearance: { type: "string" },
    domainRule: { type: "string" },
    domainAnomaly: { type: "string" },
    coreBeliefs: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
    spiritPowerSource: { type: "string" },
    abilityName: { type: "string" },
    abilityDescription: { type: "string" },
    accessKeys: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 2 },
    blindSpot: { type: "string" },
    sacrificeRiskLevel: { type: "string", enum: ["低", "中", "高"] },
    sacrificeRisk: { type: "string" },
    dangerousWhisper: { type: "string" },
    growthPath: { type: "string" },
    narrativeReport: { type: "string" }
  },
  required: [
    "archetype", "secondaryArchetype", "fileNumber", "verdict", "domainName",
    "domainAppearance", "domainRule", "domainAnomaly", "coreBeliefs",
    "spiritPowerSource", "abilityName", "abilityDescription", "accessKeys",
    "blindSpot", "sacrificeRiskLevel", "sacrificeRisk", "dangerousWhisper",
    "growthPath", "narrativeReport"
  ]
};

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 256_000) throw new Error("请求内容过大");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function buildPrompt(data) {
  return `你是虚构世界“里世界”的个人区域档案记录员。根据确定性评分与关键选择，写一份具体、克制、有小说设定集质感的专属档案。

世界规则：表世界由公共信念维持；里世界由记忆、情绪、欲望和信仰构成。个人区域越自洽，产生的精神力量越稳定。梦门连接私人梦境与公共区域。鬼是残留情绪与公共信念融合的意识体。献祭是交出自我与区域权限。真正的强大，是在一切都可能被伪造时仍知道自己为何选择。

硬性要求：
- 主原型必须保持为“${data.primaryArchetype}”，副原型必须保持为“${data.secondaryArchetype}”。
- 最高维度体现在力量与能力；最低维度转化为具体盲区，不写成能力低下。
- 明显转化至少两条关键选择，但不要提题号或测试过程。
- 个人区域包含至少三个视觉元素、一条局部规则，以及动摇时出现的异常。
- 危险低语要简短、诱人、贴合盲区。
- 这是虚构身份档案，不是心理或医学诊断；不得映射现实疾病、自伤或危险倾向。
- 使用中文。不要星座话术、空泛赞美或绝对判断。

确定性结果：${JSON.stringify(data)}`;
}

async function generateWithOpenAI(payload) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      reasoning: { effort: "low" },
      input: [
        { role: "system", content: "输出必须严格遵守 JSON Schema。" },
        { role: "user", content: buildPrompt(payload) }
      ],
      text: {
        verbosity: "medium",
        format: {
          type: "json_schema",
          name: "inner_world_archive",
          strict: true,
          schema: reportSchema
        }
      }
    })
  });

  const result = await response.json();
  if (!response.ok) {
    const message = result?.error?.message || `OpenAI API 请求失败（${response.status}）`;
    throw new Error(message);
  }
  const text = result.output
    ?.flatMap((item) => item.content || [])
    .find((item) => item.type === "output_text")?.text;
  if (!text) throw new Error("模型没有返回可读取的档案");
  return JSON.parse(text);
}

async function serveFile(req, res) {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const requested = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const file = resolve(ROOT, `.${requested}`);
  if (file !== ROOT && !file.startsWith(`${ROOT}${sep}`)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("没有找到这个入口。");
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      return json(res, 200, { ok: true });
    }
    if (req.method === "GET" && req.url === "/api/status") {
      return json(res, 200, { aiEnabled: Boolean(process.env.OPENAI_API_KEY), model: MODEL });
    }
    if (req.method === "POST" && req.url === "/api/generate-report") {
      if (!process.env.OPENAI_API_KEY) {
        return json(res, 503, { error: "尚未配置 OPENAI_API_KEY", fallback: true });
      }
      const payload = await readBody(req);
      const report = await generateWithOpenAI(payload);
      return json(res, 200, { report, mode: "ai" });
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      return json(res, 405, { error: "Method not allowed" });
    }
    await serveFile(req, res);
  } catch (error) {
    json(res, 500, { error: error.message || "生成失败" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n里世界档案已开启：http://127.0.0.1:${PORT}`);
  console.log(process.env.OPENAI_API_KEY
    ? `AI 档案生成：已启用（${MODEL}）\n`
    : "AI 档案生成：未配置 Key，将使用完整的本地生成模式。\n");
});
