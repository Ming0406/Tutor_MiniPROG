/**
 * Coze SDK - 主入口
 * 
 * 一个用于与Coze API交互的轻量级SDK
 * 提供OAuth认证和智能体调用功能
 * 
 * 版本: 1.0.0
 * 创建日期: 2024-07-11
 */

// 导入所有模块
const config = require('./config');
const oauth = require('./oauth');
const agent = require('./agent');

// 对话ID管理
const conversationIdMap = new Map(); // 用户ID -> 对话ID 的映射

/**
 * 获取或生成用户的对话ID
 * 
 * @param {string} userId - 用户ID
 * @returns {string} 对话ID
 */
function getConversationId(userId) {
  if (!conversationIdMap.has(userId)) {
    // 为每个用户生成唯一的对话ID
    const conversationId = `conv_${userId}_${Date.now()}`;
    conversationIdMap.set(userId, conversationId);
    console.log(`[CozeSdk] 为用户 ${userId} 生成新的对话ID: ${conversationId}`);
  }
  return conversationIdMap.get(userId);
}

/**
 * 初始化SDK
 * 自动使用config.js中的配置初始化
 * 
 * @returns {Object} SDK实例
 */
function initialize() {
  try {
    console.log('[CozeSdk] 开始初始化SDK...');
    
    // 检查必要配置
    if (!config.APP_CONFIG.APP_ID) {
      console.error('[CozeSdk] 错误: 未配置APP_ID，请检查config.js中的APP_CONFIG配置项');
    }
    
    if (!config.APP_CONFIG.KID) {
      console.error('[CozeSdk] 错误: 未配置KID (公钥指纹)，请检查config.js中的APP_CONFIG配置项');
    }
    
    if (!config.APP_CONFIG.PRIVATE_KEY_URL) {
      console.error('[CozeSdk] 错误: 未配置PRIVATE_KEY_URL，请检查config.js中的APP_CONFIG配置项');
    }
    
    if (!config.AGENT_IDS.MAIN_AGENT) {
      console.error('[CozeSdk] 错误: 未配置主智能体ID，请在config.js中设置AGENT_IDS.MAIN_AGENT');
    }
    
    // 初始化缓存对象
    if (!config.APP_CONFIG.PRIVATE_KEY_CACHE) {
      config.APP_CONFIG.PRIVATE_KEY_CACHE = {};
      console.log('[CozeSdk] 初始化PRIVATE_KEY_CACHE');
    }
    
    if (!config.OAUTH_CONFIG.TOKEN_CACHE) {
      config.OAUTH_CONFIG.TOKEN_CACHE = {
        token: null,
        expiresAt: 0,
        refreshThreshold: 5 * 60 * 1000
      };
      console.log('[CozeSdk] 初始化TOKEN_CACHE');
    }
    
    // 初始化微信云环境
    if (wx && wx.cloud) {
      try {
        // 检查云环境ID是否已配置
        if (!config.CLOUD_ENV_ID) {
          console.error('[CozeSdk] 错误: 未配置云环境ID (CLOUD_ENV_ID)，请检查config.js');
          throw new Error('未配置云环境ID');
        }
        
        wx.cloud.init({
          env: config.CLOUD_ENV_ID,
          traceUser: true
        });
        console.log('[CozeSdk] 云环境初始化成功:', config.CLOUD_ENV_ID);
      } catch (error) {
        console.error('[CozeSdk] 云环境初始化失败:', error);
      }
    } else {
      console.error('[CozeSdk] 错误: wx.cloud不可用，请确保在微信小程序环境中运行，并且已开通云开发功能');
    }
    
    console.log('[CozeSdk] SDK初始化完成，配置:', {
      appId: config.APP_CONFIG.APP_ID,
      kid: config.APP_CONFIG.KID ? `${config.APP_CONFIG.KID.substring(0, 8)}...` : '未配置',
      cloudEnvId: config.CLOUD_ENV_ID || '未配置',
      privateKeyUrl: config.APP_CONFIG.PRIVATE_KEY_URL ? '已配置' : '未配置',
      mainAgentId: config.AGENT_IDS.MAIN_AGENT || '未配置'
    });
    
    return CozeSdk;
  } catch (error) {
    console.error('[CozeSdk] SDK初始化异常:', error);
    return CozeSdk; // 仍然返回SDK对象，让用户可以继续使用
  }
}

