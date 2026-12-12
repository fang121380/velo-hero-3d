# 疾风骑行 · 海岸冲刺

[骑行挑战](https://velo-hero-3d.pages.dev/game) · [自由骑行](https://velo-hero-3d.pages.dev/)

直接打开 releases/game.html 即可离线运行。浏览器需支持 WebGL 2。第一次点击后开启音频。releases/index.html 是自由骑行版。

左右滑换道，路口按箭头滑动。上滑起跳，下滑俯身或快速落地。空中型可在空中再次上滑。下方中央释放技能，右下可变身，冷却 5 秒。五枚闪电生成可抵挡一次碰撞的前盾，最多持续 5 秒。

## 构建与验证

在仓库根目录运行 `node build4.cjs`。构建脚本读取 v3.html 的渲染和页面基础、zones.js、road.js、powers.js、race4.js、sounds.js、music.js、mobile.css 以及 audio 中的四个 MP3，生成 releases/game.html。根目录 game.html 和 v3.html 是早期版本，线上文件以 releases 目录为准。

有本地 Chrome 时，运行 `npm ci` 后执行 `node check4.cjs` 验证触控、音频、形态技能和路线。执行 `node views4.cjs` 导出手机和平板预览到 /tmp。

音频 13274676 用于菜单和骑行，13274584 用于受伤和失败，13274661 拆为动作短声，13274746 用于变身、技能和通关。四段音频均已剪掉片尾后嵌入单文件。音效和语音的压缩器只处理音效通道，骑行音乐保持独立音量和原速。

变身可以点开菜单选择，也可以从右下角按住滑到目标形态松手。技能在按下时生效，另一根手指可以继续滑动避障。执行 `node multi-touch.cjs` 测试多指并行操作、路口提示和触控取消。

