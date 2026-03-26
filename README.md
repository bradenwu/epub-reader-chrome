# TL EPUB Reader - Chrome Extension

📚 轻量级 EPUB 阅读器 Chrome 扩展

## 功能特性

- ✅ 本地 EPUB 文件读取
- ✅ 章节导航（上一章/下一章）
- ✅ 目录跳转
- ✅ 文本复制（纯文本/HTML）
- ✅ 阅读进度保存
- ✅ 书库管理

## 安装方法

1. 下载本项目或克隆：
   ```bash
   git clone https://github.com/bradenwu/epub-reader-chrome.git
   ```

2. 打开 Chrome，访问 `chrome://extensions/`

3. 开启右上角「开发者模式」

4. 点击「加载已解压的扩展程序」，选择项目文件夹

5. 点击扩展图标即可使用

## 使用说明

1. **添加书籍**：点击「+ 添加书籍」按钮，选择本地 EPUB 文件
2. **阅读**：点击书库中的书籍开始阅读
3. **导航**：使用底部按钮切换章节，或点击目录按钮跳转
4. **复制**：点击「复制文本」或「复制HTML」提取章节内容

## 技术栈

- Vanilla JavaScript（无框架依赖）
- JSZip（EPUB 解压）
- Chrome Storage API（数据持久化）

## 项目结构

```
epub-reader-chrome/
├── manifest.json      # 扩展配置
├── popup.html         # 主页面
├── popup.css          # 样式
├── popup.js           # 主逻辑
├── libs/
│   ├── jszip.min.js   # ZIP 解析库
│   └── epub.js        # EPUB 解析器
├── icons/             # 图标资源
└── README.md          # 说明文档
```

## License

MIT
