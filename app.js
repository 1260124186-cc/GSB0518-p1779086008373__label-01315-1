// app.js
const config = require('./config.js');

App({
  onLaunch: function () {
    console.log('[App] onLaunch - 小程序启动');

    // 初始化云开发
    this.initCloud();

    // 获取本地存储的用户信息
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isLoggedIn = true;
      console.log('[App] 已恢复用户登录状态：', userInfo.nickName);
    } else {
      console.log('[App] 用户未登录');
    }

    // 获取本地存储的通知已读状态
    const readNotifications = wx.getStorageSync('readNotifications');
    if (readNotifications) {
      this.globalData.readNotifications = readNotifications;
      const readCount = Object.keys(readNotifications).length;
      console.log('[App] 已恢复通知已读状态，已读数量：', readCount);
    }

    // 获取通知清空状态
    const notificationsCleared = wx.getStorageSync('notificationsCleared');
    if (notificationsCleared) {
      this.globalData.notificationsCleared = true;
      console.log('[App] 通知已被清空');
    }

    console.log('[App] 初始化完成');
  },

  onShow: function (options) {
    console.log('[App] onShow - 小程序显示，场景值：', options.scene);
  },

  onHide: function () {
    console.log('[App] onHide - 小程序隐藏');
  },

  onError: function (error) {
    console.error('[App] onError - 小程序错误：', error);
  },

  globalData: {
    userInfo: null,
    isLoggedIn: false,
    db: null,
    cloudEnabled: false,
    cloudStatus: 'unknown', // 'connected' | 'disconnected' | 'error' | 'unknown'
    cloudErrorMessage: '',
    readNotifications: {},
    notificationsCleared: false  // 通知是否已被清空
  },

  // 初始化云开发
  initCloud: function () {
    console.log('[Cloud] 开始初始化云开发...');

    // 校验基础库支持
    if (!wx.cloud) {
      const message = '当前基础库版本不支持云开发';
      console.warn('[Cloud]', message);
      this.globalData.cloudEnabled = false;
      this.globalData.cloudStatus = 'error';
      this.globalData.cloudErrorMessage = message;
      return;
    }

    // 校验云环境ID配置
    const envId = config.cloud.envId;
    const validation = config.validateEnvId(envId);
    if (!validation.valid) {
      console.error('[Cloud] 云环境ID校验失败：', validation.message);
      this.globalData.cloudEnabled = false;
      this.globalData.cloudStatus = 'error';
      this.globalData.cloudErrorMessage = validation.message;
      return;
    }
    console.log('[Cloud] 云环境ID校验通过：', envId);

    try {
      wx.cloud.init({
        env: envId,
        traceUser: config.cloud.traceUser,
      });
      this.globalData.cloudEnabled = true;
      this.globalData.cloudStatus = 'connected';
      this.globalData.cloudErrorMessage = '';
      console.log('[Cloud] 云开发初始化成功，环境ID：', envId);
    } catch (err) {
      const message = err.message || '初始化失败';
      console.error('[Cloud] 云开发初始化失败：', message);
      this.globalData.cloudEnabled = false;
      this.globalData.cloudStatus = 'error';
      this.globalData.cloudErrorMessage = message;
    }
  },

  // 获取数据库实例
  getDB: function () {
    if (!wx.cloud || !this.globalData.cloudEnabled) {
      console.log('[DB] 云开发不可用，返回 null');
      return null;
    }
    if (!this.globalData.db) {
      try {
        this.globalData.db = wx.cloud.database();
        console.log('[DB] 数据库实例创建成功');
      } catch (err) {
        console.error('[DB] 获取数据库实例失败：', err.message);
        return null;
      }
    }
    return this.globalData.db;
  },

  // 校验数据库操作结果
  validateDBResult: function (result, operation) {
    if (!result) {
      console.error('[DB] ' + operation + ' 操作返回空结果');
      return { valid: false, message: '操作返回空结果' };
    }

    // 校验查询结果
    if (operation === 'get') {
      if (!Array.isArray(result.data)) {
        console.error('[DB] 查询结果格式错误，data不是数组');
        return { valid: false, message: '查询结果格式错误' };
      }
      return { valid: true, data: result.data };
    }

    // 校验计数结果
    if (operation === 'count') {
      if (typeof result.total !== 'number') {
        console.error('[DB] 计数结果格式错误，total不是数字');
        return { valid: false, message: '计数结果格式错误' };
      }
      return { valid: true, total: result.total };
    }

    // 校验新增结果
    if (operation === 'add') {
      if (!result._id) {
        console.error('[DB] 新增操作未返回_id');
        return { valid: false, message: '新增失败' };
      }
      return { valid: true, _id: result._id };
    }

    // 校验更新结果
    if (operation === 'update') {
      if (typeof result.stats === 'undefined' || typeof result.stats.updated !== 'number') {
        // 兼容不同返回格式
        return { valid: true, updated: 1 };
      }
      return { valid: true, updated: result.stats.updated };
    }

    // 校验删除结果
    if (operation === 'remove') {
      if (typeof result.stats === 'undefined' || typeof result.stats.removed !== 'number') {
        return { valid: true, removed: 1 };
      }
      return { valid: true, removed: result.stats.removed };
    }

    return { valid: true };
  },

  // 检查云开发是否可用
  isCloudEnabled: function () {
    return this.globalData.cloudEnabled;
  },

  // 获取云开发状态信息
  getCloudStatus: function () {
    return {
      enabled: this.globalData.cloudEnabled,
      status: this.globalData.cloudStatus,
      errorMessage: this.globalData.cloudErrorMessage
    };
  },

  // 获取本地模拟的资讯数据
  getLocalNews: function () {
    console.log('[Mock] 获取本地模拟资讯数据');
    return [
      {
        _id: '1',
        title: '工商银行2024年度报告发布',
        content: '深入解读工商银行年度经营成果与未来发展战略规划，展现稳健发展态势。',
        category: '公告',
        views: 1200,
        createTime: new Date()
      },
      {
        _id: '2',
        title: '数字化转型助力高质量发展',
        content: '探索金融科技创新实践，推动银行业务数字化升级，提升服务效率。',
        category: '资讯',
        views: 860,
        createTime: new Date()
      },
      {
        _id: '3',
        title: '普惠金融服务实体经济',
        content: '持续优化金融服务，支持中小微企业健康发展，践行社会责任。',
        category: '资讯',
        views: 680,
        createTime: new Date()
      }
    ];
  },

  // 获取本地模拟的通知数据
  getLocalNotifications: function () {
    console.log('[Mock] 获取本地模拟通知数据');

    // 如果通知已被清空，返回空数组
    if (this.globalData.notificationsCleared) {
      console.log('[Mock] 通知已被清空，返回空数组');
      return [];
    }

    const baseNotifications = [
      {
        _id: '1',
        title: '系统维护通知',
        content: '系统将于本周六凌晨2:00-4:00进行维护升级，届时部分功能将暂停使用。',
        type: 'system',
        createTime: new Date()
      },
      {
        _id: '2',
        title: '版本更新提醒',
        content: '工银e报 v1.1.0 版本已发布，新增多项功能优化，建议您及时更新体验。',
        type: 'update',
        createTime: new Date()
      },
      {
        _id: '3',
        title: '新功能上线',
        content: '个性化推荐功能已上线，现在可以根据您的阅读偏好推荐感兴趣的内容。',
        type: 'info',
        createTime: new Date()
      }
    ];

    return baseNotifications.map(item => ({
      ...item,
      read: this.globalData.readNotifications[item._id] || false
    }));
  },

  // 标记通知为已读
  markNotificationRead: function (id) {
    if (!id) {
      console.error('[Notification] 标记已读失败：ID为空');
      return;
    }
    console.log('[Notification] 标记通知已读，ID：', id);
    this.globalData.readNotifications[id] = true;
    wx.setStorageSync('readNotifications', this.globalData.readNotifications);
  },

  // 标记所有通知为已读
  markAllNotificationsRead: function (ids) {
    if (!Array.isArray(ids) || ids.length === 0) {
      console.error('[Notification] 批量标记失败：ID列表无效');
      return;
    }
    console.log('[Notification] 批量标记通知已读，数量：', ids.length);
    ids.forEach(id => {
      if (id) {
        this.globalData.readNotifications[id] = true;
      }
    });
    wx.setStorageSync('readNotifications', this.globalData.readNotifications);
  },

  // 清空通知已读状态
  clearNotificationsReadStatus: function () {
    console.log('[Notification] 清空所有通知已读状态');
    this.globalData.readNotifications = {};
    wx.setStorageSync('readNotifications', {});
  },

  // 清空所有通知（标记为已清空）
  clearAllNotifications: function () {
    console.log('[Notification] 标记通知为已清空');
    this.globalData.notificationsCleared = true;
    this.globalData.readNotifications = {};
    wx.setStorageSync('notificationsCleared', true);
    wx.setStorageSync('readNotifications', {});
  },

  // 重置通知清空状态（用于恢复通知）
  resetNotificationsCleared: function () {
    console.log('[Notification] 重置通知清空状态');
    this.globalData.notificationsCleared = false;
    wx.removeStorageSync('notificationsCleared');
  },

  // 设置用户信息
  setUserInfo: function (userInfo) {
    if (!userInfo) {
      console.error('[User] 设置用户信息失败：userInfo为空');
      return;
    }
    console.log('[User] 设置用户信息：', userInfo.nickName || '未知');
    this.globalData.userInfo = userInfo;
    this.globalData.isLoggedIn = true;
    wx.setStorageSync('userInfo', userInfo);

    // 尝试同步到云数据库
    this.syncUserToCloud(userInfo);
  },

  // 同步用户信息到云数据库
  syncUserToCloud: async function (userInfo) {
    const db = this.getDB();
    if (!db) {
      console.log('[User] 云数据库不可用，用户信息仅保存在本地');
      return;
    }

    // 校验用户信息
    if (!userInfo || !userInfo.nickName) {
      console.error('[User] 用户信息不完整，跳过同步');
      return;
    }

    console.log('[User] 开始同步用户信息到云端...');
    try {
      const openid = 'local_user_' + Date.now();
      const result = await db.collection(config.collections.users).add({
        data: {
          openid: openid,
          nickName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl || '',
          createTime: new Date(),
          updateTime: new Date()
        }
      });

      // 校验操作结果
      const validation = this.validateDBResult(result, 'add');
      if (validation.valid) {
        console.log('[User] 用户信息同步成功，ID：', validation._id);
      } else {
        console.error('[User] 用户信息同步失败：', validation.message);
      }
    } catch (err) {
      console.error('[User] 用户信息同步异常：', err.message);
    }
  },

  // 退出登录
  logout: function () {
    console.log('[User] 用户退出登录');
    this.globalData.userInfo = null;
    this.globalData.isLoggedIn = false;
    wx.removeStorageSync('userInfo');
  }
});
