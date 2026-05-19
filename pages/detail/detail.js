// pages/detail/detail.js
const app = getApp();
const config = require('../../config.js');

Page({
  data: {
    status: 'loading', // 'loading' | 'success' | 'empty' | 'error'
    newsId: '',
    news: null,
    paragraphs: [],
    errorMessage: ''
  },

  onLoad: function (options) {
    console.log('[详情页] onLoad - 页面加载，参数：', options);

    if (options && options.id) {
      this.setData({ newsId: options.id });
      this.loadDetail();
    } else {
      console.warn('[详情页] 缺少资讯ID参数');
      this.setData({
        status: 'error',
        errorMessage: '缺少资讯ID参数'
      });
    }
  },

  onShow: function () {
    console.log('[详情页] onShow - 页面显示');
  },

  onHide: function () {
    console.log('[详情页] onHide - 页面隐藏');
  },

  onUnload: function () {
    console.log('[详情页] onUnload - 页面卸载');
  },

  onShareAppMessage: function () {
    const news = this.data.news;
    return {
      title: news && news.title ? news.title : '工银e报 - 最新资讯',
      path: '/pages/detail/detail?id=' + this.data.newsId
    };
  },

  loadDetail: async function () {
    const newsId = this.data.newsId;
    if (!newsId) {
      console.error('[详情页] 资讯ID为空');
      this.setData({
        status: 'error',
        errorMessage: '资讯ID为空'
      });
      return;
    }

    this.setData({ status: 'loading' });
    console.log('[详情页] 开始加载资讯详情，ID：', newsId);

    const db = app.getDB();
    if (db) {
      try {
        const startTime = Date.now();
        const res = await db.collection(config.collections.news).doc(newsId).get();
        const costTime = Date.now() - startTime;

        console.log('[详情页] 云数据库加载完成，耗时：', costTime, 'ms');

        if (res && res.data) {
          const newsData = res.data;
          const formattedNews = this.buildNews(newsData);
          const displayedNews = {
            ...formattedNews,
            views: formattedNews.views + 1,
            viewsStr: this.formatViews(formattedNews.views + 1)
          };

          this.setData({
            status: 'success',
            news: displayedNews,
            paragraphs: this.splitContent(displayedNews.content)
          });
          this.incrementViews();
          return;
        } else {
          console.log('[详情页] 云数据库未找到该资讯，降级本地数据');
        }
      } catch (err) {
        console.error('[详情页] 云数据库加载失败：', err.message);
        if (err && err.errCode === -1 || (err && /not exist|不存在/.test(err.message))) {
          console.log('[详情页] 云数据库中该资讯不存在，降级本地数据');
        }
      }

      const localFound = this.findLocalNews(newsId);
      if (localFound) return;

      this.setData({ status: 'empty' });
      return;
    }

    const localFound = this.findLocalNews(newsId);
    if (localFound) return;

    this.setData({
      status: 'error',
      errorMessage: '云开发未开通'
    });
  },

  findLocalNews: function (newsId) {
    const localNews = app.getLocalNews();
    if (!Array.isArray(localNews)) return false;

    const found = localNews.find(item => String(item._id) === String(newsId));
    if (!found) return false;

    const formattedNews = this.buildNews(found);
    const displayedNews = {
      ...formattedNews,
      views: formattedNews.views + 1,
      viewsStr: this.formatViews(formattedNews.views + 1)
    };
    this.setData({
      status: 'success',
      news: displayedNews,
      paragraphs: this.splitContent(displayedNews.content)
    });
    return true;
  },

  buildNews: function (raw) {
    const createTime = raw.createTime || raw.create_time || raw.time;
    const absoluteTime = this.formatAbsoluteTime(createTime);
    const relativeTime = this.formatRelativeTime(createTime);
    const views = typeof raw.views === 'number' ? raw.views : (raw.views || 0);
    const viewsStr = this.formatViews(views);

    return {
      _id: raw._id,
      title: raw.title || '',
      content: raw.content || '',
      category: raw.category || '资讯',
      views: views,
      viewsStr: viewsStr,
      timeStr: absoluteTime,
      relativeTime: relativeTime,
      createTime: createTime
    };
  },

  splitContent: function (content) {
    if (!content || typeof content !== 'string') return [];
    const paragraphs = content.split(/\n+/).map(p => p.trim()).filter(p => p.length > 0);
    return paragraphs.length > 0 ? paragraphs : [content];
  },

  incrementViews: async function () {
    const newsId = this.data.newsId;
    const db = app.getDB();

    if (!db || !newsId) {
      console.log('[详情页] 云数据库不可用或ID为空，仅更新本地阅读量');
      const news = this.data.news;
      if (news) {
        const newViews = (news.views || 0) + 1;
        this.setData({
          'news.views': newViews,
          'news.viewsStr': this.formatViews(newViews)
        });
      }
      return;
    }

    try {
      const result = await db.collection(config.collections.news).doc(newsId).update({
        data: {
          views: db.command.inc(1)
        }
      });

      const validation = app.validateDBResult(result, 'update');
      if (validation.valid) {
        console.log('[详情页] 阅读量更新成功');
        const news = this.data.news;
        if (news) {
          const newViews = (news.views || 0) + 1;
          this.setData({
            'news.views': newViews,
            'news.viewsStr': this.formatViews(newViews)
          });
        }
      } else {
        console.warn('[详情页] 阅读量更新结果异常：', validation.message);
      }
    } catch (err) {
      console.error('[详情页] 阅读量更新失败：', err.message);
    }
  },

  goBack: function () {
    console.log('[详情页] 返回列表');
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({
        fail: function () {
          wx.redirectTo({
            url: '/pages/index/index'
          });
        }
      });
    } else {
      wx.redirectTo({
        url: '/pages/index/index'
      });
    }
  },

  formatAbsoluteTime: function (date) {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hour = String(d.getHours()).padStart(2, '0');
    const minute = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  formatRelativeTime: function (date) {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    const now = new Date();
    const diff = now - d;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
    if (diff < 604800000) return Math.floor(diff / 86400000) + '天前';
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  },

  formatViews: function (views) {
    if (typeof views !== 'number' || views < 0) return '0';
    if (views >= 10000) return (views / 10000).toFixed(1) + '万';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'k';
    return views.toString();
  }
});
