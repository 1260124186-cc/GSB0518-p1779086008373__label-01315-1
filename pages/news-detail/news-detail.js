const app = getApp()
const config = require('../../config.js')

Page({
  data: {
    pageStatus: 'loading',
    newsId: '',
    newsDetail: null,
    absoluteTime: '',
    relativeTime: '',
    viewsStr: '',
    paragraphs: [],
    errorMessage: ''
  },

  onLoad: function (options) {
    if (!options || !options.id) {
      this.setData({ pageStatus: 'empty' })
      return
    }
    this.setData({ newsId: options.id })
    this.loadNewsDetail(options.id)
  },

  loadNewsDetail: async function (id) {
    this.setData({ pageStatus: 'loading' })

    const db = app.getDB()
    if (db) {
      try {
        const res = await db.collection(config.collections.news).doc(id).get()
        if (res && res.data) {
          const detail = res.data
          this.processDetail(detail)
          this.incrementViews(id)
          return
        }
      } catch (err) {
        if (err.errCode === -1 || (err.message && err.message.indexOf('not exist') !== -1)) {
          this.setData({ pageStatus: 'empty' })
          return
        }
        this.loadLocalDetail(id, true)
        return
      }
    }

    this.loadLocalDetail(id)
  },

  loadLocalDetail: function (id, fromCloudError) {
    const localNews = app.getLocalNews()
    const found = localNews.find(item => item._id === id)

    if (found) {
      this.processDetail(found)
      this.incrementLocalViews(id)
    } else if (fromCloudError) {
      this.setData({
        pageStatus: 'error',
        errorMessage: '网络异常，请稍后重试'
      })
    } else {
      this.setData({ pageStatus: 'empty' })
    }
  },

  processDetail: function (detail) {
    const absoluteTime = this.formatAbsoluteTime(detail.createTime)
    const relativeTime = this.formatRelativeTime(detail.createTime)
    const viewsStr = this.formatViews(detail.views)

    const content = detail.content || ''
    const paragraphs = content.split(/\n+/).filter(p => p.trim() !== '')

    this.setData({
      pageStatus: 'success',
      newsDetail: detail,
      absoluteTime,
      relativeTime,
      viewsStr,
      paragraphs: paragraphs.length > 0 ? paragraphs : [content]
    })
  },

  incrementViews: async function (id) {
    const db = app.getDB()
    if (!db) return

    try {
      await db.collection(config.collections.news).doc(id).update({
        data: {
          views: db.command.inc(1)
        }
      })

      const detail = this.data.newsDetail
      if (detail) {
        detail.views = (detail.views || 0) + 1
        this.setData({
          newsDetail: detail,
          viewsStr: this.formatViews(detail.views)
        })
      }
    } catch (err) {
      console.error('[详情页] 阅读量更新失败：', err.message)
    }
  },

  incrementLocalViews: function (id) {
    const localNews = app.getLocalNews()
    const found = localNews.find(item => item._id === id)
    if (found) {
      found.views = (found.views || 0) + 1
      this.processDetail(found)
    }
  },

  formatAbsoluteTime: function (date) {
    if (!date) return ''
    const d = new Date(date)
    if (isNaN(d.getTime())) return ''
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    return year + '-' + month + '-' + day + ' ' + hour + ':' + minute
  },

  formatRelativeTime: function (date) {
    if (!date) return ''
    const d = new Date(date)
    if (isNaN(d.getTime())) return ''
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
    if (diff < 604800000) return Math.floor(diff / 86400000) + '天前'
    if (diff < 2592000000) return Math.floor(diff / 604800000) + '周前'
    return Math.floor(diff / 2592000000) + '个月前'
  },

  formatViews: function (views) {
    if (typeof views !== 'number' || views < 0) return '0'
    if (views >= 10000) return (views / 10000).toFixed(1) + '万'
    if (views >= 1000) return (views / 1000).toFixed(1) + 'k'
    return views.toString()
  },

  onShareAppMessage: function () {
    const detail = this.data.newsDetail
    return {
      title: detail ? detail.title : '工银e报 - 资讯详情',
      path: '/pages/news-detail/news-detail?id=' + this.data.newsId
    }
  },

  onShareTimeline: function () {
    const detail = this.data.newsDetail
    return {
      title: detail ? detail.title : '工银e报 - 资讯详情',
      query: 'id=' + this.data.newsId
    }
  },

  goBack: function () {
    wx.navigateBack({
      fail: function () {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }
    })
  },

  retry: function () {
    if (this.data.newsId) {
      this.loadNewsDetail(this.data.newsId)
    } else {
      this.setData({ pageStatus: 'empty' })
    }
  }
})
