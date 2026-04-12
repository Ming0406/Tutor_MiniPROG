// index.js
// 导入CozeSdk
const CozeSdk = require('../../cozeSDK/index');
// 导入简单主题配置
const themeConfig = require('../../config/theme');

Page({
  data: {
    inputContent: '', // 输入框的内容
    scrollToView: 'scrollBottom', // 用于自动滚动
    followUpQuestions: [], // 存储跟进问题
    conversationHistory: [], // 存储对话历史
    currentUserId: '', // 当前用户ID
    thinkingDots: '.',
    thinkingPrefix: themeConfig.messages.thinking.split('...')[0],
    thinkingSuffix: themeConfig.messages.thinking.split('...')[1] || '',
    
    // 主题相关数据（直接从配置文件读取）
    agentName: themeConfig.agent.name,
    agentAvatar: themeConfig.agent.avatar,
    agentSubtitle: themeConfig.agent.subtitle,
    agentStatus: 'offline', // 初始状态为离线，等待SDK验证
    
    // 应用状态
    isConnecting: true, // 是否正在连接
    connectionMessage: '正在连接智能体...', // 连接状态消息
    
    // 主题样式
    themeStyles: '' // 内联样式字符串
  },

  // 生命周期函数--监听页面加载
  onLoad: function () {
    // 显示加载提示
    wx.showLoading({
      title: '正在初始化...',
      mask: true
    });
    
    // 初始化SDK
    CozeSdk.initialize();
    
    // 生成当前用户的唯一ID
    this.setData({
      currentUserId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    });
    
    // 应用主题配置到CSS变量
    this.applyThemeToCSS();

    // 隐藏加载提示
    wx.hideLoading();
    
    // 验证SDK配置
    this.validateSdkConfig();
  },

  onUnload: function() {
    this.stopThinkingAnimation();
    this.stopParticleAnimation();
  },

  onHide: function() {
    this.stopThinkingAnimation();
    this.stopParticleAnimation();
  },

  onShow: function() {
    if (this._particleList && !this._canvasAnimating) {
      this._canvasAnimating = true;
      this.animateParticles();
    }
  },
  
  // 应用主题配置到CSS变量
  applyThemeToCSS: function() {
    try {
      // 将主题配置转换为内联样式字符串
      const inlineStyles = `
        --header-background: ${themeConfig.header.background};
        --header-nameColor: ${themeConfig.header.nameColor};
        --header-subtitleColor: ${themeConfig.header.subtitleColor};
        --header-borderColor: ${themeConfig.header.borderColor};
        --header-avatarBackground: ${themeConfig.header.avatarBackground};
        --header-avatarTextColor: ${themeConfig.header.avatarTextColor};
        --chatBubbles-user-background: ${themeConfig.chatBubbles.user.background};
        --chatBubbles-user-textColor: ${themeConfig.chatBubbles.user.textColor};
        --chatBubbles-user-borderColor: ${themeConfig.chatBubbles.user.borderColor};
        --chatBubbles-assistant-background: ${themeConfig.chatBubbles.assistant.background};
        --chatBubbles-assistant-textColor: ${themeConfig.chatBubbles.assistant.textColor};
        --chatBubbles-assistant-borderColor: ${themeConfig.chatBubbles.assistant.borderColor};
        --page-background: ${themeConfig.page.background};
        --page-chatBackground: ${themeConfig.page.chatBackground};
        --input-areaBackground: ${themeConfig.input.areaBackground};
        --input-areaBorderColor: ${themeConfig.input.areaBorderColor};
        --input-inputBackground: ${themeConfig.input.inputBackground};
        --input-inputBorderColor: ${themeConfig.input.inputBorderColor};
      `;
      
      // 设置内联样式到页面数据
      this.setData({
        themeStyles: inlineStyles
      });
      
      console.log('[页面] 主题配置已应用为内联样式:', inlineStyles);
      console.log('[页面] 当前主题配置:', themeConfig);
    } catch (error) {
      console.error('[页面] 应用主题配置失败:', error);
    }
  },
  
  // 头像加载成功
  onAvatarLoad: function(e) {
    console.log('[页面] 头像加载成功');
  },
  
  // 头像加载失败
  onAvatarError: function(e) {
    console.error('[页面] 头像加载失败:', e.detail);
    
    // 设置默认头像
    this.setData({
      agentAvatar: '🤖'  // 使用默认表情符号头像
    });
    
    // 显示提示
    wx.showToast({
      title: '头像加载失败，使用默认头像',
      icon: 'none',
      duration: 2000
    });
  },

  onReady: function() {
    this.initParticleCanvas();
  },

  initParticleCanvas: function() {
    const query = wx.createSelectorQuery();
    query.select('#particleCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return;

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;

        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        const w = res[0].width;
        const h = res[0].height;

        const particles = [];
        for (let i = 0; i < 18; i++) {
          const speed = 0.1 + Math.random() * 0.1;
          const angle = Math.random() * Math.PI * 2;
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            size: 3 + Math.random() * 6,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            opacity: 0.15 + Math.random() * 0.2,
            radius: 1.5 + Math.random() * 1.5
          });
        }

        this._canvas = canvas;
        this._particleCtx = ctx;
        this._particleList = particles;
        this._canvasW = w;
        this._canvasH = h;
        this._canvasAnimating = true;

        this.animateParticles();
      });
  },

  animateParticles: function() {
    if (!this._canvasAnimating) return;

    const ctx = this._particleCtx;
    const particles = this._particleList;
    const w = this._canvasW;
    const h = this._canvasH;

    ctx.clearRect(0, 0, w, h);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      ctx.fillStyle = 'rgba(140, 180, 210, ' + p.opacity + ')';
      const half = p.size / 2;
      const r = p.radius;
      ctx.beginPath();
      ctx.moveTo(p.x - half + r, p.y - half);
      ctx.lineTo(p.x + half - r, p.y - half);
      ctx.arcTo(p.x + half, p.y - half, p.x + half, p.y - half + r, r);
      ctx.lineTo(p.x + half, p.y + half - r);
      ctx.arcTo(p.x + half, p.y + half, p.x + half - r, p.y + half, r);
      ctx.lineTo(p.x - half + r, p.y + half);
      ctx.arcTo(p.x - half, p.y + half, p.x - half, p.y + half - r, r);
      ctx.lineTo(p.x - half, p.y - half + r);
      ctx.arcTo(p.x - half, p.y - half, p.x - half + r, p.y - half, r);
      ctx.closePath();
      ctx.fill();
    }

    const maxDist = 110;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.12;
          ctx.strokeStyle = 'rgba(140, 180, 210, ' + alpha + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    this._animFrameId = this._canvas.requestAnimationFrame(() => {
      this.animateParticles();
    });
  },

  stopParticleAnimation: function() {
    this._canvasAnimating = false;
    if (this._animFrameId && this._canvas) {
      this._canvas.cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  },

  startThinkingAnimation: function() {
    this.stopThinkingAnimation();
    let dotCount = 1;
    this._thinkingTimer = setInterval(() => {
      dotCount = (dotCount % 3) + 1;
      this.setData({
        thinkingDots: '.'.repeat(dotCount)
      });
    }, 500);
  },

  stopThinkingAnimation: function() {
    if (this._thinkingTimer) {
      clearInterval(this._thinkingTimer);
      this._thinkingTimer = null;
    }
    this.setData({ thinkingDots: '.' });
  },

  // 验证SDK配置
  validateSdkConfig: async function() {
    const validation = await CozeSdk.validateConfig();
    if (validation.success) {
      console.log('SDK配置正确，可以使用');
      // 更新智能体状态为在线，隐藏连接状态
      this.setData({
        agentStatus: 'online',
        isConnecting: false
      });
      console.log('[页面] 智能体状态已更新为在线');
      
      // 显示欢迎消息
      this.addAssistantWelcomeMessage();
      
    } else {
      console.error('SDK配置错误:', validation.error);
      // 保持离线状态，显示错误消息
      this.setData({
        agentStatus: 'offline',
        isConnecting: false,
        connectionMessage: '连接失败，请检查配置'
      });
      console.log('[页面] 智能体状态保持离线');
      
      // 显示错误消息
      this.addAssistantErrorMessage(themeConfig.messages.configError);
      
      // 显示错误提示
      wx.showToast({
        title: '配置错误，请联系管理员',
        icon: 'none',
        duration: 3000
      });
    }
  },

  // 输入框内容变化事件
  onInputChange: function (e) {
    const value = e.detail.value;
    this.setData({
      inputContent: value
    });
    
    // 添加输入反馈
    if (value.length > 0) {
      wx.vibrateShort({ type: 'light' });
    }
  },

  // 回答按钮点击事件
  onAnswerClick: async function () {
    // 检查输入是否为空
    const userInput = this.data.inputContent.trim();
    if (!userInput) {
      wx.showToast({
        title: themeConfig.messages.emptyInput,
        icon: 'none'
      });
      return;
    }

    // 检查输入长度
    if (userInput.length > 500) {
      wx.showToast({
        title: themeConfig.messages.inputTooLong,
        icon: 'none'
      });
      return;
    }

    // 保存用户输入，并清空输入框
    const userMessage = this.data.inputContent;
    
    // 先添加用户消息到对话历史显示
    this.addUserMessageToDisplay(userMessage);
    
    // 清空输入框和跟进问题
    this.setData({
      inputContent: '',
      followUpQuestions: [],
      scrollToView: 'scrollBottom'
    });
    
    // 添加智能体的"正在思考"消息
    this.addAssistantThinkingMessage();
    
    try {
      // 震动反馈
      wx.vibrateShort({ type: 'medium' });
      
      // 流式调用智能体
      await this.callAgentStream(userMessage);
    } catch (error) {
      console.error('发生错误:', error);
      // 发生异常，显示错误信息
      const errorMessage = themeConfig.messages.error.replace('{error}', error.message || '未知错误');
      this.updateAssistantMessage(errorMessage);
      
      // 显示错误提示
      wx.showToast({
        title: '发生错误，请重试',
        icon: 'none',
        duration: 2000
      });
    }
  },
  
  // 添加用户消息到对话显示
  addUserMessageToDisplay: function(userMessage) {
    const newHistory = [...this.data.conversationHistory];
    newHistory.push({
      role: 'user',
      content: userMessage,
      time: new Date().toLocaleTimeString()
    });
    
    // 限制历史记录显示数量（保持界面简洁）
    if (newHistory.length > 10) {
      newHistory.splice(0, newHistory.length - 10);
    }
    
    this.setData({
      conversationHistory: newHistory
    });
  },

  // 添加智能体欢迎消息
  addAssistantWelcomeMessage: function() {
    const newHistory = [...this.data.conversationHistory];
    newHistory.push({
      role: 'assistant',
      content: themeConfig.messages.welcome,
      time: '刚刚'
    });
    
    this.setData({
      conversationHistory: newHistory,
      scrollToView: 'scrollBottom'
    });
  },

  // 添加智能体"正在思考"消息
  addAssistantThinkingMessage: function() {
    const newHistory = [...this.data.conversationHistory];
    newHistory.push({
      role: 'assistant',
      content: themeConfig.messages.thinking,
      time: '刚刚',
      isThinking: true
    });

    this.startThinkingAnimation();

    this.setData({
      conversationHistory: newHistory,
      scrollToView: 'scrollBottom'
    });
  },

  // 添加智能体错误消息
  addAssistantErrorMessage: function(errorMessage) {
    const newHistory = [...this.data.conversationHistory];
    newHistory.push({
      role: 'assistant',
      content: errorMessage,
      time: '刚刚',
      isError: true // 标记为错误状态
    });
    
    this.setData({
      conversationHistory: newHistory,
      scrollToView: 'scrollBottom'
    });
  },

  // 更新智能体状态
  updateAgentStatus: function(status) {
    this.setData({
      agentStatus: status
    });
    console.log(`[页面] 智能体状态已更新为: ${status}`);
  },

  // 设置智能体为忙碌状态（在调用API时）
  setAgentBusy: function() {
    this.updateAgentStatus('busy');
  },

  // 设置智能体为在线状态（API调用完成后）
  setAgentOnline: function() {
    this.updateAgentStatus('online');
  },

  // 更新智能体消息内容
  updateAssistantMessage: function(content) {
    this.stopThinkingAnimation();

    const newHistory = [...this.data.conversationHistory];
    const lastMessage = newHistory[newHistory.length - 1];
    
    if (lastMessage && lastMessage.role === 'assistant') {
      lastMessage.content = content;
      lastMessage.time = '刚刚';
      lastMessage.isThinking = false; // 清除思考状态
      
      this.setData({
        conversationHistory: newHistory
      });
    }
  },

  // 更新对话历史显示（兼容旧版本）
  updateConversationHistory: function(userMessage, assistantResponse) {
    // 这个方法现在主要用于兼容，实际逻辑已经分离
    this.addUserMessageToDisplay(userMessage);
    
    const newHistory = [...this.data.conversationHistory];
    newHistory.push({
      role: 'assistant',
      content: assistantResponse,
      time: new Date().toLocaleTimeString()
    });
    
    this.setData({
      conversationHistory: newHistory
    });
  },
  
  // 点击跟进问题
  onFollowUpClick: function(e) {
    const question = e.currentTarget.dataset.question;
    if (question) {
      this.setData({
        inputContent: question
      });
      
      // 短暂延迟后自动触发回答
      setTimeout(() => {
        this.onAnswerClick();
      }, 200);
    }
  },
  

  

  

  
  // 流式调用智能体
  callAgentStream: async function(userMessage) {
    // 设置智能体为忙碌状态
    this.setAgentBusy();
    
    let fullResponseContent = '';
    
    // 准备接收增量内容的回调函数
    const updateContent = (chunk) => {
      fullResponseContent += chunk;
      
      // 更新智能体消息内容
      this.updateAssistantMessage(fullResponseContent);
      
      // 自动滚动到底部
      this.setData({
        scrollToView: 'scrollBottom'
      });
    };
    
    try {
      // 流式调用智能体
      const result = await CozeSdk.callAgentStream({
        message: userMessage,
        userId: this.data.currentUserId, // 使用固定的用户ID，保持对话连续性
        onUpdate: updateContent, // 流式更新回调
        // botId: 'your_bot_id' // 可选：如果不指定，将使用config.js中的MAIN_AGENT
      });
      
      if (result.success) {
        console.log('智能体流式调用完成');
        
        // 保存跟进问题(如果有)
        if (result.data.followUpQuestions && result.data.followUpQuestions.length > 0) {
          this.setData({
            followUpQuestions: result.data.followUpQuestions
          });
        }
        
        // 最终更新消息状态
        this.updateAssistantMessage(fullResponseContent);
        
        // 设置智能体为在线状态
        this.setAgentOnline();
        
      } else {
        console.error('流式调用失败:', result.error);
        // 调用失败，显示错误信息
        const errorMessage = themeConfig.messages.error.replace('{error}', result.error);
        this.updateAssistantMessage(errorMessage);
        
        // 设置智能体为在线状态（失败后恢复）
        this.setAgentOnline();
        
        // 显示错误提示
        wx.showToast({
          title: '智能体调用失败',
          icon: 'none',
          duration: 2000
        });
      }
    } catch (error) {
      console.error('流式调用异常:', error);
      const errorMessage = themeConfig.messages.error.replace('{error}', error.message || '未知错误');
      this.updateAssistantMessage(errorMessage);
      
      // 设置智能体为在线状态（异常后恢复）
      this.setAgentOnline();
    }
  },
  

})
