// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, category } = event

  console.log('[getNews] 获取资讯列表')
  console.log('[getNews] 参数: page=%d, pageSize=%d, category=%s', page, pageSize, category || '全部')

  try {
    // 构建查询条件
    let query = db.collection('news')

    if (category && category !== '全部') {
      query = query.where({ category })
    }

    // 获取总数
    const countResult = await query.count()
    const total = countResult.total

    // 分页查询
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()

    console.log('[getNews] 查询成功，返回 %d 条数据，总计 %d 条', result.data.length, total)

    return {
      success: true,
      data: {
        list: result.data,
        total,
        page,
        pageSize,
        hasMore: skip + result.data.length < total
      }
    }
  } catch (err) {
    console.error('[getNews] 查询失败:', err)
    return {
      success: false,
      message: err.message || '获取资讯失败',
      error: err
    }
  }
}
