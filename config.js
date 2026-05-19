/**
 * 小程序配置文件
 * 集中管理云开发环境等配置项
 */

module.exports = {
  // 云开发环境配置
  cloud: {
    // 云环境ID（必填）
    envId: 'cloud1-6gy4ymx634c1d02f',
    // 环境ID格式校验正则（微信云开发环境ID格式）
    envIdPattern: /^[a-zA-Z0-9][-a-zA-Z0-9]{0,62}$/,
    // 是否启用用户追踪
    traceUser: true
  },

  // 数据库集合名称
  collections: {
    news: 'news',
    notifications: 'notifications',
    users: 'users'
  },

  // 分页配置
  pagination: {
    newsLimit: 20,
    notificationLimit: 50
  },

  // 校验云环境ID格式是否有效
  validateEnvId: function(envId) {
    if (!envId || typeof envId !== 'string') {
      return { valid: false, message: '云环境ID不能为空' };
    }
    if (envId.length < 1 || envId.length > 63) {
      return { valid: false, message: '云环境ID长度应为1-63个字符' };
    }
    if (!this.cloud.envIdPattern.test(envId)) {
      return { valid: false, message: '云环境ID格式不正确' };
    }
    return { valid: true, message: '校验通过' };
  }
};
