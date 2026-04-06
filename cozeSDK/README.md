# Coze SDK - 智能体流式调用SDK

本模块提供基于OAuth鉴权的智能体流式调用功能，包括:
- 智能体流式调用（实时响应）
- 自动对话历史管理
- OAuth鉴权集成
- 重试机制
- 错误处理

## 🚀 快速开始

### 1. 复制SDK到新项目
```bash
# 将整个 cozeSDK 文件夹复制到你的微信小程序项目中
cp -r cozeSDK/ your-project/
```

### 2. 配置OAuth参数
在 `cozeSDK/config.js` 中配置你的Coze应用信息：
```javascript
module.exports = {
  // Coze应用配置
  COZE_APP: {
    APP_ID: 'your_app_id',           // 你的Coze应用ID
    APP_SECRET: 'your_app_secret',   // 你的Coze应用密钥
    MAIN_AGENT: 'your_bot_id'        // 默认智能体ID
  },
  
  // API配置
  AGENT_CONFIG: {
    API_URL: 'https://www.coze.cn/open_api/v3/conversation',
    TIMEOUT: 30000,
    RETRY: {
      enabled: true,
      maxRetries: 3,
      baseDelay: 1000
    }
  }
};
```

### 3. 在页面中使用
```javascript
// 导入SDK
const CozeSdk = require('../../cozeSDK/index');

Page({
  data: {
    responseContent: '',
    isLoading: false,
    isStreaming: false
  },

  onLoad() {
    // 初始化SDK
    CozeSdk.initialize();
  },

  async onSendMessage() {
    const userMessage = '你好，请介绍一下你自己';
    
    this.setData({ isLoading: true, responseContent: '' });
    
    try {
      const result = await CozeSdk.callAgentStream({
        message: userMessage,
        userId: 'user_123', // 用户唯一标识
        onUpdate: (delta) => {
          // 实时更新UI显示
          this.setData({
            responseContent: this.data.responseContent + delta
          });
        }
      });
      
      console.log('调用完成:', result);
    } catch (error) {
      console.error('调用失败:', error);
    } finally {
      this.setData({ isLoading: false, isStreaming: false });
    }
  }
});
```

## 📚 主要功能

### 1. 智能体流式调用
- `callAgentStream(params)` - 流式调用，支持实时内容更新

### 2. 自动对话历史管理 ✨
- 自动记录用户消息和智能体回复
- 每次调用自动包含历史对话内容
- 支持多用户独立对话历史

### 3. OAuth鉴权
- 自动处理Access Token获取和刷新
- 支持Token过期自动重试

## 🔧 API 参考

### callAgentStream(params)

流式调用智能体，支持实时内容更新。

**参数:**
```javascript
{
  bot_id: string,           // 智能体ID（可选，默认使用config中的MAIN_AGENT）
  user_id: string,          // 用户唯一标识
  message: string,          // 用户消息内容
  onUpdate: Function,       // 增量内容更新回调函数
  timeout?: number          // 超时时间（毫秒，可选）
}
```

**返回值:**
```javascript
Promise<{
  success: boolean,
  data: {
    content: string,
    followUpQuestions: Array<string>
  }
}>
```

**使用示例:**
```javascript
const response = await CozeSdk.callAgentStream({
  message: '请帮我写一首诗',
  userId: 'user_123',
  onUpdate: (delta) => {
    // delta: 增量内容片段
    console.log('收到内容:', delta);
    // 实时更新UI
    this.updateUI(delta);
  }
});

if (response.success) {
  console.log('完整回复:', response.data.content);
  console.log('跟进问题:', response.data.followUpQuestions);
}
```

## 💬 对话历史管理

### 自动管理特性
- ✅ 用户发送消息时自动添加到历史记录
- ✅ 智能体回复时自动添加到历史记录
- ✅ 每次调用智能体时自动包含历史对话内容
- ✅ 支持对话上下文连续性

### 手动管理函数
```javascript
const { 
  addMessageToHistory, 
  getConversationHistory, 
  clearConversationHistory,
  getConversationHistoryStats 
} = require('./cozeSDK/agent');

// 手动添加消息到历史记录
addMessageToHistory('user123', 'user', '我喜欢吃苹果');
addMessageToHistory('user123', 'assistant', '苹果是很健康的水果！');

// 获取对话历史
const history = getConversationHistory('user123');

// 清空对话历史
clearConversationHistory('user123');

// 查看统计信息
const stats = getConversationHistoryStats();
```

