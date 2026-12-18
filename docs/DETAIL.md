# 插件备注（dsh-plugin-notes）

在「插件管理器」页面的「备注」标签页里，为每个已安装的插件维护一条**仅本地可见**的私人备注。

## 功能

- 自动列出当前安装的所有插件（标题 / 模块名）。
- 为任意插件填写、修改、清除备注。
- 支持按标题或模块名实时搜索过滤。
- 备注持久化到该插件自身的 `config.notes` 配置字段（扁平对象 `{ [moduleName]: text }`），随配置热重载保存，重启后仍在。

## 架构

| 半边 | 文件 | 职责 |
| --- | --- | --- |
| Host | `index.js` | 暴露 Typert Remote 服务 `pluginNotes`：`getState()` 与 `setNote(moduleName, text)`；`@Remote` 契约以源码模式（source-mode）手写声明，无需代码生成。 |
| Client | `client.js` | 手写 Typert 贡献，`ctx.remote.$mount()` 挂载命名空间；向 `plugins.tab` 插槽注册「备注」标签页。 |

## 备注数据流

1. 客户端 `ctx.remote.pluginNotes.getState()` → 宿主 `pluginManager.listPlugins()` + 读取 `config.notes`。
2. 客户端 `ctx.remote.pluginNotes.setNote(moduleName, text)` → 宿主 `configEditor.edit(entry, prev => ({ ...prev, notes }))` 持久化。
3. 每次 `setNote` 触发该插件的配置热重载，`notes` 字段随之重建，内存占用恒定（单层扁平对象）。

## 技术要点

- 零依赖、零构建、纯 ESM；不依赖 `@deepseek-ai/dsh-client-ui-primitives`。
- 客户端 UI 全部自写控件 + `--dsw-alias-*` 主题令牌。
- 惰性挂载：`apply` 阶段仅 `$mount` + 注册插槽，标签页首次打开才渲染列表。
- 无轮询、无订阅、无定时器。
