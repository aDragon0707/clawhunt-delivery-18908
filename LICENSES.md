# 环境依赖

三个 package-lock.json 均只声明本地根包，无 npm 第三方依赖。项目使用 Node.js 内置模块、系统字体及微信小程序标准组件。运行时、编译结果、安装程序均未打包。

- Node.js 24.18.0 运行环境。Node 主体 MIT，随附组件按其各自许可，见 [对应版本许可](https://github.com/nodejs/node/blob/v24.18.0/LICENSE)。
- npm 仅用于检查锁并离线初始化，运行可直接使用 node。许可证见本地 npm 安装中的 LICENSE 文件及 [npm CLI](https://github.com/npm/cli/blob/latest/LICENSE)。
- 微信开发者工具 Stable 1.06.2504010 的本机编译器用于可选检查。专有工具，按使用者自身安装协议使用，获取入口见 [官方工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。本包不分发该软件或为其授予许可。
