// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()

  console.log('[testCloud] 云函数被调用')
  console.log('[testCloud] 调用参数:', event)
  console.log('[testCloud] 用户openid:', wxContext.OPENID)

  return {
    success: true,
    message: '云函数调用成功！',
    data: {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID || null,
      env: wxContext.ENV,
      timestamp: new Date().toISOString(),
      receivedParams: event
    }
  }
}
