/**
 * Coze SDK - 智能体调用模块
 * 
 * 本模块提供智能体调用相关功能，包括:
 * - 调用智能体（支持流式响应）
 * - 处理智能体返回数据
 * - 重试机制
 * - 对话历史管理
 * 
 * 版本: 1.0.0
 * 创建日期: 2024-07-11
 */

// 导入配置和OAuth模块
const { AGENT_CONFIG } = require('./config');
const { getAuthHeader } = require('./oauth');

// 环境兼容性检测
const isStreamSupported = () => {
  // 检查是否支持TextDecoder
  const hasTextDecoder = typeof TextDecoder !== 'undefined';
  // 检查是否支持wx.request的enableChunked
  const hasChunkedSupport = typeof wx !== 'undefined' && wx.request && wx.request.prototype && 'enableChunked' in wx.request.prototype;
  
  console.log('[CozeSdk] 环境检测 - TextDecoder:', hasTextDecoder, 'Chunked支持:', hasChunkedSupport);
  
  return hasTextDecoder && hasChunkedSupport;
};

// 初始化解码器（用于处理流式响应）
const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

// 添加一个处理队列变量
let processingQueue = Promise.resolve();

// 对话历史管理
const conversationHistory = new Map(); // 按用户ID存储对话历史
const MAX_HISTORY_LENGTH = 20; // 每个用户最大历史消息数量

/**
 * 添加消息到对话历史
 * 
 * @param {string} userId - 用户ID
 * @param {string} role - 消息角色 ('user' | 'assistant')
 * @param {string} content - 消息内容
 * @param {string} [contentType] - 内容类型，默认为 'text'
 * @param {string} [type] - 消息类型，默认为 'question'（用户）或 'answer'（智能体）
 */
function addMessageToHistory(userId, role, content, contentType = 'text', type = null) {
  if (!userId || !role || !content) {
    console.warn('[CozeSdk] 添加消息到历史记录失败：缺少必要参数');
    return;
  }
  
  // 确保用户历史记录存在
  if (!conversationHistory.has(userId)) {
    conversationHistory.set(userId, []);
  }
  
  const userHistory = conversationHistory.get(userId);
  
  // 根据角色自动设置消息类型
  let messageType = type;
  if (!messageType) {
    messageType = role === 'user' ? 'question' : 'answer';
  }
  
  // 添加新消息，按照官方API格式
  const message = {
    role: role,
    type: messageType,
    content: content,
    content_type: contentType,
    timestamp: Date.now() // 内部使用的时间戳，不会发送给API
  };
  
  userHistory.push(message);
  
  // 限制历史记录长度，保留最新的消息
  if (userHistory.length > MAX_HISTORY_LENGTH) {
    userHistory.splice(0, userHistory.length - MAX_HISTORY_LENGTH);
  }
  
  console.log(`[CozeSdk] 已添加消息到用户 ${userId} 的历史记录，当前历史记录数量: ${userHistory.length}`);
}

/**
 * 获取用户的对话历史
 * 
 * @param {string} userId - 用户ID
 * @returns {Array} 对话历史消息数组
 */
function getConversationHistory(userId) {
  if (!userId) {
    console.warn('[CozeSdk] 获取对话历史失败：缺少用户ID');
    return [];
  }
  
  const history = conversationHistory.get(userId) || [];
  console.log(`[CozeSdk] 获取用户 ${userId} 的对话历史，数量: ${history.length}`);
  return history;
}

/**
 * 清空用户的对话历史
 * 
 * @param {string} userId - 用户ID
 */
function clearConversationHistory(userId) {
  if (!userId) {
    console.warn('[CozeSdk] 清空对话历史失败：缺少用户ID');
    return;
  }
  
  conversationHistory.delete(userId);
  console.log(`[CozeSdk] 已清空用户 ${userId} 的对话历史`);
}

/**
 * 获取所有用户的对话历史统计
 * 
 * @returns {Object} 用户对话历史统计信息
 */
function getConversationHistoryStats() {
  const stats = {};
  for (const [userId, history] of conversationHistory.entries()) {
    stats[userId] = {
      messageCount: history.length,
      lastMessageTime: history.length > 0 ? history[history.length - 1].timestamp : null
    };
  }
  return stats;
}

