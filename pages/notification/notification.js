// pages/notification/notification.js
const app = getApp();
const config = require('../../config.js');

Page({
  data: {
    notifications: [],
    loading: true,
    unreadCount: 0,
    cloudEnabled: false,
    isLoggedIn: false,
    dataSource: '',
    cloudStatus: {}
  },

  onLoad: function (options) {
    console.log('[通知] onLoad - 页面加载');
    this.updateCloudStatus();
    this.checkLoginAndLoad();
  },

  onShow: function () {
    console.log('[通知] onShow - 页面显示');
    this.updateCloudStatus();
    this.checkLoginAndLoad();
  },

  onHide: function () {
    console.log('[通知] onHide - 页面隐藏');
  },

  // 更新云开发状态
  updateCloudStatus: function () {
    const cloudStatus = app.getCloudStatus();
    this.setData({ 
      cloudStatus: cloudStatus,
      cloudEnabled: cloudStatus.enabled
    });
    console.log('[通知] 云开发状态：', cloudStatus.status);
  },

  // 检查登录状态并加载数据
  checkLoginAndLoad: function () {
    const isLoggedIn = app.globalData.isLoggedIn;
    console.log('[通知] 检查登录状态：', isLoggedIn ? '已登录' : '未登录');
    this.setData({ isLoggedIn: isLoggedIn });

    if (isLoggedIn) {
      this.loadNotifications();
    } else {
      console.log('[通知] 用户未登录，不加载通知数据');
      this.setData({
        notifications: [],
        unreadCount: 0,
        loading: false
      });
    }
  },

  // 跳转到登录页
  goToLogin: function () {
    console.log('[通知] 跳转到登录页');
    wx.switchTab({
      url: '/pages/mine/mine'
    });
  },

  // 加载通知列表
  loadNotifications: async function () {
    console.log('[通知] 开始加载通知数据...');
    this.setData({ loading: true });

    const db = app.getDB();
    if (db) {
      console.log('[通知] 尝试从云数据库加载...');
      try {
        const startTime = Date.now();
        const res = await db.collection(config.collections.notifications)
          .orderBy('createTime', 'desc')
          .limit(config.pagination.notificationLimit)
          .get();
        const costTime = Date.now() - startTime;

        // 校验查询结果
        const validation = app.validateDBResult(res, 'get');
        if (!validation.valid) {
          console.error('[通知] 数据校验失败：', validation.message);
          throw new Error(validation.message);
        }

        console.log('[通知] 云数据库加载成功，数量：', validation.data.length, '耗时：', costTime, 'ms');
        const notifications = validation.data.map(item => ({
          ...item,
          timeStr: this.formatTime(item.createTime)
        }));
        const unreadCount = notifications.filter(item => !item.read).length;
        console.log('[通知] 未读数量：', unreadCount);

        this.setData({
          notifications: notifications,
          unreadCount: unreadCount,
          loading: false,
          cloudEnabled: true,
          dataSource: 'cloud'
        });
        return;
      } catch (err) {
        console.error('[通知] 云数据库加载失败：', err.message);
        console.log('[通知] 降级使用本地数据');
      }
    } else {
      console.log('[通知] 云数据库不可用，使用本地数据');
    }

    // 使用本地数据
    this.loadLocalNotifications();
  },

  // 加载本地数据
  loadLocalNotifications: function () {
    const localNotifications = app.getLocalNotifications();
    
    // 校验本地数据
    if (!Array.isArray(localNotifications)) {
      console.error('[通知] 本地数据无效');
      this.setData({
        notifications: [],
        unreadCount: 0,
        loading: false,
        cloudEnabled: false,
        dataSource: 'local'
      });
      return;
    }

    const notifications = localNotifications.map(item => ({
      ...item,
      timeStr: this.formatTime(item.createTime)
    }));
    const unreadCount = notifications.filter(item => !item.read).length;
    console.log('[通知] 本地数据加载完成，数量：', notifications.length, '未读：', unreadCount);

    this.setData({
      notifications: notifications,
      unreadCount: unreadCount,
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

  // 点击通知标记为已读
  onTapNotification: async function (e) {
    const { id, index, read } = e.currentTarget.dataset;
    
    // 校验参数
    if (typeof index !== 'number' || index < 0 || index >= this.data.notifications.length) {
      console.error('[通知] 点击事件参数无效，index：', index);
      return;
    }

    console.log('[通知] 点击通知，ID：', id, '已读状态：', read);

    if (read) {
      console.log('[通知] 通知已读，跳过处理');
      return;
    }

    // 更新本地数据
    const notifications = this.data.notifications;
    notifications[index].read = true;
    const unreadCount = Math.max(0, this.data.unreadCount - 1);
    console.log('[通知] 更新已读状态，剩余未读：', unreadCount);

    this.setData({
      notifications: notifications,
      unreadCount: unreadCount
    });

    // 保存已读状态到本地存储
    app.markNotificationRead(id);

    // 如果云数据库可用，尝试更新云端数据
    if (this.data.cloudEnabled && id) {
      try {
        const db = app.getDB();
        if (db) {
          const result = await db.collection(config.collections.notifications).doc(id).update({
            data: {
              read: true,
              readTime: new Date()
            }
          });
          
          const validation = app.validateDBResult(result, 'update');
          if (validation.valid) {
            console.log('[通知] 云端已读状态更新成功');
          } else {
            console.warn('[通知] 云端更新结果异常：', validation.message);
          }
        }
      } catch (err) {
        console.error('[通知] 云端已读状态更新失败：', err.message);
      }
    }
  },

  // 全部标记为已读
  markAllRead: async function () {
    console.log('[通知] 点击全部已读，当前未读数：', this.data.unreadCount);
    
    if (this.data.unreadCount === 0) {
      console.log('[通知] 没有未读通知');
      wx.showToast({
        title: '没有未读通知',
        icon: 'none'
      });
      return;
    }

    const unreadItems = this.data.notifications.filter(item => !item.read);
    const unreadIds = unreadItems.map(item => item._id).filter(id => id);
    
    // 校验
    if (unreadIds.length === 0) {
      console.error('[通知] 未读通知ID列表为空');
      return;
    }

    console.log('[通知] 待标记已读数量：', unreadIds.length);

    // 更新本地数据
    const notifications = this.data.notifications.map(item => ({
      ...item,
      read: true
    }));

    this.setData({
      notifications: notifications,
      unreadCount: 0
    });

    // 保存已读状态到本地存储
    app.markAllNotificationsRead(unreadIds);

    // 如果云数据库可用，尝试更新云端数据
    if (this.data.cloudEnabled) {
      console.log('[通知] 开始批量更新云端已读状态...');
      let successCount = 0;
      let failCount = 0;
      
      try {
        const db = app.getDB();
        if (db) {
          for (const item of unreadItems) {
            if (!item._id) continue;
            try {
              await db.collection(config.collections.notifications).doc(item._id).update({
                data: {
                  read: true,
                  readTime: new Date()
                }
              });
              successCount++;
            } catch (e) {
              failCount++;
            }
          }
          console.log('[通知] 云端批量更新完成，成功：', successCount, '失败：', failCount);
        }
      } catch (err) {
        console.error('[通知] 云端批量更新异常：', err.message);
      }
    }

    wx.showToast({
      title: '已全部标为已读',
      icon: 'success'
    });
  },

  // 清空所有通知
  clearAll: function () {
    console.log('[通知] 点击清空，当前通知数：', this.data.notifications.length);
    
    if (this.data.notifications.length === 0) {
      console.log('[通知] 没有通知可清空');
      wx.showToast({
        title: '没有通知',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有通知吗？',
      success: async (res) => {
        if (res.confirm) {
          console.log('[通知] 用户确认清空');
          const items = [...this.data.notifications];

          // 清空本地数据
          this.setData({
            notifications: [],
            unreadCount: 0
          });

          // 标记通知已被清空（防止切换tab后重新显示）
          app.clearAllNotifications();

          // 如果云数据库可用，尝试删除云端数据
          if (this.data.cloudEnabled) {
            console.log('[通知] 开始删除云端数据...');
            let successCount = 0;
            let failCount = 0;
            
            try {
              const db = app.getDB();
              if (db) {
                for (const item of items) {
                  if (!item._id) continue;
                  try {
                    await db.collection(config.collections.notifications).doc(item._id).remove();
                    successCount++;
                  } catch (e) {
                    failCount++;
                  }
                }
                console.log('[通知] 云端删除完成，成功：', successCount, '失败：', failCount);
              }
            } catch (err) {
              console.error('[通知] 云端删除异常：', err.message);
            }
          }

          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        } else {
          console.log('[通知] 用户取消清空');
        }
      }
    });
  },

  // 下拉刷新
  onPullDownRefresh: async function () {
    console.log('[通知] 触发下拉刷新');
    this.updateCloudStatus();
    
    // 重置清空状态，允许重新加载通知
    app.resetNotificationsCleared();
    
    if (this.data.isLoggedIn) {
      await this.loadNotifications();
    }
    wx.stopPullDownRefresh();
    console.log('[通知] 下拉刷新完成');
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
  }
});
