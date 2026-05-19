const app = getApp();
const config = require('../../config.js');

Page({
  data: {
    newsId: '',
    news: null,
    loading: true,
    error: null,
    errorType: null,
    viewIncremented: false
  },

  onLoad: function (options) {
    console.log('[资讯详情] onLoad - 页面加载');
    const newsId = options.id;
    console.log('[资讯详情] 资讯ID：', newsId);

    if (!newsId) {
      this.setData({
        loading: false,
        error: '资讯不存在',
        errorType: 'notFound'
      });
      return;
    }

    this.setData({ newsId });
    this.loadNewsDetail(newsId);
  },

  onShow: function () {
    console.log('[资讯详情] onShow - 页面显示');
  },

  onHide: function () {
    console.log('[资讯详情] onHide - 页面隐藏');
  },

  loadNewsDetail: async function (newsId) {
    console.log('[资讯详情] 开始加载资讯详情...');
    this.setData({ loading: true, error: null, errorType: null });

    const db = app.getDB();
    if (db) {
      console.log('[资讯详情] 尝试从云数据库加载...');
      try {
        const startTime = Date.now();
        const res = await db.collection(config.collections.news).doc(newsId).get();
        const costTime = Date.now() - startTime;

        if (res && res.data) {
          console.log('[资讯详情] 云数据库加载成功，耗时：', costTime, 'ms');
          const news = this.formatNewsData(res.data);
          this.setData({
            news,
            loading: false
          });
          this.incrementViews(newsId);
          return;
        } else {
          console.log('[资讯详情] 云数据库无数据');
        }
      } catch (err) {
        console.error('[资讯详情] 云数据库加载失败：', err.message);
        if (err.errCode === -1) {
          this.setData({
            loading: false,
            error: '网络连接失败，请检查网络后重试',
            errorType: 'network'
          });
          return;
        }
      }
    } else {
      console.log('[资讯详情] 云数据库不可用');
    }

    this.loadLocalNewsDetail(newsId);
  },

  loadLocalNewsDetail: function (newsId) {
    console.log('[资讯详情] 从本地数据加载...');
    const localNews = app.getLocalNews();
    const news = localNews.find(item => item._id === newsId);

    if (news) {
      console.log('[资讯详情] 本地数据加载成功');
      const formattedNews = this.formatNewsData(news);
      this.setData({
        news: formattedNews,
        loading: false
      });
      this.incrementLocalViews(newsId);
    } else {
      console.log('[资讯详情] 本地数据未找到该资讯');
      this.setData({
        loading: false,
        error: '资讯不存在或已删除',
        errorType: 'notFound'
      });
    }
  },

  formatNewsData: function (news) {
    const createTime = new Date(news.createTime);
    const absoluteTime = this.formatAbsoluteTime(createTime);
    const relativeTime = this.formatRelativeTime(createTime);

    let paragraphs = [];
    if (typeof news.content === 'string') {
      paragraphs = news.content.split(/\n+/).filter(p => p.trim());
    } else if (Array.isArray(news.content)) {
      paragraphs = news.content;
    } else {
      paragraphs = [String(news.content || '')];
    }

    return {
      ...news,
      absoluteTime,
      relativeTime,
      viewsStr: this.formatViews(news.views),
      paragraphs
    };
  },

  formatAbsoluteTime: function (date) {
    if (!date || isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  formatRelativeTime: function (date) {
    if (!date || isNaN(date.getTime())) return '';
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
    if (diff < 2592000000) return Math.floor(diff / 86400000) + '天前';
    if (diff < 31536000000) return Math.floor(diff / 2592000000) + '个月前';
    return Math.floor(diff / 31536000000) + '年前';
  },

  formatViews: function (views) {
    if (typeof views !== 'number' || views < 0) return '0';
    if (views >= 10000) return (views / 10000).toFixed(1) + '万';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'k';
    return views.toString();
  },

  incrementViews: async function (newsId) {
    if (this.data.viewIncremented) return;

    const db = app.getDB();
    if (!db) return;

    try {
      const result = await db.collection(config.collections.news).doc(newsId).update({
        data: {
          views: db.command.inc(1)
        }
      });

      const validation = app.validateDBResult(result, 'update');
      if (validation.valid) {
        console.log('[资讯详情] 阅读量更新成功');
        this.setData({ viewIncremented: true });

        const news = { ...this.data.news };
        news.views = (news.views || 0) + 1;
        news.viewsStr = this.formatViews(news.views);
        this.setData({ news });
      }
    } catch (err) {
      console.error('[资讯详情] 阅读量更新失败：', err.message);
    }
  },

  incrementLocalViews: function (newsId) {
    if (this.data.viewIncremented) return;

    const localNews = app.getLocalNews();
    const newsIndex = localNews.findIndex(item => item._id === newsId);
    if (newsIndex !== -1) {
      localNews[newsIndex].views = (localNews[newsIndex].views || 0) + 1;
      console.log('[资讯详情] 本地阅读量更新成功');
      this.setData({ viewIncremented: true });

      const news = { ...this.data.news };
      news.views = (news.views || 0) + 1;
      news.viewsStr = this.formatViews(news.views);
      this.setData({ news });
    }
  },

  onShare: function () {
    console.log('[资讯详情] 点击分享');
    if (!this.data.news) return;

    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  onBack: function () {
    console.log('[资讯详情] 返回列表');
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
  },

  onRetry: function () {
    console.log('[资讯详情] 重新加载');
    this.loadNewsDetail(this.data.newsId);
  },

  onShareAppMessage: function () {
    const news = this.data.news;
    return {
      title: news ? news.title : '工银e报',
      path: '/pages/news-detail/news-detail?id=' + this.data.newsId,
      imageUrl: ''
    };
  },

  onShareTimeline: function () {
    const news = this.data.news;
    return {
      title: news ? news.title : '工银e报',
      query: 'id=' + this.data.newsId,
      imageUrl: ''
    };
  }
});