/**
 * 带重试的异步操作执行
 * 
 * @param {Function} operation - 要执行的异步操作
 * @param {number} maxRetries - 最大重试次数
 * @param {number} baseDelay - 基础延迟(毫秒)
 * @returns {Promise<any>} 操作结果
 */
async function withRetry(operation, maxRetries = AGENT_CONFIG.RETRY.maxRetries, baseDelay = AGENT_CONFIG.RETRY.baseDelay) {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // 尝试执行操作
      return await operation();
    } catch (error) {
      lastError = error;
      
      // 判断是否继续重试
      if (attempt < maxRetries && shouldRetry(error)) {
        // 计算延迟时间(指数退避)
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`[CozeSdk] 操作失败，将在${delay}ms后重试(${attempt + 1}/${maxRetries})，错误:`, error.message);
        
        // 等待后继续
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        // 不继续重试
        break;
      }
    }
  }
  
  // 所有重试都失败了
  throw lastError;
}

/**
 * 判断是否应该重试请求
 * 
 * @param {Error} error - 错误对象
 * @returns {boolean} 是否应该重试
 */
function shouldRetry(error) {
  // 如果重试功能已禁用，直接返回false
  if (!AGENT_CONFIG.RETRY.enabled) return false;
  
  // 检查错误类型
  if (!error) return false;
  
  // 获取状态码(如果有)
  const statusCode = error.statusCode || (error.errMsg && error.errMsg.includes('status code:') 
    ? parseInt(error.errMsg.split('status code:')[1]) 
    : null);
  
  // 根据状态码判断是否重试
  if (statusCode) {
    // 对于这些状态码应该重试
    return statusCode === 429 || statusCode >= 500 || statusCode === 408;
  }
  
  // 对于网络错误应该重试
  return error.errMsg && (
    error.errMsg.includes('timeout') || 
    error.errMsg.includes('断开') || 
    error.errMsg.includes('fail') ||
    error.errMsg.includes('网络') ||
    error.errMsg.includes('network')
  );
}

/**
 * 调用Coze智能体（非流式）
 * 
 * @param {Object} params - 调用参数
 * @param {string} params.bot_id - 智能体ID
 * @param {string} params.user_id - 用户ID
 * @param {string|Object} params.message - 用户消息内容
 * @param {number} [params.timeout] - 超时时间(毫秒)
 * @returns {Promise<Object>} 智能体执行结果
 */

/**
 * 调用Coze智能体（流式响应）
 * 
 * @param {Object} params - 调用参数
 * @param {string} params.bot_id - 智能体ID
 * @param {string} params.user_id - 用户ID
 * @param {string|Object} params.message - 用户消息内容
 * @param {Function} params.onUpdate - 增量内容更新回调函数
 * @param {number} [params.timeout] - 超时时间(毫秒)
 * @returns {Promise<Object>} 包含完整响应内容和跟进问题的对象
 */
