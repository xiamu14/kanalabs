# desktop-tauri

桌面端 shell。

职责：

- 承载 `packages/ui`
- 提供 Tauri bridge
- 管理本地 agent 进程
- 访问本地文件、系统通知、窗口能力

非职责：

- 不实现产品业务编排
- 不定义共享协议
- 不承载长期线上 server 逻辑
