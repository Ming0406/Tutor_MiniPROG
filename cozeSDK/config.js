/**
 * Coze SDK配置文件
 * 
 * 用户只需在本文件中配置相关参数，无需修改SDK其他文件
 * 
 * 版本: 1.0.0
 * 创建日期: 2024-07-11
 */

//===================================================
// 用户需要配置的部分 - 请替换以下值为您自己的配置
//===================================================

// 微信云开发环境ID(必填)
// 用于调用云函数，生成JWT令牌
const CLOUD_ENV_ID = "cloud1-3g0vghodb78d450c"; // 例如: "test-xyz123"

// 应用认证配置(必填)
const APP_CONFIG = {
  // Coze OAuth应用ID(必填)
  APP_ID: "1124416298972", // 例如: "31000000002"
  
  // 公钥指纹，用于JWT header的kid字段(必填)
  KID: "Dv6AxY6OQJ_QBNxUYPue1orpGESAQt6dU5qpjCSMshI", // 例如: "gdehvaDegW...."
  
  // 私钥存储地址(必填)
  // 请直接将私钥文件private_key.pem存放到cozeSDK文件夹下，这样下方url不用更换
  PRIVATE_KEY_URL: "cozeSDK/private_key.pem",

  // 私钥缓存配置
  PRIVATE_KEY_CACHE: {}
};

// 智能体配置(必填)
// 可配置多个智能体，通过ID区分
const AGENT_IDS = {
  // 主要智能体ID(必填)，用于默认调用
  MAIN_AGENT: "7618826631108575238", // 例如: "7489625747213598349"
  
  // 其他智能体，可根据需要添加更多
  // ANOTHER_AGENT: "另一个智能体ID",
};

//===================================================
// 高级配置 - 一般情况下不需要修改
//===================================================

// OAuth相关配置
const OAUTH_CONFIG = {
  // OAuth token获取地址
  TOKEN_URL: "https://api.coze.cn/api/permission/oauth2/token",
  
  // 权限范围
  SCOPE: "workflowapi",
  
  // JWT令牌有效期(秒)
  JWT_EXPIRES: 300, // 根据官方建议，设置为5分钟
  
  // 云函数名称(用于生成JWT)
  CLOUD_FUNCTION: "generateJWT",
  
  // Token缓存配置
  TOKEN_CACHE: {
    token: null,
    expiresAt: 0,
    refreshThreshold: 60 * 1000 // 过期前1分钟刷新
  }
};

// 智能体API配置
const AGENT_CONFIG = {
  // 智能体API调用地址
  API_URL: "https://api.coze.cn/v3/chat",
  
  // 默认请求超时时间(毫秒)
  TIMEOUT: 60000,
  
  // 默认用户ID
  DEFAULT_USER_ID: "default_user",
  
  // 重试配置
  RETRY: {
    enabled: true,
    maxRetries: 2,
    baseDelay: 1000
  }
};

module.exports = {
  CLOUD_ENV_ID,
  APP_CONFIG,
  OAUTH_CONFIG,
  AGENT_IDS,
  AGENT_CONFIG
}; 