async function callAgentStream(params) {
  // 重置处理队列
  processingQueue = Promise.resolve();
  
  // 验证参数
  if (!params || !params.bot_id) {
    throw new Error('缺少必要参数: bot_id');
  }
  
  if (!params.message) {
    throw new Error('缺少必要参数: message');
  }
  
  if (typeof params.onUpdate !== 'function') {
    throw new Error('缺少必要参数: onUpdate回调函数');
  }
  
  // 详细记录请求参数
  console.log('[CozeSdk] 调用智能体(流式)详细信息:', {
    bot_id: params.bot_id,
    user_id: params.user_id || 'default_user',
    message_type: typeof params.message,
    timeout: params.timeout || AGENT_CONFIG.TIMEOUT
  });
  
  // 使用重试机制执行请求
  return withRetry(async () => {
    console.log('[CozeSdk] 调用智能体(流式), ID:', params.bot_id);
    
    // 环境兼容性检查（不再强制要求TextDecoder）
    if (!decoder) {
      console.log('[CozeSdk] 当前环境不支持TextDecoder，将使用兼容模式处理流式响应');
    } else {
      console.log('[CozeSdk] TextDecoder 可用，使用标准模式处理流式响应');
    }
    
    // 获取授权头
    const authHeader = await getAuthHeader();
    console.log('[CozeSdk] 获取到认证头:', JSON.stringify(authHeader));
    
    // 获取对话历史
    const userId = params.user_id || 'default_user';
    const historyMessages = getConversationHistory(userId);
    
    // 准备当前用户消息（不立即添加到历史记录）
    const userMessage = typeof params.message === 'string' ? params.message : JSON.stringify(params.message);
    
    // 发送请求
    return new Promise((resolve, reject) => {
      // 准备请求数据
      const requestData = {
        conversation_id: params.conversation_id,
        bot_id: params.bot_id,
        user_id: userId,
        stream: true,
        //auto_save_history: true,
        additional_messages: [
          // 先添加历史消息（按照官方API格式）
          ...historyMessages.map(msg => ({
            role: msg.role,
            type: msg.type,
            content: msg.content,
            content_type: msg.content_type
          })),
          // 再添加当前用户消息
          {
            role: "user",
            type: "question",
            content: userMessage,
            content_type: "text"
          }
        ]
      };
      
      console.log(`[CozeSdk] 流式请求包含 ${historyMessages.length} 条历史消息`);
      
      console.log('[CozeSdk] 发送流式请求到:', AGENT_CONFIG.API_URL);
      console.log('[CozeSdk] 流式请求数据:', JSON.stringify(requestData));
      
      // 创建请求任务
      const requestTask = wx.request({
        url: AGENT_CONFIG.API_URL,
        method: 'POST',
        header: {
          ...authHeader,
          'Accept': 'text/event-stream'
        },
        data: requestData,
        enableChunked: true, // 启用分块传输
        timeout: params.timeout || AGENT_CONFIG.TIMEOUT,
        success: (res) => {
          console.log('[CozeSdk] 流式请求已发送，等待接收数据...');
          // 流式请求的成功只意味着请求已发送，数据会通过 onChunkReceived 回调接收
        },
        fail: (error) => {
          console.error('[CozeSdk] 智能体流式调用网络错误:', error);
          reject(error);
        },
        complete: () => {
          console.log('[CozeSdk] 流式请求完成');
          // 请求完成时，返回结果
          resolve({
            content: '流式响应完成',
            followUpQuestions: []
          });
        }
      });
      
      console.log('[CozeSdk] 设置onChunkReceived回调...');
      
      // 用于收集完整的回复内容
      let fullResponseContent = '';
      
      // 流式响应的处理器
      const onChunkReceived = (chunk) => {
        console.log('[SDK] 收到数据包:', chunk);
        
        // 使用处理队列确保顺序处理
        processingQueue = processingQueue.then(async () => {
          try {
            if (!chunk) {
              console.log('[SDK] 忽略空数据包');
              return;
            }
            
            const events = extractEventsFromChunk(chunk);
            console.log('[SDK] 解析事件数量:', events.length);
            
            for (const event of events) {
              if (!event || !event.type) continue;
              
              // 处理增量内容更新
              if (event.type === 'conversation.message.delta') {
                const delta = event.content || '';
                if (delta) {
                  console.log('[SDK] 增量内容:', delta);
                  fullResponseContent += delta; // 累积完整内容
                  params.onUpdate(delta);
                }
              } 
              // 处理完整消息
              else if (event.type === 'conversation.message.completed') {
                console.log('[SDK] 消息完成');
                // 这里可以处理任何最终的操作
              }
              // 处理结束标记
              else if (event.type === 'done') {
                console.log('[SDK] 流式响应完成');
                
                // 将当前用户消息添加到对话历史
                addMessageToHistory(userId, 'user', userMessage);
                console.log('[CozeSdk] 已添加用户消息到对话历史');
                
                // 将完整的智能体回复添加到对话历史
                if (fullResponseContent.trim()) {
                  addMessageToHistory(userId, 'assistant', fullResponseContent);
                  console.log('[CozeSdk] 已添加流式回复到对话历史，长度:', fullResponseContent.length);
                }
              }
            }
          } catch (err) {
            console.error('[SDK] 处理数据包错误:', err);
          }
        });
      };
      
      // 设置请求结束时的清理
      requestTask.onChunkReceived(response => {
        try {
          let chunk;
          
          // 兼容性处理：优先使用TextDecoder，降级到直接处理
          if (decoder) {
            // 支持TextDecoder的环境
            chunk = decoder.decode(new Uint8Array(response.data));
          } else {
            // 真机环境：使用兼容的UTF-8解码方式
            if (response.data) {
              // 如果response.data已经是字符串，直接使用
              if (typeof response.data === 'string') {
                chunk = response.data;
              } 
              // 如果是ArrayBuffer或ArrayBufferView，使用兼容的UTF-8解码
              else if (response.data instanceof ArrayBuffer || ArrayBuffer.isView(response.data)) {
                // 使用更兼容的UTF-8解码方式
                chunk = decodeUtf8Compatible(response.data);
              }
              // 其他情况，尝试JSON.stringify
              else {
                chunk = JSON.stringify(response.data);
              }
            } else {
              console.warn('[CozeSdk] 真机环境：响应数据为空或格式不支持');
              return;
            }
          }
          
          if (chunk) {
            onChunkReceived(chunk);
          }
        } catch (error) {
          console.error('[SDK] 处理响应块错误:', error);
          // 真机环境下的错误处理
          if (!decoder) {
            console.log('[CozeSdk] 真机环境：尝试备用数据处理方式');
            try {
              // 备用方案：直接使用response.data
              if (response.data && typeof response.data === 'string') {
                onChunkReceived(response.data);
              }
            } catch (backupError) {
              console.error('[CozeSdk] 备用数据处理也失败:', backupError);
            }
          }
        }
      });
    });
  });
}

