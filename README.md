# 插件备注管理器 · dsh-plugin-notes

为 DeepSeek Harness 已安装的插件添加、修改、删除备注（注释）。备注随 DSH 配置持久化，重启不丢失；插件本身零依赖、零构建、懒加载，运行时内存占用极低。

> 最低要求：DeepSeek Harness `0.3.0-rc.4`（`engines.dsh: ^0.3.0-rc.4`）。
>
> GitHub 仓库：<https://github.com/lyihan666-ctrl/dsh-plugin-notes> · 反馈与问题：[Issues](https://github.com/lyihan666-ctrl/dsh-plugin-notes/issues)

## 功能

- 在「设置 → 插件」页提供「备注」入口，列出所有已安装插件。
- 为每个插件添加 / 编辑 / 删除一段备注。
- 备注持久化：存入插件自身配置（用户 patch 层），DSH 重启后仍保留。
- 极低内存：零 npm 依赖、无构建工具、UI 懒挂载、按需读写、不轮询。

## 安装

### 方式一：本地目录

1. 克隆或解压本仓库到本地，例如 `D:\dsh-plugin-notes`。
2. 打开「设置 → 插件 → 添加插件」，选择该目录；或通过 `plugin_manager` 安装：`install_bundle`，`target` 传目录绝对路径。
3. 确认安装结果为 `application: applied`。

### 方式二：Git 仓库

```powershell
git clone https://github.com/lyihan666-ctrl/dsh-plugin-notes.git
```

克隆后按方式一安装该目录；或直接让插件管理器从 Git 安装（`plugin_manager` 的 `install_bundle`，`spec` 传）：

```
git+https://github.com/lyihan666-ctrl/dsh-plugin-notes.git#<commit>
```

### 方式三：通过 DSH 自定义插件索引「发现」

在「设置 → 插件 → 实验性插件 → 自定义插件索引」打开后，切到「发现」标签页并**添加索引源**：

```
https://lyihan666-ctrl.github.io/dsh-plugin-notes/index.json
```

（索引托管在仓库的 `docs/` 目录，经 GitHub Pages 发布。若 Pages 暂不可用，可用原始文件地址：`https://raw.githubusercontent.com/lyihan666-ctrl/dsh-plugin-notes/main/docs/index.json`。）

## 使用

1. 打开「设置 → 插件」。
2. 点击「备注」标签页。
3. 在对应插件旁输入备注并保存；清空内容即可删除该插件的备注。

## 数据存储

备注保存在本插件自身的 Config 字段 `notes` 中，形如：

```json
{ "notes": { "@local/some-plugin": "这是给某个插件的备注" } }
```

- 通过 `configEditor.edit` 写入用户配置层，不会改写其他插件的配置。
- **禁用**本插件不会删除备注；**卸载**本插件会连同其配置一并移除（备注也会随之删除）。
- 备注键使用插件的 `moduleName`（跨启用/禁用稳定）。

## 架构（bundle 模型）

- `index.js`：Host 半部。注入 `pluginManager`，通过 `ctx.reflect.provide` 暴露 Typert Remote 服务 `pluginNotes`，方法 `getState()` / `setNote(moduleName, text)`（`text` 为空即删除备注），用 `configEditor.edit` 持久化备注。
- `client.js`：Client 半部。注册 `plugins.tab` 槽，经 `ctx.remote` 读写。
- 纯 ESM JS，无构建步骤。

## 低内存设计

- 零依赖、零构建。
- 备注为单个扁平对象，激活时只读一次。
- UI 懒挂载：仅在打开「备注」标签页时渲染。
- 按需读写：不轮询、不订阅全局事件、不设定时器。

## 开发与验证

- 修改 `client.js` 后经 Client HMR 生效；修改 `index.js` 需重载插件（对插件行 `set_plugin` 设 `enabled: true`）或重启。
- 参考 `dsh-doc` 技能的 `references/`（`host-plugin.md`、`ui-plugin.md`、`configuration.md`、`practices.md`、`plugin-development.md`）。

## 许可

[MIT](./LICENSE)
