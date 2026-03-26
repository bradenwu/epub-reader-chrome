/**
 * TL EPUB Reader - 主逻辑
 */

class EPUBReader {
  constructor() {
    this.parser = null;
    this.currentBook = null;
    this.currentChapterIndex = 0;
    this.books = [];
    
    this.init();
  }

  async init() {
    await this.loadBooks();
    this.bindEvents();
    this.renderLibrary();
  }

  async loadBooks() {
    const result = await chrome.storage.local.get('epub_books');
    this.books = result.epub_books || [];
  }

  async saveBooks() {
    await chrome.storage.local.set({ epub_books: this.books });
  }

  bindEvents() {
    // 添加书籍
    document.getElementById('add-book-btn').addEventListener('click', () => {
      document.getElementById('file-input').click();
    });

    document.getElementById('file-input').addEventListener('change', (e) => {
      this.handleFileSelect(e.target.files[0]);
    });

    // 返回按钮
    document.getElementById('back-btn').addEventListener('click', () => {
      this.showView('library');
    });

    // 目录按钮
    document.getElementById('toc-btn').addEventListener('click', () => {
      this.showView('toc');
    });

    document.getElementById('toc-back-btn').addEventListener('click', () => {
      this.showView('reader');
    });

    // 章节导航
    document.getElementById('prev-chapter').addEventListener('click', () => {
      this.navigateChapter(-1);
    });

    document.getElementById('next-chapter').addEventListener('click', () => {
      this.navigateChapter(1);
    });

    // 复制按钮
    document.getElementById('copy-btn').addEventListener('click', () => {
      this.copyText();
    });

    document.getElementById('copy-html-btn').addEventListener('click', () => {
      this.copyHtml();
    });
  }

  async handleFileSelect(file) {
    if (!file || !file.name.endsWith('.epub')) {
      this.showToast('请选择有效的EPUB文件');
      return;
    }

    try {
      this.showToast('正在解析...');
      
      const arrayBuffer = await file.arrayBuffer();
      const parser = new EPUBParser();
      const bookData = await parser.parse(arrayBuffer);
      
      // 保存书籍（不包含内容，只保存元数据）
      const book = {
        id: Date.now().toString(),
        title: bookData.metadata.title,
        authors: bookData.metadata.authors,
        chapterCount: bookData.spine.length,
        addedAt: new Date().toISOString(),
        lastReadChapter: 0,
        data: Array.from(new Uint8Array(arrayBuffer)) // 存储二进制数据
      };

      this.books.push(book);
      await this.saveBooks();
      
      this.renderLibrary();
      this.showToast('添加成功！');
    } catch (error) {
      console.error('解析失败:', error);
      this.showToast('解析失败：' + error.message);
    }
  }

  renderLibrary() {
    const bookList = document.getElementById('book-list');
    
    if (this.books.length === 0) {
      bookList.innerHTML = `
        <div class="empty-state">
          <span>📖</span>
          <p>还没有书籍，点击上方添加</p>
        </div>
      `;
      return;
    }

    bookList.innerHTML = this.books.map(book => `
      <div class="book-item" data-id="${book.id}">
        <div class="book-cover">📚</div>
        <div class="book-info">
          <h3>${this.escapeHtml(book.title)}</h3>
          <p>${book.authors.join(', ') || '未知作者'} · ${book.chapterCount}章</p>
        </div>
        <button class="book-delete" data-id="${book.id}">🗑️</button>
      </div>
    `).join('');

    // 绑定点击事件
    bookList.querySelectorAll('.book-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (!e.target.classList.contains('book-delete')) {
          this.openBook(item.dataset.id);
        }
      });
    });

    // 删除按钮
    bookList.querySelectorAll('.book-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await this.deleteBook(btn.dataset.id);
      });
    });
  }

  async openBook(bookId) {
    const book = this.books.find(b => b.id === bookId);
    if (!book) return;

    try {
      // 从存储的数据恢复 ArrayBuffer
      const arrayBuffer = new Uint8Array(book.data).buffer;
      
      this.parser = new EPUBParser();
      this.currentBook = await this.parser.parse(arrayBuffer);
      this.currentBook.id = bookId;
      this.currentChapterIndex = book.lastReadChapter || 0;

      document.getElementById('book-title').textContent = book.title;
      
      this.renderTOC();
      await this.showChapter(this.currentChapterIndex);
      this.showView('reader');
    } catch (error) {
      console.error('打开书籍失败:', error);
      this.showToast('打开失败：' + error.message);
    }
  }

  async deleteBook(bookId) {
    this.books = this.books.filter(b => b.id !== bookId);
    await this.saveBooks();
    this.renderLibrary();
    this.showToast('已删除');
  }

  renderTOC() {
    const tocList = document.getElementById('toc-list');
    
    tocList.innerHTML = this.currentBook.toc.map((item, index) => `
      <div class="toc-item ${index === this.currentChapterIndex ? 'active' : ''}" data-index="${index}">
        ${this.escapeHtml(item.title)}
      </div>
    `).join('');

    tocList.querySelectorAll('.toc-item').forEach(item => {
      item.addEventListener('click', () => {
        this.showChapter(parseInt(item.dataset.index));
        this.showView('reader');
      });
    });
  }

  async showChapter(index) {
    if (!this.parser || index < 0 || index >= this.currentBook.spine.length) return;

    this.currentChapterIndex = index;
    const chapter = await this.parser.getChapterContent(index);
    
    if (chapter) {
      document.getElementById('chapter-title').textContent = chapter.title;
      document.getElementById('chapter-content').innerHTML = chapter.content;
      
      // 更新目录高亮
      document.querySelectorAll('.toc-item').forEach((item, i) => {
        item.classList.toggle('active', i === index);
      });
      
      // 保存阅读进度
      const book = this.books.find(b => b.id === this.currentBook.id);
      if (book) {
        book.lastReadChapter = index;
        await this.saveBooks();
      }
    }

    // 更新导航按钮状态
    document.getElementById('prev-chapter').disabled = index === 0;
    document.getElementById('next-chapter').disabled = index === this.currentBook.spine.length - 1;
  }

  navigateChapter(delta) {
    this.showChapter(this.currentChapterIndex + delta);
  }

  showView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.getElementById(`${viewName}-view`).classList.remove('hidden');
  }

  async copyText() {
    const content = document.getElementById('chapter-content').textContent;
    try {
      await navigator.clipboard.writeText(content);
      this.showToast('已复制纯文本');
    } catch (e) {
      this.showToast('复制失败');
    }
  }

  async copyHtml() {
    const content = document.getElementById('chapter-content').innerHTML;
    try {
      await navigator.clipboard.writeText(content);
      this.showToast('已复制HTML');
    } catch (e) {
      this.showToast('复制失败');
    }
  }

  showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2000);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// 启动
new EPUBReader();
