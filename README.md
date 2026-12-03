# 时间刻度

中文倒计时网页。默认 5 分钟，可选 5、10、15、25 分钟预设，也可自定义 1 秒至 99 小时 59 分 59 秒。计时中可以暂停、继续或重置，到点会显示「时间到」，并在提示音开启时播放声音。

## 本地预览

用 Python 3.12 或更新版本在项目根目录运行：

```sh
python3 -B server.py
```

用浏览器打开 [http://localhost:8080](http://localhost:8080)。服务默认绑定 `0.0.0.0:8080`，可用 `PORT` 修改端口，健康检查路径为 `/healthz`。计时在当前网页中执行，刷新后回到默认时长。

## Awesome Deploy 一键部署

1. 将解压后的全部文件放在一个平台可读取的 GitHub 或 GitLab 仓库根目录，提交并推送到 `main`。
2. 在 OWS Community 的一键部署入口连接该仓库，项目名称填写 `test123`，与 `awesome.yaml` 中的 `app.subdomain` 一致。
3. 提交部署，由目标平台检查名称与资源可用性并构建服务。

清单遵循 Awesome Deploy 2026-11-17-r4 协议和 v2 Schema，声明单个 Web 服务，资源为 0.1 CPU、64 MiB。Dockerfile 从 Python 3.12 基础镜像复制源码，使用非 root 用户运行。项目只依赖 Python 标准库和浏览器内置功能，构建无需安装依赖，运行无需密钥、数据库或持久卷。

## 文件

- `web/` 存放 HTML、CSS、JavaScript 和站点图标。
- `server.py` 提供静态资源和健康检查。
- `awesome.yaml` 与 `Dockerfile` 是一键部署入口。
