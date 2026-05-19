// pages/index/index.js
const app = getApp();
const config = require('../../config.js');

Page({
  data: {
    newsList: [],
    loading: true,
    cloudEnabled: false,
    dataSource: '',  // 'cloud' | 'local'
    cloudStatus: {},  // 云开发状态信息
    // 弹窗相关
    showModal: false,
    currentNews: null
  },

  onLoad: function (options) {
    console.log('[首页] onLoad - 页面加载');
    this.updateCloudStatus();
    this.loadNews();
  },

  onShow: function () {
    console.log('[首页] onShow - 页面显示');
    this.updateCloudStatus();
    if (!this.data.loading) {
      this.loadNews();
    }
  },

  onHide: function () {
    console.log('[首页] onHide - 页面隐藏');
  },

  // 更新云开发状态
  updateCloudStatus: function () {
    const cloudStatus = app.getCloudStatus();
    this.setData({
      cloudStatus: cloudStatus,
      cloudEnabled: cloudStatus.enabled
    });
    console.log('[首页] 云开发状态：', cloudStatus.status);
  },

  // 加载资讯列表
  loadNews: async function () {
    console.log('[首页] 开始加载公告数据...');
    this.setData({ loading: true });

    const db = app.getDB();
    if (db) {
      console.log('[首页] 尝试从云数据库加载...');
      try {
        const startTime = Date.now();
        const res = await db.collection(config.collections.news)
          .orderBy('createTime', 'desc')
          .limit(config.pagination.newsLimit)
          .get();
        const costTime = Date.now() - startTime;

        // 校验查询结果
        const validation = app.validateDBResult(res, 'get');
        if (!validation.valid) {
          console.error('[首页] 数据校验失败：', validation.message);
          throw new Error(validation.message);
        }

        if (validation.data.length > 0) {
          console.log('[首页] 云数据库加载成功，数量：', validation.data.length, '耗时：', costTime, 'ms');
          const newsList = validation.data.map(item => ({
            ...item,
            timeStr: this.formatTime(item.createTime),
            viewsStr: this.formatViews(item.views)
          }));

          this.setData({
            newsList: newsList,
            loading: false,
            cloudEnabled: true,
            dataSource: 'cloud'
          });
          return;
        } else {
          console.log('[首页] 云数据库无数据，使用本地数据');
        }
      } catch (err) {
        console.error('[首页] 云数据库加载失败：', err.message);
        console.log('[首页] 降级使用本地数据');
      }
    } else {
      console.log('[首页] 云数据库不可用，使用本地数据');
    }

    // 使用本地数据
    this.loadLocalNews();
  },

  // 加载本地数据
  loadLocalNews: function () {
    const localNews = app.getLocalNews();

    // 校验本地数据
    if (!Array.isArray(localNews) || localNews.length === 0) {
      console.error('[首页] 本地数据无效');
      this.setData({
        newsList: [],
        loading: false,
        cloudEnabled: false,
        dataSource: 'local'
      });
      return;
    }

    const newsList = localNews.map(item => ({
      ...item,
      timeStr: this.formatTime(item.createTime),
      viewsStr: this.formatViews(item.views)
    }));
    console.log('[首页] 本地数据加载完成，数量：', newsList.length);

    this.setData({
      newsList: newsList,
      loading: false,
      cloudEnabled: false,
      dataSource: 'local'
    });

    if (!this._hasShownLocalTip) {
      this._hasShownLocalTip = true;
      wx.showToast({
        title: '当前为演示数据',
        icon: 'none',
        duration: 2000
      });
    }
  },

  // 下拉刷新
  onPullDownRefresh: async function () {
    console.log('[首页] 触发下拉刷新');
    this.updateCloudStatus();
    await this.loadNews();
    wx.stopPullDownRefresh();
    console.log('[首页] 下拉刷新完成');
  },

  // 点击资讯项
  onTapNews: async function (e) {
    const { id, index } = e.currentTarget.dataset;

    // 校验参数
    if (typeof index !== 'number' || index < 0 || index >= this.data.newsList.length) {
      console.error('[首页] 点击事件参数无效，index：', index);
      return;
    }

    console.log('[首页] 点击公告，ID：', id, '索引：', index);

    // 获取当前资讯并显示弹窗
    const currentNews = this.data.newsList[index];
    this.setData({
      showModal: true,
      currentNews: currentNews
    });

    // 更新本地阅读量
    const newsList = this.data.newsList;
    newsList[index].views = (newsList[index].views || 0) + 1;
    newsList[index].viewsStr = this.formatViews(newsList[index].views);
    this.setData({ newsList });

    // 如果云数据库可用，尝试更新云端数据
    if (this.data.cloudEnabled && id) {
      try {
        const db = app.getDB();
        if (db) {
          const result = await db.collection(config.collections.news).doc(id).update({
            data: {
              views: db.command.inc(1)
            }
          });

          const validation = app.validateDBResult(result, 'update');
          if (validation.valid) {
            console.log('[首页] 阅读量更新成功');
          } else {
            console.warn('[首页] 阅读量更新结果异常：', validation.message);
          }
        }
      } catch (err) {
        console.error('[首页] 阅读量更新失败：', err.message);
      }
    }
  },

  // 关闭弹窗
  closeModal: function () {
    console.log('[首页] 关闭资讯弹窗');
    this.setData({
      showModal: false,
      currentNews: null
    });
  },

  // 阻止弹窗内容区域的点击事件冒泡
  preventClose: function () {
    // 空函数，阻止事件冒泡
  },

  // 格式化时间
  formatTime: function (date) {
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

  // 格式化阅读量
  formatViews: function (views) {
    if (typeof views !== 'number' || views < 0) return '0';
    if (views >= 10000) return (views / 10000).toFixed(1) + '万';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'k';
    return views.toString();
  },

  onShareAppMessage: function () {
    console.log('[首页] 触发分享');
    return {
      title: '工银e报 - 最新资讯',
      path: '/pages/index/index'
    };
  }
});
