# 微信开发者工具模拟器补测

**结论**　本次在 Windows 的微信开发者工具 Stable 1.06.2504010、游客项目、基础库 2.25.3 下执行。2026-12-30 北京时间 18:17:19 至 18:18:32 四组通过，退出码 0。run6.log 使用 UTC，末尾 Z 对应北京时间加 8 小时。Node.js 24.18.0 运行测试客户端和真实 HTTP 服务。此为 IDE 模拟器记录，未使用真机。

## 测试对象

关联原包 SHA-256 为 24af883fc89adab3752009037a5ee4cd16c842229d76566913d379e32eedc021。原包未改。逐文件比对 solution 与 fixtures 后，只有 solution/project.config.json 不同。测试副本设置 libVersion 为 2.25.3、setting.es6 为 false，业务 JS、WXML、WXSS、服务端和种子文件均相同。使用包内 tested/project.config.json 可复现配置。原包默认编译设置未在本次模拟器上验证通过。该记录补充原报告中 IDE 尚未执行的部分。

## 复现

1. 将原包中 solution、fixtures 复制到空的本地测试目录。仅在此副本使用 tested/project.config.json 替换项目配置。将本补充包的 runner 下三个文件复制到该目录，与 solution 同级。不要在生产工程上运行，脚本将重置副本 local.json 及本次测试小程序的四个 courses:v2 缓存项。
2. 确保测试环境可用基础库 2.25.3。此次默认库下载不完整，在本单独立配置的 WeappVendor 中使用同一安装包 js/vendor 自带的 2.25.3.wxvpkg。本包未附带该文件、微信 SDK、IDE 或登录资料。IDE 的自动化能力与端口须经本机操作者允许。
3. 以微信开发者工具安装目录中的 cli.bat 执行 `cli.bat auto --project <测试副本目录> --auto-port 41809 --port 41810 --trust-project`，仅信任核对过的测试副本。本次在启动 CLI 的子进程中单独设 NW_PRE_ARGS 为 `--disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling`，并将用户数据路径隔离到本单目录。保持模拟器窗口正常大小，等首页初始化。不要同时启动第二个排课服务。
4. 在测试目录执行 `node check.mjs`。未设置 IDE_HANDLE 时仅记录交互和断言。需要截图时，在本机确认唯一的 shiguang-course 微信工程窗口句柄后，将其十进制值设为 IDE_HANDLE 再执行。本次截图用 Python 3.12 和 Pillow 12.3 读取该窗口渲染结果，仅支持此次客户区 1878×1500 和对应布局。其他缩放需先调整 capture.py 采集边界并排除非项目内容。按钮通过 Element.tap 触发，选择器通过 Element.triggerEvent 发送 change，未操作真实鼠标或手势滚轮。页面读取用 App.getCurrentPage、Page.getData 和 Page.getElements。脚本对照接口与页面数据，校验渲染卡片数量。通过断言时打印 PASS run all。测试结束关闭自己启动的 IDE 和服务。
5. 原生调用使用本地 WebSocket 客户端。接口名称参考安装目录的 automator 类型声明及 miniprogram-automator 0.13.0 发布包，未把该依赖、其源码或微信基础库打入补充包。Python 和 Pillow 只在可选的本机截图步骤使用。

## 观察与断言

|截图|场景|本轮结果|
|---|---|---|
|01–05|加载第二页，编辑光影实验，改至 11 月 4 日 10:00 A，返回并查看 S1|先回到 8 条，加载到 10 条后 K22 在末尾。重启后 S1 为 K00、K11、K31、K22，时间和教室保持|
|06–07|另一客户端把 K33 移到 11 月 2 日 08:00 C|已打开快照仍为原 10 条且无重漏，刷新后 K33 在第二条|
|08|limit=5 时在 K21 同一开始时间插入 K20|接口续页仍读到原 10 条。重读首屏最后一项 K20，下一页从 K21 开始。模拟器以每页 4 条读取，刷新后 11 项顺序与预期相符|
|09|K22 改为 09:30 A|显示教室冲突并留页，S1 全部字段与操作前一致|
|10–11|改为 13:15 A，停掉测试服务后保存，重开再保存|失败保留 13:15，重启读回无误写，重试成功后 S1 显示 13:15 A|
|12–14|断开服务刷新 S1，再切到 S2|S1 与已缓存列表一致，未缓存 S2 为空。恢复后 S2 为 K12、K21、K32|
|15–17|他人抢先写入，再次提交旧版本，返回重选并保存|留页提示已变更。成功后立即断开服务打开 S1，不再展示旧缓存。恢复后显示 11 月 5 日 14:30 B|

## 证据边界

- 截图来自实际 IDE 窗口。App.captureScreenshot 在该环境返回 fail to capture screenshot，改用 Windows PrintWindow 只读取目标窗口。因游客浮层遮挡，run6 的 17 张均仅保留下方 563×771 的无遮挡区域。13 和 16 在该区域均为空列表，图像字节相同。切换学员、日期和空态请结合 run6.log 对应 VIEW 记录核验。另附 earlier 下两张早期排期全屏图，仅供版面参考，与本轮分开留存。
- 断网由停止本脚本启动的本地 HTTP 服务实现，未断开整机网络。该试验覆盖连接失败及恢复，不覆盖弱网、蜂窝网络或服务器提交成功但响应丢失。
- 首次启动缺隔离配置目录，默认基础库未完整下载。若干早期运行遇到 appLaunch、reLaunch、页面返回超时或窗口最小化。单独禁用 GPU 未解决。最终按上述隔离启动条件重跑全部断言，不把早期失败算作通过。未单独确定唯一根因。
- 代码与自动化补测由同一 AI 会话协助。此材料不替代独立人员设计复核、权利人授权或平台验收。
