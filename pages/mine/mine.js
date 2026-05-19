// pages/mine/mine.js
const app = getApp();
const config = require('../../config.js');

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    userId: '000000',
    statistics: {
      readCount: 0,
      notificationCount: 0
    },
    loading: false,
    cloudEnabled: false,
    dataSource: '',
    cloudStatus: {}
  },

  onLoad: function (options) {
    console.log('[我的] onLoad - 页面加载');
    this.updateCloudStatus();
    this.checkLoginStatus();
  },

  onShow: function () {
    console.log('[我的] onShow - 页面显示');
    this.updateCloudStatus();
    this.checkLoginStatus();
    if (this.data.isLoggedIn) {
      this.loadUserStatistics();
    }
  },

  onHide: function () {
    console.log('[我的] onHide - 页面隐藏');
  },

  // 更新云开发状态
  updateCloudStatus: function () {
    const cloudStatus = app.getCloudStatus();
    this.setData({ 
      cloudStatus: cloudStatus,
      cloudEnabled: cloudStatus.enabled
    });
    console.log('[我的] 云开发状态：', cloudStatus.status);
  },

  // 检查登录状态
  checkLoginStatus: function () {
    const userInfo = app.globalData.userInfo;
    const isLoggedIn = app.globalData.isLoggedIn;

    console.log('[我的] 登录状态：', isLoggedIn ? '已登录' : '未登录');

    // 生成用户ID
    let userId = '000000';
    if (isLoggedIn && userInfo) {
      userId = String(Date.now()).slice(-6);
    }

    this.setData({
      userInfo: userInfo,
      isLoggedIn: isLoggedIn,
      userId: userId
    });
  },

  // 微信快捷登录
  wechatLogin: function () {
    console.log('[我的] 开始微信快捷登录...');
    this.setData({ loading: true });

    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        const userInfo = res.userInfo;
        
        // 校验用户信息
        if (!userInfo) {
          console.error('[我的] 获取用户信息为空');
          this.setData({ loading: false });
          wx.showToast({
            title: '获取信息失败',
            icon: 'none'
          });
          return;
        }

        console.log('[我的] 微信授权成功，昵称：', userInfo.nickName || '未知');
        
        // 保存用户信息
        app.setUserInfo(userInfo);

        this.setData({
          userInfo: userInfo,
          isLoggedIn: true,
          loading: false
        });

        // 加载用户统计
        this.loadUserStatistics();

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        this.setData({ loading: false });
        console.warn('[我的] 微信授权失败：', err.errMsg);
        
        if (err.errMsg && (err.errMsg.indexOf('cancel') > -1 || err.errMsg.indexOf('deny') > -1)) {
          console.log('[我的] 用户取消授权');
          wx.showModal({
            title: '提示',
            content: '您已取消授权，是否使用默认身份登录？',
            success: (res) => {
              if (res.confirm) {
                console.log('[我的] 用户选择使用默认身份登录');
                this.loginWithDefault();
              } else {
                console.log('[我的] 用户取消默认登录');
              }
            }
          });
        } else {
          console.error('[我的] 授权失败，错误信息：', err.errMsg);
          wx.showModal({
            title: '登录失败',
            content: '微信授权失败，是否使用默认身份登录？',
            success: (res) => {
              if (res.confirm) {
                this.loginWithDefault();
              }
            }
          });
        }
      }
    });
  },

  // 使用默认信息登录
  loginWithDefault: function () {
    console.log('[我的] 使用默认身份登录');
    const userInfo = {
      nickName: '微信用户',
      avatarUrl: '/images/default-avatar.png'
    };

    app.setUserInfo(userInfo);

    this.setData({
      userInfo: userInfo,
      isLoggedIn: true
    });

    this.loadUserStatistics();

    wx.showToast({
      title: '登录成功',
      icon: 'success'
    });
  },

  // 加载用户统计数据
  loadUserStatistics: async function () {
    console.log('[我的] 开始加载统计数据...');
    
    const db = app.getDB();
    if (db) {
      console.log('[我的] 尝试从云数据库加载统计...');
      try {
        const startTime = Date.now();
        const newsRes = await db.collection(config.collections.news).count();
        const notificationRes = await db.collection(config.collections.notifications).count();
        const costTime = Date.now() - startTime;

        // 校验结果
        const newsValidation = app.validateDBResult(newsRes, 'count');
        const notificationValidation = app.validateDBResult(notificationRes, 'count');

        if (!newsValidation.valid || !notificationValidation.valid) {
          console.error('[我的] 统计数据校验失败');
          throw new Error('数据校验失败');
        }

        console.log('[我的] 云数据库统计加载成功，耗时：', costTime, 'ms');
        console.log('[我的] 公告数：', newsValidation.total, '通知数：', notificationValidation.total);

        this.setData({
          statistics: {
            readCount: newsValidation.total,
            notificationCount: notificationValidation.total
          },
          dataSource: 'cloud'
        });
        return;
      } catch (err) {
        console.error('[我的] 云数据库统计加载失败：', err.message);
        console.log('[我的] 降级使用本地数据');
      }
    } else {
      console.log('[我的] 云数据库不可用，使用本地数据');
    }

    // 使用本地数据
    const localNews = app.getLocalNews();
    const localNotifications = app.getLocalNotifications();
    
    // 校验本地数据
    const newsCount = Array.isArray(localNews) ? localNews.length : 0;
    const notificationCount = Array.isArray(localNotifications) ? localNotifications.length : 0;
    
    console.log('[我的] 本地统计：公告数', newsCount, '通知数', notificationCount);

    this.setData({
      statistics: {
        readCount: newsCount,
        notificationCount: notificationCount
      },
      dataSource: 'local'
    });
  },

  // 退出登录
  handleLogout: function () {
    console.log('[我的] 点击退出登录');
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          console.log('[我的] 用户确认退出登录');
          app.logout();
          this.setData({
            userInfo: null,
            isLoggedIn: false,
            statistics: {
              readCount: 0,
              notificationCount: 0
            }
          });
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        } else {
          console.log('[我的] 用户取消退出');
        }
      }
    });
  },

  // 下拉刷新
  onPullDownRefresh: async function () {
    console.log('[我的] 触发下拉刷新');
    this.updateCloudStatus();
    if (this.data.isLoggedIn) {
      await this.loadUserStatistics();
    }
    wx.stopPullDownRefresh();
    console.log('[我的] 下拉刷新完成');
  }
});
