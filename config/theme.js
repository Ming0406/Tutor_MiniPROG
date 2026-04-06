/**
 * 简单主题配置文件
 * 用户可以直接修改这个文件来更换UI主题
 */

module.exports = {
  // 智能体基本信息
  agent: {
    name: 'AMT',           // 智能体名称
    avatar: '/images/photo.JPEG',  // 头像图片路径（使用绝对路径）
    subtitle: '你的知识图引'      // 副标题
  },
  
  // 智能体默认回复配置
  messages: {
    // 启动后的欢迎语（页面加载后立即显示，不依赖SDK配置）
    welcome: '尽管问，我会把知识点从书上帮你梳理出来。',
    
    // 思考中的提示语
    thinking: '🤔 嗯...让我看看',
    
    // 错误提示语（{error}会被实际错误信息替换）
    error: '❌ 抱歉，发生了错误：\n\n{error}\n\n请稍后重试或检查网络连接。',
    
    // 网络错误提示语
    networkError: '❌ 网络连接异常：\n\n请检查网络连接，稍后重试。',
    
    // 配置错误提示语
    configError: '❌ 配置错误，无法使用智能体功能。\n\n请检查SDK配置或联系管理员。',
    
    // 空输入提示语
    emptyInput: '请输入您的问题，我会尽力帮助您！',
    
    // 输入过长提示语
    inputTooLong: '输入内容过长，请控制在500字以内。',
    
    // 智能体忙碌提示语
    busy: '🔄 我正在处理其他请求，请稍等片刻...',
    
    // 智能体离线提示语
    offline: '😴 我暂时离线了，请稍后再试...'
  },
  
  // 头部区域样式
  header: {
    background: 'linear-gradient(180deg, rgb(240, 238, 233) 0%, rgb(255, 255, 255) 100%)',  // 头部背景渐变（180deg:从上到下 90deg:从左到右）
    nameColor: 'rgb(0, 0, 0)',          // 智能体名称颜色
    subtitleColor: 'rgb(117, 111, 107)',      // 副标题颜色
    borderColor: 'rgb(255, 255, 255)',        // 头部边框颜色
    avatarBackground: 'rgb(255, 255, 255)',   // 头像背景色
    avatarTextColor: 'rgb(139, 92, 246)'     // 头像文字颜色
  },
  
  // 聊天气泡样式
  chatBubbles: {
    user: {
      background: 'rgb(202, 211, 193)',       // 用户消息背景色
      textColor: 'rgb(0, 0, 0)',              // 用户消息文字颜色
      borderColor: 'rgb(202, 211, 193)'       // 用户消息边框颜色
    },
    assistant: {
      background: 'rgb(211, 228, 241)',       // AI助手消息背景色
      textColor: 'rgb(0, 0, 0)',        // AI助手消息文字颜色
      borderColor: 'rgb(211, 228, 241)'       // AI助手消息边框颜色
    }
  },
  
  // 页面整体样式
  page: {
    background: 'linear-gradient(135deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)',  // 页面背景渐变
    chatBackground: 'rgb(255, 255, 255)'      // 聊天区域背景色
  },
  
  // 输入区域样式
  input: {
    areaBackground: 'rgb(255, 255, 255)',     // 输入区域背景色
    areaBorderColor: 'rgb(255, 255, 255)',    // 输入区域边框颜色
    inputBackground: 'rgb(255, 255, 255)',    // 输入框背景色
    inputBorderColor: 'rgb(202, 211, 193)'    // 输入框边框颜色
  }
};
