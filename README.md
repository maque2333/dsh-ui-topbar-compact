# dsh-ui-topbar-compact

给 DeepSeek Harness（DSH）Web UI 的紧凑顶栏插件：会话顶栏压成一行，「对话 / 轨迹」两个药丸在宽栏并排，标题真的放不下时才收成单按钮互切；标题行可拖动，macOS 红绿灯留白与官方一致。

## 在 DSH 中安装

1. 打开 **插件 → 添加插件**。
2. 粘贴本仓库地址：

   ```text
   https://github.com/maque2333/dsh-ui-topbar-compact
   ```

3. 安装后按提示启用；如提示需要重启 DSH，重启即可。
4. 插件页应出现一个独立的「紧凑顶栏」bundle。

也可以在 CLI 中安装：

```bash
dsh plugin --profile desktop add \
  https://github.com/maque2333/dsh-ui-topbar-compact
```

本插件**不依赖** `dsh-superagent`，可以单独安装。

## 兼容性

- DSH `>=0.2.1 <0.3.0`（在 DSH 0.2.2-rc.5、macOS 实测）。
- 无构建步骤，`lib/*.js` 直接加载。

## 许可

MIT。详见 [LICENSE](LICENSE)。
