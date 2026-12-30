# 拾光学堂 · 教室排期与学员日历

[工程验收与复核](ACCEPTANCE_REVIEW.md) · [来源和客户使用许可](RIGHTS.md) · [材料清单](SOURCES.csv)

**微信开发者工具实测入口**　先读 [模拟器运行记录](native/NATIVE.md)。复制 solution 和 fixtures 至测试目录，在副本中用 [实测配置](native/tested/project.config.json) 替换 solution/project.config.json，使用基础库 2.25.3 和 es6=false。项目根目录保留原始编译配置供对照，业务代码相同。该次测试与下方 Node 自动化分开记录，未在真机运行。native/ 内原始记录所列 ZIP 摘要仅标识补测时的输入，仓库根目录 SHA256SUMS.txt 覆盖本版全套文件。

先看 [任务](TASK.md) 和 [用户轨迹](TRAJECTORY.md)。发题时仅提供这两份文档、workspace 和 fixtures，保持两目录同级。独立保留验收、报告与两份解答。workspace 是能运行的迁移前工程，solution 是参考解，alternate 是采用不同分页和冲突算法的等价工程。完整验收请用原始 verifier 与 fixtures，不从被测提交拷贝这两个目录。

## 空目录启动

解压后进入含本 README 的目录。使用 Node.js 22+，已测 24.18.0。无第三方 npm 包，三个工程均含版本锁，不需要下载。以下命令以旧版为例。执行 reset.js 会将该工程的 local.json 恢复为 10 节合成课程，请先停掉本次启动的服务并另存需要保留的实验数据。

```sh
cd workspace
npm ci --offline --ignore-scripts --no-audit --no-fund
node reset.js
node server.js
```

看到 41808 后保持进程运行。另一个终端执行下面的命令，预期为 K00、K11、K12、K13。服务只在本机回环接口提供数据。

```sh
node -e "fetch('http://127.0.0.1:41808/v1/lessons').then(r=>r.json()).then(x=>console.log(x.items.map(y=>y.id)))"
```

在微信开发者工具中将该工程目录作为小程序导入，使用本地测试或游客模式。配置为 touristappid，本地调试不校验请求域名。仅用于开发环境，不能部署。清除该项目模拟器缓存后编译，按 TRAJECTORY.md 操作。退出时只在自己启动的服务终端按 Ctrl+C。换到 solution 或 alternate 重复以上步骤，不同时占用同一端口。手动更换端口时同步改 miniprogram/app.js 的 origin 和 server.js 的启动参数，如 `node server.js local.json 41809`。自动验收使用初始 origin，替身将请求转发到每次分配的动态端口。

## 回放验收

返回本 README 所在目录，以下每条均独立运行。没有常驻服务要求。前两条为旧版可用性，第 3 条预期退出 1，后续各条预期退出 0。

```sh
node verifier/baseline.js workspace
node verifier/journey.js workspace
node verifier/run.js workspace
node verifier/run.js solution
node verifier/run.js alternate
node reports/compare.js
node reports/challenge.js
```

- verifier/run.js 接收待测目录路径，每个契约单独复制夹具到临时目录，独立启动真实 HTTP 服务并在结束后清理。失败返回非零。动态变体默认打印五位种子。复现已记录结果时在 PowerShell 先运行 `$env:CASE_SEED='18908'` 或 `$env:CASE_SEED='78105'`。
- 默认通过模拟 wx 调用项目 App、Page 和 WXML 上声明的事件，观察页面状态、网络响应及重启读回。Windows 可将 WX_COMPILERS 设为本机可信微信开发者工具安装目录下的 code/package.nw/node_modules/wcc-exec 绝对路径，其中应有 wcc.exe 与 wcsc.exe。重新执行上面命令会编译样式和模板，通过编译结果的节点触发事件。需自行安装对应工具，工具未随包分发。
- 两种模式都没有运行微信 IDE 模拟器或真机。渲染布局、手势、微信基础库及设备网络行为须另验。验收器会执行被测工程的 Node 和页面代码，不是安全沙箱。对外部代码请在断网、无凭据、限时的隔离环境中运行，并从外层检查退出码和完整契约日志。
- reports/compare.js 对照迁移前后与回退；reports/challenge.js 仅用于对随包案例制造反例，不能作为评分入口。详见 [结果](reports/RESULTS.md)、[迁移](MIGRATION.md) 和 [权利说明](RIGHTS.md)。

## 材料状态

本题使用合成数据。原版、参考解与等价实现仅用于本地开发和评测。
