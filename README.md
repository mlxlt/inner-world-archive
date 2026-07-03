# 里世界档案

一个可以直接游玩的 18 题世界观互动测试。固定算法负责七维评分和八种原型判定；结果页优先使用 OpenAI 生成专属档案，未配置 API Key 时自动使用完整的本地生成模式。

## 在线试玩

GitHub Pages：<https://mlxlt.github.io/inner-world-archive/>

公开版本是零服务器的静态模式：题目、评分和档案生成全部在浏览器本地完成，不上传用户答案，电脑关机后也能正常访问。

## 最简单的打开方式

双击 `启动里世界档案.bat`，浏览器会自动打开：

```text
http://127.0.0.1:4173
```

关闭标题为“里世界档案服务器”的命令窗口即可停止。

## 启用真正的 AI 档案

在 PowerShell 中进入此目录，临时设置环境变量后启动：

```powershell
$env:OPENAI_API_KEY="你的 API Key"
node server.mjs
```

然后访问 `http://127.0.0.1:4173`。API Key 只保留在服务端环境变量中，不会发送给浏览器。默认模型为 `gpt-5.4-mini`，可通过 `OPENAI_MODEL` 修改。

## 开发

项目没有第三方依赖，不需要安装 npm 包：

```powershell
npm start
```

主要文件：

- `index.html`：页面结构
- `styles.css`：视觉系统与移动端适配
- `app.js`：答题、评分、原型和本地结果生成
- `server.mjs`：静态服务与 OpenAI Responses API
- `question-bank.json`：18 题题库

## 发布到公网（推荐 Render）

项目根目录已经提供 `render.yaml`，可以直接作为 Render Blueprint 部署：

1. 把整个项目上传到一个 GitHub 仓库；
2. 登录 Render，选择 **New → Blueprint**；
3. 连接该 GitHub 仓库；
4. Render 识别 `render.yaml` 后会要求填写 `OPENAI_API_KEY`；
5. 部署完成后会得到一个公开的 `https://….onrender.com` 地址。

API Key 必须填写在 Render 的环境变量界面，不要写进代码或提交到 GitHub。若暂时不填，网站仍可使用本地档案生成模式。

`server.mjs` 已支持托管平台要求的 `0.0.0.0` 主机绑定和动态 `PORT`，并提供 `/health` 健康检查。