/**
 * 调用智能体（非流式）
 * 
 * @param {Object|string} options - 调用选项或输入内容
 * @param {string} [options.botId] - 要调用的智能体ID，默认使用MAIN_AGENT
 * @param {string} [options.userId] - 用户ID，默认使用随机生成的ID
 * @param {string|Object} [options.message] - 用户消息
 * @param {number} [options.timeout] - 超时时间(毫秒)
 * @returns {Promise<Object>} 智能体调用结果 {success, data, error}
 * 
 * @example
 * // 简单调用(使用默认智能体)
 * const result = await CozeSdk.callAgent("你好");
 * 
 * // 使用对象参数调用(使用默认智能体)
 * const result = await CozeSdk.callAgent({
 *   message: "你好"
 * });
 * 
 * // 完整参数调用(指定智能体)
 * const result = await CozeSdk.callAgent({
 *   botId: "EJjK2JYp82yRUmF0OORhDw",
 *   userId: "user123",
 *   message: "你好"
 * });
 */
async function callAgent(options) {
  try {
    let params = {};
    
    // 检查是否配置了主智能体ID
    if (!config.AGENT_IDS.MAIN_AGENT && (typeof options === 'string' || !options.botId)) {
      throw new Error('未配置主智能体ID (MAIN_AGENT)，请在config.js中设置AGENT_IDS.MAIN_AGENT或在调用时指定botId');
    }
    
    // 字符串参数视为消息内容
    if (typeof options === 'string') {
      params = {
        bot_id: config.AGENT_IDS.MAIN_AGENT,
        user_id: config.AGENT_CONFIG.DEFAULT_USER_ID,
        message: options,
        conversation_id: getConversationId(config.AGENT_CONFIG.DEFAULT_USER_ID) // 获取或生成对话ID
      };
      
      console.log('[CozeSdk] 调用智能体(字符串输入):', config.AGENT_IDS.MAIN_AGENT);
    } 
    // 对象参数需要进一步处理
    else if (typeof options === 'object' && options !== null) {
      params = {
        bot_id: options.botId || config.AGENT_IDS.MAIN_AGENT,
        user_id: options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID,
        message: options.message || '',
        timeout: options.timeout || config.AGENT_CONFIG.TIMEOUT,
        conversation_id: options.conversationId || getConversationId(options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID) // 获取或生成对话ID
      };
      
      console.log('[CozeSdk] 调用智能体(对象输入):', params.bot_id);
    } 
    // 无效参数
    else {
      throw new Error('参数无效: 必须是字符串或对象');
    }
    
    // 调用智能体
    const result = await agent.callAgent(params);
    
    // 直接返回结果，因为agent.callAgent已经解析过了
    return result;
  } catch (error) {
    console.error('[CozeSdk] 智能体调用失败:', error);
    return {
      success: false,
      error: error.message || '未知错误'
    };
  }
}

/**
 * 调用智能体（流式响应）
 * 
 * @param {Object|string} options - 调用选项或输入内容
 * @param {string} [options.botId] - 要调用的智能体ID，默认使用MAIN_AGENT
 * @param {string} [options.userId] - 用户ID，默认使用随机生成的ID
 * @param {string|Object} [options.message] - 用户消息
 * @param {Function} options.onUpdate - 增量内容更新回调函数
 * @param {number} [options.timeout] - 超时时间(毫秒)
 * @returns {Promise<Object>} 智能体调用结果 {success, data, error}
 * 
 * @example
 * // 简单调用(使用默认智能体)
 * const result = await CozeSdk.callAgentStream("你好", (chunk) => {
 *   console.log('收到内容:', chunk);
 * });
 * 
 * // 使用对象参数调用
 * const result = await CozeSdk.callAgentStream({
 *   botId: "EJjK2JYp82yRUmF0OORhDw",
 *   message: "你好",
 *   onUpdate: (chunk) => {
 *     console.log('收到内容:', chunk);
 *   }
 * });
 */