/**
 * 解析智能体响应数据
 * 
 * @param {Object} response - 智能体原始响应
 * @returns {Object} 解析后的数据 {success, data, error}
 */
function parseAgentResponse(response) {
  try {
    console.log('[CozeSdk] 开始解析智能体响应, 类型:', typeof response);
    console.log('[CozeSdk] 原始响应数据:', JSON.stringify(response, null, 2));
    
    // 如果没有响应
    if (!response) {
      console.error('[CozeSdk] 响应为空');
      return { success: false, error: '响应数据为空' };
    }
    
    // 检查响应结构，处理不同的响应格式
    let content = '';
    let followUpQuestions = [];
    
    // 方式1: 直接检查response.content
    if (response.content && typeof response.content === 'string') {
      content = response.content;
      console.log('[CozeSdk] 从response.content提取内容:', content);
    }
    // 方式2: 检查response.data.content (嵌套结构)
    else if (response.data && response.data.content && typeof response.data.content === 'string') {
      content = response.data.content;
      console.log('[CozeSdk] 从response.data.content提取内容:', content);
    }
    // 方式3: 检查response.choices (OpenAI格式)
    else if (response.choices && response.choices.length > 0) {
      const choice = response.choices[0];
      if (choice.message && choice.message.content) {
        content = choice.message.content;
        console.log('[CozeSdk] 从response.choices[0].message.content提取内容:', content);
      }
    }
    // 方式4: 检查response.messages (消息数组格式)
    else if (response.messages && response.messages.length > 0) {
      const lastMessage = response.messages[response.messages.length - 1];
      if (lastMessage.content) {
        content = lastMessage.content;
        console.log('[CozeSdk] 从response.messages提取内容:', content);
      }
    }
    // 方式5: 如果response本身就是字符串
    else if (typeof response === 'string') {
      content = response;
      console.log('[CozeSdk] response本身就是字符串内容:', content);
    }
    
    // 提取跟进问题
    if (response.followUpQuestions && Array.isArray(response.followUpQuestions)) {
      followUpQuestions = response.followUpQuestions;
    } else if (response.data && response.data.followUpQuestions && Array.isArray(response.data.followUpQuestions)) {
      followUpQuestions = response.data.followUpQuestions;
    }
    
    console.log('[CozeSdk] 最终提取的内容:', content);
    console.log('[CozeSdk] 最终提取的跟进问题:', followUpQuestions);
    
    // 将响应格式化为统一结构
    return {
      success: true,
      data: {
        content: content,
        followUpQuestions: followUpQuestions
      }
    };
  } catch (error) {
    console.error('[CozeSdk] 解析智能体响应失败:', error);
    return { 
      success: false,
      error: error.message || '解析响应失败'
    };
  }
}

// 提取数据块中的事件
function extractEventsFromChunk(chunk) {
  if (!chunk) return [];
  
  // 处理不同的数据格式
  let events = [];
  
  try {
    // 尝试解析为纯JSON格式
    const jsonData = JSON.parse(chunk);
    events.push(jsonData);
    return events;
  } catch (e) {
    // 不是有效的JSON，可能是SSE格式
    const eventStrings = chunk.split('\n\n').filter(str => str.trim());
    
    for (const eventStr of eventStrings) {
      const lines = eventStr.split('\n');
      if (lines.length < 2) continue;
      
      const eventType = lines[0].replace('event:', '').trim();
      const dataStr = lines[1].replace('data:', '').trim();
      
      try {
        const data = JSON.parse(dataStr);
        // 创建统一格式的事件对象
        events.push({
          type: eventType,
          content: data.content || '',
          role: data.role,
          messageType: data.type
        });
      } catch (e) {
        console.error('[SDK] 无法解析事件数据:', e);
      }
    }
  }
  
  return events;
}

