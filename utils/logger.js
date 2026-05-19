/**
 * 日志工具类
 * 统一管理日志输出，便于问题定位和调试
 */

const LOG_LEVEL = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

// 当前日志级别，可根据环境调整
const CURRENT_LEVEL = LOG_LEVEL.DEBUG;

// 是否启用日志（生产环境可关闭）
const ENABLE_LOG = true;

/**
 * 格式化时间
 */
function formatTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${ms}`;
}

/**
 * 输出日志
 */
function log(level, module, message, data) {
  if (!ENABLE_LOG || level < CURRENT_LEVEL) return;

  const time = formatTime();
  const prefix = `[${time}][${module}]`;
  
  switch (level) {
    case LOG_LEVEL.DEBUG:
      if (data !== undefined) {
        console.log(`${prefix} ${message}`, data);
      } else {
        console.log(`${prefix} ${message}`);
      }
      break;
    case LOG_LEVEL.INFO:
      if (data !== undefined) {
        console.info(`${prefix} ${message}`, data);
      } else {
        console.info(`${prefix} ${message}`);
      }
      break;
    case LOG_LEVEL.WARN:
      if (data !== undefined) {
        console.warn(`${prefix} ${message}`, data);
      } else {
        console.warn(`${prefix} ${message}`);
      }
      break;
    case LOG_LEVEL.ERROR:
      if (data !== undefined) {
        console.error(`${prefix} ${message}`, data);
      } else {
        console.error(`${prefix} ${message}`);
      }
      break;
  }
}

module.exports = {
  /**
   * 调试日志
   * @param {string} module - 模块名称
   * @param {string} message - 日志信息
   * @param {any} data - 附加数据（可选）
   */
  debug: function(module, message, data) {
    log(LOG_LEVEL.DEBUG, module, message, data);
  },

  /**
   * 信息日志
   * @param {string} module - 模块名称
   * @param {string} message - 日志信息
   * @param {any} data - 附加数据（可选）
   */
  info: function(module, message, data) {
    log(LOG_LEVEL.INFO, module, message, data);
  },

  /**
   * 警告日志
   * @param {string} module - 模块名称
   * @param {string} message - 日志信息
   * @param {any} data - 附加数据（可选）
   */
  warn: function(module, message, data) {
    log(LOG_LEVEL.WARN, module, message, data);
  },

  /**
   * 错误日志
   * @param {string} module - 模块名称
   * @param {string} message - 日志信息
   * @param {any} data - 附加数据（可选）
   */
  error: function(module, message, data) {
    log(LOG_LEVEL.ERROR, module, message, data);
  },

  /**
   * 页面生命周期日志
   * @param {string} page - 页面名称
   * @param {string} lifecycle - 生命周期名称
   */
  lifecycle: function(page, lifecycle) {
    log(LOG_LEVEL.DEBUG, page, `生命周期: ${lifecycle}`);
  },

  /**
   * 用户操作日志
   * @param {string} module - 模块名称
   * @param {string} action - 操作名称
   * @param {any} data - 操作数据（可选）
   */
  action: function(module, action, data) {
    log(LOG_LEVEL.INFO, module, `用户操作: ${action}`, data);
  },

  /**
   * 网络请求日志
   * @param {string} module - 模块名称
   * @param {string} api - 接口名称
   * @param {boolean} success - 是否成功
   * @param {any} data - 响应数据或错误信息
   */
  request: function(module, api, success, data) {
    if (success) {
      log(LOG_LEVEL.DEBUG, module, `请求成功: ${api}`, data);
    } else {
      log(LOG_LEVEL.ERROR, module, `请求失败: ${api}`, data);
    }
  }
};
