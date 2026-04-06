/**
 * Coze SDK - OAuth认证模块
 * 
 * 本模块提供OAuth认证相关功能，包括:
 * - 获取私钥
 * - 生成JWT令牌
 * - 获取Access Token
 * 
 * 版本: 1.0.0
 * 创建日期: 2024-07-11
 */

// 导入配置
const { APP_CONFIG, OAUTH_CONFIG } = require('./config');

/**
 * 获取私钥内容
 * 支持从本地文件获取或直接使用配置中的内容
 * 
 * @returns {Promise<string>} 私钥内容
 */
async function fetchPrivateKey() {
  try {
    console.log('[CozeSdk] 开始获取私钥');
    
    // 如果配置了私钥内容，直接使用配置中的内容
    if (APP_CONFIG.PRIVATE_KEY_CONTENT) {
      console.log('[CozeSdk] 使用配置中的私钥内容');
      let formattedKey = formatPrivateKey(APP_CONFIG.PRIVATE_KEY_CONTENT);
      
      // 缓存私钥
      if (!APP_CONFIG.PRIVATE_KEY_CACHE) {
        APP_CONFIG.PRIVATE_KEY_CACHE = {};
      }
      
      APP_CONFIG.PRIVATE_KEY_CACHE.content = formattedKey;
      APP_CONFIG.PRIVATE_KEY_CACHE.expiresAt = Date.now() + (24 * 60 * 60 * 1000);
      
      return formattedKey;
    }
    
    // 检查URL是否已配置
    if (!APP_CONFIG.PRIVATE_KEY_URL) {
      throw new Error('未配置私钥URL或私钥内容，请在config.js中设置PRIVATE_KEY_URL或PRIVATE_KEY_CONTENT');
    }
    
    console.log('[CozeSdk] 私钥路径:', APP_CONFIG.PRIVATE_KEY_URL);
    
    // 如果缓存中有有效的私钥，直接返回
    if (APP_CONFIG.PRIVATE_KEY_CACHE && 
        APP_CONFIG.PRIVATE_KEY_CACHE.content && 
        APP_CONFIG.PRIVATE_KEY_CACHE.expiresAt > Date.now()) {
      console.log('[CozeSdk] 使用缓存的私钥');
      return APP_CONFIG.PRIVATE_KEY_CACHE.content;
    }

    // 从本地文件系统读取私钥
    return new Promise((resolve, reject) => {
      console.log('[CozeSdk] 从本地文件读取私钥...');
      
      // 获取微信小程序文件系统管理器
      const fs = wx.getFileSystemManager();
      
      try {
        // 直接同步读取私钥文件
        // 注意：此方法适用于小程序内置的文件
        const fileContent = fs.readFileSync(APP_CONFIG.PRIVATE_KEY_URL, 'utf8');
        
        console.log('[CozeSdk] 私钥文件读取成功');
        
        // 处理读取到的私钥内容
        let formattedKey = formatPrivateKey(fileContent);
        
        // 缓存私钥
        if (!APP_CONFIG.PRIVATE_KEY_CACHE) {
          APP_CONFIG.PRIVATE_KEY_CACHE = {};
        }
        
        APP_CONFIG.PRIVATE_KEY_CACHE.content = formattedKey;
        APP_CONFIG.PRIVATE_KEY_CACHE.expiresAt = Date.now() + (24 * 60 * 60 * 1000);
        
        console.log('[CozeSdk] 成功获取私钥，长度:', formattedKey.length);
        resolve(formattedKey);
      } catch (error) {
        // 如果直接读取失败，尝试使用异步方法
        console.log('[CozeSdk] 同步读取失败，尝试异步读取:', error.errMsg);
        
        fs.readFile({
          filePath: APP_CONFIG.PRIVATE_KEY_URL,
          encoding: 'utf8',
          success: (res) => {
            console.log('[CozeSdk] 私钥文件异步读取成功');
            
            // 处理读取到的私钥内容
            let formattedKey = formatPrivateKey(res.data);
            
            // 缓存私钥
            if (!APP_CONFIG.PRIVATE_KEY_CACHE) {
              APP_CONFIG.PRIVATE_KEY_CACHE = {};
            }
            
            APP_CONFIG.PRIVATE_KEY_CACHE.content = formattedKey;
            APP_CONFIG.PRIVATE_KEY_CACHE.expiresAt = Date.now() + (24 * 60 * 60 * 1000);
            
            console.log('[CozeSdk] 成功获取私钥，长度:', formattedKey.length);
            resolve(formattedKey);
          },
          fail: (fileError) => {
            console.error('[CozeSdk] 读取私钥文件错误:', fileError);
            reject(new Error('无法获取私钥: ' + (fileError.errMsg || '未知错误')));
          }
        });
      }
    });
  } catch (error) {
    console.error('[CozeSdk] 获取私钥异常:', error);
    throw error;
  }
}

