/**
 * 正确的对话历史管理使用示例
 * 
 * 本文件展示如何按照官方API格式正确使用对话历史管理功能
 */

const { 
  callAgent, 
  callAgentStream,
  addMessageToHistory, 
  getConversationHistory 
} = require('./agent');

/**
 * 示例1: 正确的消息结构和使用方式
 */
async function exampleCorrectUsage() {
  console.log('=== 示例1: 正确的消息结构和使用方式 ===');
  
  const userId = 'example_user_001';
  
  // 清空之前的测试数据
  const { clearConversationHistory } = require('./agent');
  clearConversationHistory(userId);
  
  // 方式1: 使用默认类型（推荐）
  console.log('1. 添加用户消息（自动设置type为question）:');
  addMessageToHistory(userId, 'user', '你好，我叫张三');
  
  console.log('2. 添加智能体回复（自动设置type为answer）:');
  addMessageToHistory(userId, 'assistant', '你好张三，很高兴认识你！');
  
  // 方式2: 明确指定类型
  console.log('3. 明确指定消息类型:');
  addMessageToHistory(userId, 'user', '我今年25岁', 'text', 'question');
  addMessageToHistory(userId, 'assistant', '25岁是很年轻的年龄呢！', 'text', 'answer');
  
  // 查看历史记录
  const history = getConversationHistory(userId);
  console.log('4. 当前对话历史:');
  history.forEach((msg, index) => {
    console.log(`   消息${index + 1}: role=${msg.role}, type=${msg.type}, content="${msg.content}"`);
  });
  
  console.log('=== 示例1完成 ===\n');
}

/**
 * 示例2: 调用智能体时的消息传递
 */
async function exampleAgentCall() {
  console.log('=== 示例2: 调用智能体时的消息传递 ===');
  
  const userId = 'example_user_002';
  
  // 清空之前的测试数据
  const { clearConversationHistory } = require('./agent');
  clearConversationHistory(userId);
  
  // 模拟之前的对话
  addMessageToHistory(userId, 'user', '我喜欢吃苹果');
  addMessageToHistory(userId, 'assistant', '苹果是很健康的水果！');
  addMessageToHistory(userId, 'user', '那香蕉呢？');
  addMessageToHistory(userId, 'assistant', '香蕉富含钾元素，对心脏健康很有好处！');
  
  console.log('1. 已添加4条历史消息');
  
  // 现在调用智能体，它会自动包含历史对话
  console.log('2. 调用智能体（会自动包含历史对话）:');
  
  try {
    // 注意：这里需要真实的bot_id才能测试
    // const response = await callAgent({
    //   bot_id: 'your_real_bot_id',
    //   user_id: userId,
    //   message: '你还记得我喜欢吃什么水果吗？'
    // });
    
    console.log('   (需要真实的bot_id才能测试，这里只是演示)');
    console.log('   智能体会收到包含历史对话的完整上下文');
    
  } catch (error) {
    console.log('   测试跳过（需要真实配置）');
  }
  
  console.log('=== 示例2完成 ===\n');
}

/**
 * 示例3: 查看发送给API的实际消息结构
 */
function exampleMessageStructure() {
  console.log('=== 示例3: 查看发送给API的实际消息结构 ===');
  
  const userId = 'example_user_003';
  
  // 清空之前的测试数据
  const { clearConversationHistory } = require('./agent');
  clearConversationHistory(userId);
  
  // 添加一些测试消息
  addMessageToHistory(userId, 'user', '测试消息1');
  addMessageToHistory(userId, 'assistant', '测试回复1');
  addMessageToHistory(userId, 'user', '测试消息2');
  
  // 获取历史消息
  const history = getConversationHistory(userId);
  
  console.log('1. 内部存储的消息结构:');
  history.forEach((msg, index) => {
    console.log(`   消息${index + 1}:`, {
      role: msg.role,
      type: msg.type,
      content: msg.content,
      content_type: msg.content_type,
      timestamp: msg.timestamp
    });
  });
  
  console.log('\n2. 发送给API的消息结构（不包含timestamp）:');
  const apiMessages = history.map(msg => ({
    role: msg.role,
    type: msg.type,
    content: msg.content,
    content_type: msg.content_type
  }));
  
  apiMessages.forEach((msg, index) => {
    console.log(`   消息${index + 1}:`, msg);
  });
  
  console.log('\n3. 这就是最终发送给Coze API的additional_messages格式');
  
  console.log('=== 示例3完成 ===\n');
}

/**
 * 运行所有示例
 */
function runAllExamples() {
  console.log('🚀 开始运行正确的使用示例...\n');
  
  try {
    exampleCorrectUsage();
    exampleAgentCall();
    exampleMessageStructure();
    
    console.log('✅ 所有示例完成！');
    console.log('\n💡 关键要点:');
    console.log('   - 消息会自动设置正确的type字段');
    console.log('   - 发送给API时会自动映射为官方格式');
    console.log('   - timestamp字段只在内部使用，不会发送给API');
    
  } catch (error) {
    console.error('❌ 示例运行过程中发生错误:', error);
  }
}

// 导出示例函数
module.exports = {
  runAllExamples,
  exampleCorrectUsage,
  exampleAgentCall,
  exampleMessageStructure
};

// 如果直接运行此文件，则执行所有示例
if (typeof window !== 'undefined') {
  // 在浏览器/小程序环境中
  console.log('正确的使用示例模块已加载');
  console.log('使用方法: 在控制台中运行 runAllExamples() 开始示例');
} else {
  // 在Node.js环境中
  runAllExamples();
}