async function callAgentStream(options, onUpdate) {
  try {
    let params = {};
    
    // 检查是否配置了主智能体ID
    if (!config.AGENT_IDS.MAIN_AGENT && (typeof options === 'string' || !options.botId)) {
      throw new Error('未配置主智能体ID (MAIN_AGENT)，请在config.js中设置AGENT_IDS.MAIN_AGENT或在调用时指定botId');
    }
    
    // 字符串参数 + 回调函数
    if (typeof options === 'string' && typeof onUpdate === 'function') {
      params = {
        bot_id: config.AGENT_IDS.MAIN_AGENT,
        user_id: config.AGENT_CONFIG.DEFAULT_USER_ID,
        message: options,
        onUpdate: onUpdate,
        conversation_id: getConversationId(config.AGENT_CONFIG.DEFAULT_USER_ID) // 获取或生成对话ID
      };
      
      console.log('[CozeSdk] 调用智能体流式(字符串输入):', config.AGENT_IDS.MAIN_AGENT);
    } 
    // 对象参数
    else if (typeof options === 'object' && options !== null) {
      // 如果onUpdate在对象中
      if (typeof options.onUpdate === 'function') {
        params = {
          bot_id: options.botId || config.AGENT_IDS.MAIN_AGENT,
          user_id: options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID,
          message: options.message || '',
          onUpdate: options.onUpdate,
          timeout: options.timeout || config.AGENT_CONFIG.TIMEOUT,
          conversation_id: options.conversationId || getConversationId(options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID) // 获取或生成对话ID
        };
      } 
      // 如果onUpdate作为第二个参数传入
      else if (typeof onUpdate === 'function') {
        params = {
          bot_id: options.botId || config.AGENT_IDS.MAIN_AGENT,
          user_id: options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID,
          message: options.message || '',
          onUpdate: onUpdate,
          timeout: options.timeout || config.AGENT_CONFIG.TIMEOUT,
          conversation_id: options.conversationId || getConversationId(options.userId || config.AGENT_CONFIG.DEFAULT_USER_ID) // 获取或生成对话ID
        };
      } 
      // 缺少回调函数
      else {
        throw new Error('缺少必要参数: onUpdate回调函数');
      }
      
      console.log('[CozeSdk] 调用智能体流式(对象输入):', params.bot_id);
    } 
    // 无效参数
    else {
      throw new Error('参数无效: 必须是字符串+回调函数，或包含onUpdate回调的对象');
    }
    
    // 调用智能体
    const result = await agent.callAgentStream(params);
    
    // 解析处理响应
    return agent.parseAgentResponse(result);
  } catch (error) {
    console.error('[CozeSdk] 智能体流式调用失败:', error);
    return {
      success: false,
      error: error.message || '未知错误'
    };
  }
}

/**
 * 验证SDK配置
 * 测试是否可以成功获取Access Token
 * 
 * @returns {Promise<Object>} 验证结果 {success, message, error}
 */
async function validateConfig() {
  try {
    console.log('[CozeSdk] 开始验证SDK配置...');
    
    // 1. 检查基础配置
    if (!config.APP_CONFIG.APP_ID) throw new Error('未配置APP_ID');
    if (!config.APP_CONFIG.KID) throw new Error('未配置KID');
    if (!config.APP_CONFIG.PRIVATE_KEY_URL) throw new Error('未配置PRIVATE_KEY_URL');
    if (!config.AGENT_IDS.MAIN_AGENT) throw new Error('未配置主智能体ID (MAIN_AGENT)');
    
    console.log('[CozeSdk] 基础配置验证通过');
    
    // 2. 检查智能体配置
    console.log('[CozeSdk] 主智能体配置:', {
      botId: config.AGENT_IDS.MAIN_AGENT
    });
    
    // 3. 尝试获取私钥
    const privateKey = await oauth.fetchPrivateKey();
    console.log('[CozeSdk] 私钥获取成功，长度:', privateKey.length);
    
    // 4. 尝试生成JWT
    const jwt = await oauth.generateJWT();
    console.log('[CozeSdk] JWT生成成功，长度:', jwt.length);
    
    // 5. 尝试获取Access Token
    const token = await oauth.getAuthToken();
    console.log('[CozeSdk] Access Token获取成功，长度:', token.length);
    
    return {
      success: true,
      message: '配置验证成功，SDK可以正常使用'
    };
  } catch (error) {
    console.error('[CozeSdk] 配置验证失败:', error);
    return {
      success: false,
      error: error.message || '未知错误'
    };
  }
}

// 创建SDK对象
const CozeSdk = {
  // 公开接口 - 用户可以直接调用
  initialize,
  callAgent,
  callAgentStream,
  validateConfig,
  
  // 配置访问 - 只读
  get config() {
    return { ...config };
  },
  
  // 内部模块 - 高级用户使用
  _internal: {
    oauth,
    agent
  }
};

// 导出SDK
module.exports = CozeSdk; 