/**
 * 格式化私钥内容
 * 确保私钥包含必要的PEM头尾
 * 
 * @param {string} privateKeyContent - 原始私钥内容
 * @returns {string} 格式化后的私钥
 */
function formatPrivateKey(privateKeyContent) {
  // 确保私钥内容是字符串
  if (typeof privateKeyContent !== 'string') {
    throw new Error('私钥内容不是字符串');
  }
  
  // 检查私钥内容是否为空
  if (!privateKeyContent.trim()) {
    throw new Error('私钥内容为空');
  }
  
  // 确保私钥包含必要的PEM头尾
  let formattedKey = privateKeyContent.trim();
  
  // 检查和修正私钥格式
  if (!formattedKey.includes('-----BEGIN PRIVATE KEY-----')) {
    console.log('[CozeSdk] 添加私钥起始标记');
    formattedKey = '-----BEGIN PRIVATE KEY-----\n' + formattedKey;
  }
  
  if (!formattedKey.includes('-----END PRIVATE KEY-----')) {
    console.log('[CozeSdk] 添加私钥结束标记');
    formattedKey = formattedKey + '\n-----END PRIVATE KEY-----';
  }
  
  return formattedKey;
}

/**
 * 生成JWT令牌
 * 
 * @returns {Promise<string>} 生成的JWT令牌
 */
async function generateJWT() {
  try {
    // 获取私钥
    const privateKey = await fetchPrivateKey();
    
    // 调用云函数生成JWT
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: OAUTH_CONFIG.CLOUD_FUNCTION,
        data: {
          appId: APP_CONFIG.APP_ID,
          privateKey: privateKey,
          kid: APP_CONFIG.KID
        },
        success: res => {
          if (res.result && res.result.token) {
            console.log('[CozeSdk] 成功生成JWT令牌');
            resolve(res.result.token);
          } else {
            console.error('[CozeSdk] 生成JWT令牌失败:', res);
            reject(new Error('生成JWT令牌失败: ' + (res.result?.error || '未知错误')));
          }
        },
        fail: err => {
          console.error('[CozeSdk] 调用生成JWT云函数失败:', err);
          reject(err);
        }
      });
    });
  } catch (error) {
    console.error('[CozeSdk] 生成JWT令牌异常:', error);
    throw error;
  }
}

/**
 * 使用JWT交换获取OAuth Access Token
 * 
 * @param {string} jwt - JWT令牌
 * @returns {Promise<{access_token: string, expires_in: number}>} 获取的access token信息
 */
