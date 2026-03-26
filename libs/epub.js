/**
 * TL EPUB Reader - Chrome Extension
 * 核心功能：EPUB解析、阅读、文本复制
 */

class EPUBParser {
  constructor() {
    this.zip = null;
    this.opfPath = '';
    this.opfDir = '';
    this.manifest = {};
    this.spine = [];
    this.metadata = {};
    this.toc = [];
  }

  async parse(arrayBuffer) {
    this.zip = await JSZip.loadAsync(arrayBuffer);
    
    // 1. 解析 container.xml 获取 OPF 路径
    const containerXml = await this.zip.file('META-INF/container.xml')?.async('text');
    if (!containerXml) throw new Error('无效的EPUB文件：找不到container.xml');
    
    const containerDoc = new DOMParser().parseFromString(containerXml, 'text/xml');
    const rootfile = containerDoc.querySelector('rootfile');
    if (!rootfile) throw new Error('无效的EPUB文件：找不到rootfile');
    
    this.opfPath = rootfile.getAttribute('full-path');
    this.opfDir = this.opfPath.substring(0, this.opfPath.lastIndexOf('/')) || '';
    
    // 2. 解析 OPF 文件
    const opfXml = await this.zip.file(this.opfPath)?.async('text');
    if (!opfXml) throw new Error('无效的EPUB文件：找不到OPF文件');
    
    const opfDoc = new DOMParser().parseFromString(opfXml, 'text/xml');
    this.parseOPF(opfDoc);
    
    // 3. 解析 TOC (NCX或Nav)
    await this.parseTOC();
    
    return {
      metadata: this.metadata,
      spine: this.spine,
      toc: this.toc,
      manifest: this.manifest
    };
  }

  parseOPF(doc) {
    // 解析 metadata
    const metadataEl = doc.querySelector('metadata');
    if (metadataEl) {
      this.metadata = {
        title: this.getDC(metadataEl, 'title') || '未命名',
        language: this.getDC(metadataEl, 'language') || 'zh',
        authors: this.getDCAll(metadataEl, 'creator'),
        description: this.getDC(metadataEl, 'description'),
        publisher: this.getDC(metadataEl, 'publisher'),
        date: this.getDC(metadataEl, 'date')
      };
    }

    // 解析 manifest
    const manifestItems = doc.querySelectorAll('manifest > item');
    manifestItems.forEach(item => {
      const id = item.getAttribute('id');
      const href = item.getAttribute('href');
      const mediaType = item.getAttribute('media-type');
      if (id && href) {
        this.manifest[id] = { href, mediaType };
      }
    });

    // 解析 spine
    const spineItems = doc.querySelectorAll('spine > itemref');
    spineItems.forEach((itemref, index) => {
      const idref = itemref.getAttribute('idref');
      if (idref && this.manifest[idref]) {
        this.spine.push({
          id: idref,
          href: this.manifest[idref].href,
          order: index
        });
      }
    });
  }

  getDC(parent, name) {
    const el = parent.querySelector(`dc\\:${name}, ${name}`);
    return el?.textContent?.trim() || null;
  }

  getDCAll(parent, name) {
    const els = parent.querySelectorAll(`dc\\:${name}, ${name}`);
    return Array.from(els).map(el => el.textContent.trim()).filter(Boolean);
  }

  async parseTOC() {
    // 尝试解析 NCX
    const ncxPath = this.opfDir ? `${this.opfDir}/toc.ncx` : 'toc.ncx';
    const ncxXml = await this.zip.file(ncxPath)?.async('text');
    
    if (ncxXml) {
      const ncxDoc = new DOMParser().parseFromString(ncxXml, 'text/xml');
      const navPoints = ncxDoc.querySelectorAll('navPoint');
      
      navPoints.forEach(navPoint => {
        const label = navPoint.querySelector('navLabel > text')?.textContent;
        const src = navPoint.querySelector('content')?.getAttribute('src');
        if (label && src) {
          this.toc.push({
            title: label,
            href: this.opfDir ? `${this.opfDir}/${src}` : src
          });
        }
      });
    }

    // 如果没有 TOC，使用 spine 生成
    if (this.toc.length === 0) {
      this.toc = this.spine.map(item => ({
        title: `章节 ${item.order + 1}`,
        href: this.opfDir ? `${this.opfDir}/${item.href}` : item.href
      }));
    }
  }

  async getChapterContent(chapterIndex) {
    const chapter = this.spine[chapterIndex];
    if (!chapter) return null;

    const fullPath = this.opfDir ? `${this.opfDir}/${chapter.href}` : chapter.href;
    const html = await this.zip.file(fullPath)?.async('text');
    
    if (!html) return null;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const body = doc.body;
    
    // 提取标题
    const title = doc.querySelector('h1, h2, title')?.textContent?.trim() || `章节 ${chapterIndex + 1}`;
    
    // 提取纯文本
    const text = body?.textContent?.replace(/\s+/g, ' ').trim() || '';
    
    // 清理 HTML
    const content = this.cleanHtml(body?.innerHTML || html);

    return {
      id: chapter.id,
      href: chapter.href,
      title,
      content,
      text,
      order: chapterIndex
    };
  }

  cleanHtml(html) {
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

// 导出
window.EPUBParser = EPUBParser;