// 兼容的UTF-8解码函数（用于真机环境）
function decodeUtf8Compatible(buffer) {
  try {
    // 方法1：尝试使用TextDecoder（如果可用）
    if (typeof TextDecoder !== 'undefined') {
      const decoder = new TextDecoder('utf-8');
      return decoder.decode(buffer);
    }
    
    // 方法2：使用兼容的UTF-8解码
    const uint8Array = new Uint8Array(buffer);
    let result = '';
    let i = 0;
    
    while (i < uint8Array.length) {
      const byte = uint8Array[i];
      
      // 单字节字符 (0x00-0x7F)
      if (byte < 0x80) {
        result += String.fromCharCode(byte);
        i++;
      }
      // 双字节字符 (0xC0-0xDF)
      else if (byte >= 0xC0 && byte < 0xE0) {
        if (i + 1 < uint8Array.length) {
          const byte2 = uint8Array[i + 1];
          if (byte2 >= 0x80 && byte2 < 0xC0) {
            const codePoint = ((byte & 0x1F) << 6) | (byte2 & 0x3F);
            result += String.fromCodePoint(codePoint);
            i += 2;
          } else {
            // 无效的UTF-8序列，跳过
            result += String.fromCharCode(byte);
            i++;
          }
        } else {
          result += String.fromCharCode(byte);
          i++;
        }
      }
      // 三字节字符 (0xE0-0xEF)
      else if (byte >= 0xE0 && byte < 0xF0) {
        if (i + 2 < uint8Array.length) {
          const byte2 = uint8Array[i + 1];
          const byte3 = uint8Array[i + 2];
          if (byte2 >= 0x80 && byte2 < 0xC0 && byte3 >= 0x80 && byte3 < 0xC0) {
            const codePoint = ((byte & 0x0F) << 12) | ((byte2 & 0x3F) << 6) | (byte3 & 0x3F);
            result += String.fromCodePoint(codePoint);
            i += 3;
          } else {
            // 无效的UTF-8序列，跳过
            result += String.fromCharCode(byte);
            i++;
          }
        } else {
          result += String.fromCharCode(byte);
          i++;
        }
      }
      // 四字节字符 (0xF0-0xF7) - 支持emoji等特殊字符
      else if (byte >= 0xF0 && byte < 0xF8) {
        if (i + 3 < uint8Array.length) {
          const byte2 = uint8Array[i + 1];
          const byte3 = uint8Array[i + 2];
          const byte4 = uint8Array[i + 3];
          if (byte2 >= 0x80 && byte2 < 0xC0 && 
              byte3 >= 0x80 && byte3 < 0xC0 && 
              byte4 >= 0x80 && byte4 < 0xC0) {
            const codePoint = ((byte & 0x07) << 18) | ((byte2 & 0x3F) << 12) | ((byte3 & 0x3F) << 6) | (byte4 & 0x3F);
            result += String.fromCodePoint(codePoint);
            i += 4;
          } else {
            // 无效的UTF-8序列，跳过
            result += String.fromCharCode(byte);
            i++;
          }
        } else {
          result += String.fromCharCode(byte);
          i++;
        }
      }
      // 其他情况，按单字节处理
      else {
        result += String.fromCharCode(byte);
        i++;
      }
    }
    
    return result;
  } catch (error) {
    console.error('[CozeSdk] UTF-8解码失败，使用备用方案:', error);
    
    // 备用方案：尝试简单的字符转换
    try {
      const uint8Array = new Uint8Array(buffer);
      return String.fromCharCode.apply(null, uint8Array);
    } catch (backupError) {
      console.error('[CozeSdk] 备用解码方案也失败:', backupError);
      return '';
    }
  }
}

// 导出模块接口
module.exports = {
  callAgentStream,
  parseAgentResponse,
  // 对话历史管理函数
  addMessageToHistory,
  getConversationHistory,
  clearConversationHistory,
  getConversationHistoryStats
}; 