async function exchangeJwtForAccessToken(jwt) {
  try {
    console.log('[CozeSdk] 开始使用JWT交换Access Token');
    
    return new Promise((resolve, reject) => {
      // 请求头
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwt}`
      };
      
      // 请求体
      const requestData = {
        'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer'
        // 注意：根据官方文档，OAuth Access Token有效期为15分钟，不需要设置duration_seconds
      };
      
      console.log('[CozeSdk] 请求OAuth端点:', OAUTH_CONFIG.TOKEN_URL);
      
      // 发送请求
      wx.request({
        url: OAUTH_CONFIG.TOKEN_URL,
        method: 'POST',
        header: headers,
        data: requestData,
        success: (res) => {
          console.log(`[CozeSdk] OAuth响应状态码:`, res.statusCode);
          
          if (res.statusCode === 200 && res.data && res.data.access_token) {
            console.log(`[CozeSdk] 成功获取Access Token`);
            
            // 处理expires_in值
            let expiresIn = 900; // 默认15分钟(900秒)
            
            if (res.data.expires_in) {
              // 检查返回的expires_in是否合理
              const returnedExpiresIn = parseInt(res.data.expires_in);
              
              // 如果返回值大于1小时(3600秒)，可能是时间戳而非有效期秒数
              if (returnedExpiresIn > 3600) {
                console.log('[CozeSdk] 服务器返回的expires_in值过大，可能是时间戳:', returnedExpiresIn);
                
                // 计算有效期（过期时间戳 - 当前时间戳）
                const now = Math.floor(Date.now() / 1000);
                if (returnedExpiresIn > now) {
                  expiresIn = returnedExpiresIn - now;
                  console.log('[CozeSdk] 将时间戳转换为相对有效期:', expiresIn, '秒');
                } else {
                  console.log('[CozeSdk] 返回的时间戳异常，使用默认有效期');
                }
              } else {
                // 合理的有效期范围
                expiresIn = returnedExpiresIn;
              }
            }
            
            // 限制最大有效期为24小时，防止异常情况
            if (expiresIn > 86400) {
              console.log('[CozeSdk] 计算的有效期过长，限制为15分钟');
              expiresIn = 900; // 15分钟
            }
            
            resolve({
              access_token: res.data.access_token,
              expires_in: expiresIn
            });
          } else {
            const errorMsg = `获取Access Token失败，状态码: ${res.statusCode}，错误: ${JSON.stringify(res.data || '无错误信息')}`;
            console.error('[CozeSdk] ' + errorMsg);
            reject(new Error(errorMsg));
          }
        },
        fail: (error) => {
          console.error('[CozeSdk] 请求Access Token网络错误:', error);
          reject(error);
        }
      });
    });
  } catch (error) {
    console.error('[CozeSdk] 交换Access Token异常:', error);
    throw error;
  }
}

/**
 * 获取有效的OAuth Access Token
 * 优先使用缓存的令牌，如果过期或接近过期则重新获取
 * 
 * @returns {Promise<string>} 有效的access token
 */
async function getAuthToken() {
  try {
    const now = Date.now();
    
    // 检查缓存中的令牌是否有效
    if (OAUTH_CONFIG.TOKEN_CACHE.token && 
        OAUTH_CONFIG.TOKEN_CACHE.expiresAt > (now + OAUTH_CONFIG.TOKEN_CACHE.refreshThreshold)) {
      
      // 计算剩余有效时间
      const remainingSeconds = Math.floor((OAUTH_CONFIG.TOKEN_CACHE.expiresAt - now) / 1000);
      console.log('[CozeSdk] 使用缓存的Access Token，剩余有效时间:', remainingSeconds, '秒');
      
      // 如果剩余时间异常长（超过1小时），可能是缓存计算错误
      if (remainingSeconds > 3600) {
        console.log('[CozeSdk] 缓存的Token有效期异常，重新获取');
      } else {
        return OAUTH_CONFIG.TOKEN_CACHE.token;
      }
    } else if (OAUTH_CONFIG.TOKEN_CACHE.token) {
      // 如果有token但即将过期
      console.log('[CozeSdk] 缓存的Access Token即将过期，需要刷新');
    } else {
      console.log('[CozeSdk] 缓存中没有Access Token，需要获取');
    }
    
    // 生成JWT令牌
    // 官方文档：JWT只能使用一次，每次获取OAuth Access Token都需要重新生成JWT
    console.log('[CozeSdk] 生成新的JWT令牌');
    const jwt = await generateJWT();
    
    // 交换获取Access Token
    console.log('[CozeSdk] 使用JWT交换Access Token');
    const tokenInfo = await exchangeJwtForAccessToken(jwt);
    
    // 缓存令牌和过期时间
    OAUTH_CONFIG.TOKEN_CACHE.token = tokenInfo.access_token;
    
    // 根据获取的有效期设置过期时间
    // 为了安全，限制最大有效期为15分钟
    const effectiveExpiresIn = Math.min(tokenInfo.expires_in, 900);
    OAUTH_CONFIG.TOKEN_CACHE.expiresAt = now + (effectiveExpiresIn * 1000);
    
    // 计算实际有效期并记录日志
    const expirationDate = new Date(OAUTH_CONFIG.TOKEN_CACHE.expiresAt);
    console.log(`[CozeSdk] 成功获取新的Access Token`);
    console.log(`[CozeSdk] Token长度: ${tokenInfo.access_token.length}`);
    console.log(`[CozeSdk] 设置有效期: ${effectiveExpiresIn} 秒`);
    console.log(`[CozeSdk] 过期时间: ${expirationDate.toLocaleString()}`);
    
    return tokenInfo.access_token;
  } catch (error) {
    console.error('[CozeSdk] 获取Auth Token失败:', error);
    throw error;
  }
}

/**
 * 获取用于API调用的授权头
 * 
 * @returns {Promise<Object>} 包含授权头信息的对象
 */
async function getAuthHeader() {
  try {
    const token = await getAuthToken();
    
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  } catch (error) {
    console.error('[CozeSdk] 获取授权头失败:', error);
    throw error;
  }
}

// 导出函数
module.exports = {
  fetchPrivateKey,
  generateJWT,
  exchangeJwtForAccessToken,
  getAuthToken,
  getAuthHeader
}; 