### 历史消息结构
```javascript
{
  role: 'user' | 'assistant',    // 消息角色
  type: 'question' | 'answer',   // 消息类型
  content: '消息内容',           // 消息内容
  content_type: 'text',          // 内容类型
  timestamp: 1703123456789       // 时间戳（内部使用）
}
```

## 🎯 完整集成示例

### 1. 聊天界面实现
```javascript
Page({
  data: {
    inputContent: '',
    responseContent: '',
    isLoading: false,
    isStreaming: false,
    conversationHistory: [],
    currentUserId: ''
  },

  onLoad() {
    CozeSdk.initialize();
    this.setData({
      currentUserId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    });
  },

  async onSendMessage() {
    const userMessage = this.data.inputContent.trim();
    if (!userMessage) return;

    this.setData({
      isLoading: true,
      responseContent: '',
      inputContent: ''
    });

    try {
      const result = await CozeSdk.callAgentStream({
        message: userMessage,
        userId: this.data.currentUserId,
        onUpdate: (delta) => {
          if (this.data.responseContent === '') {
            this.setData({ 
              responseContent: delta,
              isStreaming: true
            });
          } else {
            this.setData({
              responseContent: this.data.responseContent + delta
            });
          }
        }
      });

      if (result.success) {
        // 更新对话历史
        this.updateConversationHistory(userMessage, this.data.responseContent);
      }
    } catch (error) {
      this.setData({
        responseContent: `错误: ${error.message}`
      });
    } finally {
      this.setData({
        isLoading: false,
        isStreaming: false
      });
    }
  },

  updateConversationHistory(userMessage, assistantResponse) {
    const newHistory = [...this.data.conversationHistory];
    newHistory.push(
      { role: 'user', content: userMessage, time: new Date().toLocaleTimeString() },
      { role: 'assistant', content: assistantResponse, time: new Date().toLocaleTimeString() }
    );
    
    if (newHistory.length > 10) {
      newHistory.splice(0, newHistory.length - 10);
    }
    
    this.setData({ conversationHistory: newHistory });
  }
});
```

### 2. WXML模板
```xml
<view class="chat-container">
  <!-- 对话历史 -->
  <scroll-view class="conversation-history" scroll-y="true">
    <view wx:for="{{conversationHistory}}" wx:key="index" 
          class="history-item {{item.role}}">
      <view class="message-header">
        <text class="role-label">{{item.role === 'user' ? '我' : '智能助手'}}</text>
        <text class="message-time">{{item.time}}</text>
      </view>
      <view class="message-content">{{item.content}}</view>
    </view>
  </scroll-view>

  <!-- 当前回复 -->
  <view wx:if="{{responseContent}}" class="current-response">
    <view class="response-header">
      <text class="role-label">智能助手</text>
      <text wx:if="{{isStreaming}}" class="streaming-indicator">正在输入...</text>
    </view>
    <view class="response-content">{{responseContent}}</view>
  </view>

  <!-- 输入区域 -->
  <view class="input-area">
    <input class="message-input" 
           placeholder="请输入您的问题..." 
           value="{{inputContent}}"
           bindinput="onInputChange" />
    <button class="send-btn" 
            bindtap="onSendMessage" 
            disabled="{{isLoading}}">
      {{isLoading ? '发送中...' : '发送'}}
    </button>
  </view>
</view>
```

## ⚠️ 注意事项

1. **用户ID一致性**: 确保同一用户始终使用相同的 `user_id`
2. **内存管理**: 历史记录存储在内存中，小程序重启后会清空
3. **性能考虑**: 历史消息会随每个请求发送，建议控制历史记录长度
4. **隐私保护**: 历史记录包含用户对话内容，注意数据安全
5. **OAuth配置**: 确保在Coze开发者平台正确配置了应用信息

## 🔄 版本历史

- **v1.0.0** - 基础功能：智能体调用、重试机制
- **v1.1.0** - 新增：对话历史管理功能
- **v2.0.0** - 重构：专注流式调用，移除非流式支持，优化OAuth集成

## 📞 技术支持

如果在使用过程中遇到问题，请检查：
1. OAuth配置是否正确
2. 网络连接是否正常
3. 控制台是否有错误信息
4. 智能体ID是否正确 