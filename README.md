# 主题配置说明

这是一个简单的主题配置文件，你可以直接修改 `config/theme.js` 文件来更换UI主题。

## 如何修改主题

1. 打开 `config/theme.js` 文件
2. 修改对应的配置项
3. 保存文件
4. 重新编译小程序即可看到效果

### **配置项说明**

### 智能体信息
```javascript
agent: {
  name: 'AMT',           // 修改智能体名称
  avatar: '/images/photo.jpeg',   // 头像图片路径（支持jpg、png等格式）
  subtitle: '你的知识图引'      // 修改副标题
}
```

### 智能体状态管理
智能体状态会根据实际连接情况自动管理，无需手动配置：

- **offline**：初始状态，SDK验证失败时
- **online**：SDK验证成功后
- **busy**：正在处理用户请求时

状态会在以下情况自动更新：
1. 页面加载时：初始为 `offline`
2. SDK验证成功：更新为 `online`
3. 调用API时：更新为 `busy`
4. API调用完成：恢复为 `online`
5. 网络错误时：保持当前状态或恢复为 `online`

### 智能体默认回复配置
```javascript
messages: {
  // 启动后的欢迎语（页面加载后立即显示，不依赖SDK配置）
  welcome: '你好，很高兴认识你！',
  
  // 思考中的提示语
  thinking: '🤔 嗯...',
  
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
}
```

### 头部样式配置
```javascript
header: {
  background: 'linear-gradient(180deg, rgb(255, 255, 255) 0%, rgb(255, 255, 255) 100%)',  // 头部背景渐变（从上到下）
  nameColor: 'rgb(255, 255, 255)',          // 智能体名称颜色
  subtitleColor: 'rgb(255, 255, 255)',      // 副标题颜色
  borderColor: 'rgb(109, 40, 217)',        // 头部边框颜色
  avatarBackground: 'rgb(255, 255, 255)',   // 头像背景色
  avatarTextColor: 'rgb(139, 92, 246)'     // 头像文字颜色
}
```

### 聊天气泡配置
```javascript
chatBubbles: {
  user: {
    background: 'rgb(229, 229, 229)',       // 用户消息背景色
    textColor: 'rgb(0, 0, 0)',              // 用户消息文字颜色
    borderColor: 'rgb(229, 229, 229)'       // 用户消息边框颜色
  },
  assistant: {
    background: 'rgb(114, 114, 114)',       // AI助手消息背景色
    textColor: 'rgb(255, 255, 255)',        // AI助手消息文字颜色
    borderColor: 'rgb(114, 114, 114)'       // AI助手消息边框颜色
  }
}
```

### 页面整体样式
```javascript
page: {
  background: 'linear-gradient(135deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)',  // 页面背景渐变
  chatBackground: 'rgb(255, 255, 255)'      // 聊天区域背景色
}
```

### 输入区域样式
```javascript
input: {
  areaBackground: 'rgb(255, 255, 255)',     // 输入区域背景色
  areaBorderColor: 'rgb(201, 201, 201)',    // 输入区域边框颜色
  inputBackground: 'rgb(255, 255, 255)',    // 输入框背景色
  inputBorderColor: 'rgb(201, 201, 201)'    // 输入框边框颜色
}
```

> **注意**：
> - 占位符颜色固定为浅灰色 `rgb(180, 180, 180)`，用户无法自定义
> - 输入框文字颜色固定为黑色 `rgb(0, 0, 0)`，用户无法自定义
> - 连接状态颜色固定为黑色 `rgb(0, 0, 0)`，用户无法自定义
> - 发送消息通过回车键实现（`confirm-type="send"`），无需按钮配置

## 显示逻辑说明

### **连接流程**
1. **页面加载**：屏幕中央显示"正在连接智能体..."，状态为 `offline`
2. **SDK验证成功**：隐藏连接状态，显示欢迎消息，状态变为 `online`
3. **SDK验证失败**：隐藏连接状态，显示错误消息，状态保持 `offline`

### **状态显示**
- **连接中**：屏幕中央显示加载动画和连接消息
- **连接成功**：隐藏连接状态，显示聊天界面
- **连接失败**：隐藏连接状态，显示错误消息

### **状态管理**
- **offline**：初始状态，SDK验证失败时
- **online**：SDK验证成功后
- **busy**：正在处理用户请求时

### 头像配置说明
- **图片格式**：支持 jpg、png、gif 等常见图片格式
- **图片路径**：相对于项目根目录的路径，如 `images/photo.jpeg`
- **图片尺寸**：建议使用正方形图片，推荐尺寸 120x120 像素或更大
- **图片位置**：将图片文件放在 `images/` 目录下
- **命名建议**：使用有意义的文件名，如 `avatar.jpg`、`bot-icon.png` 等

### 头部样式
```javascript
header: {
  background: 'linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%)',  // 修改头部背景渐变
  textColor: '#ffffff',          // 修改头部文字颜色
  borderColor: '#6d28d9',        // 修改头部边框颜色
  avatarBackground: '#ffffff',   // 修改头像背景色
  avatarTextColor: '#8b5cf6'     // 修改头像文字颜色
}
```

### 聊天气泡
```javascript
chatBubbles: {
  user: {
    background: '#8b5cf6',       // 修改用户消息背景色
    textColor: '#ffffff',        // 修改用户消息文字颜色
  },
  assistant: {
    background: '#f3f4f6',       // 修改AI助手消息背景色
    textColor: '#374151',        // 修改AI助手消息文字颜色
  }
}
```

### 页面整体样式
```javascript
page: {
  background: 'linear-gradient(135deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)',  // 页面背景渐变
  chatBackground: 'rgb(255, 255, 255)'      // 聊天区域背景色
}
```

### 输入区域样式
```javascript
input: {
  background: 'rgb(255, 255, 255)',         // 输入框背景色
  borderColor: 'rgb(193, 0, 90)',        // 输入框边框颜色
  textColor: 'rgb(55, 65, 81)',          // 输入框文字颜色
  placeholderColor: 'rgb(167, 139, 250)',   // 占位符颜色
  buttonBackground: 'rgb(139, 92, 246)',   // 按钮背景色
  buttonTextColor: 'rgb(255, 255, 255)'     // 按钮文字颜色
}
```

## 配置生效说明

**重要**：现在配置是真正完全动态生效的！CSS中没有任何硬编码的颜色值，所有颜色都从配置文件中读取。

### **完全动态配置机制**
系统使用纯CSS变量实现真正的动态配置：

1. **零硬编码**：CSS中没有任何硬编码的颜色值
2. **配置驱动**：所有颜色都从 `config/theme.js` 中读取
3. **实时生效**：修改配置后重新编译即可看到效果

### **技术实现**
```javascript
// 1. 配置文件定义所有颜色
themeConfig.header.background = 'linear-gradient(90deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)';

// 2. JavaScript读取配置并生成内联样式字符串
const inlineStyles = `
  --header-background: ${themeConfig.header.background};
  --header-textColor: ${themeConfig.header.textColor};
  --chatBubbles-user-background: ${themeConfig.chatBubbles.user.background};
  --chatBubbles-assistant-background: ${themeConfig.chatBubbles.assistant.background};
  // ... 更多配置
`;

// 3. 通过内联样式应用到元素
<view style="{{themeStyles}}">

// 4. CSS使用变量，无硬编码
background: var(--header-background);
color: var(--header-textColor);
```

### **为什么使用内联样式？**
在小程序中，CSS文件无法直接访问JavaScript模块中的变量。因此我们使用内联样式的方式：

1. **JavaScript读取配置**：从theme.js中读取所有颜色配置
2. **生成样式字符串**：将配置转换为CSS变量字符串
3. **内联应用**：通过style属性应用到容器元素
4. **CSS继承**：子元素通过CSS变量继承样式

### **变量对应关系**
CSS变量名与配置文件属性名完全对应：

| 配置文件属性 | CSS变量名 |
|-------------|-----------|
| `header.background` | `--header-background` |
| `header.textColor` | `--header-textColor` |
| `chatBubbles.user.background` | `--chatBubbles-user-background` |
| `chatBubbles.assistant.background` | `--chatBubbles-assistant-background` |
| `page.background` | `--page-background` |
| `input.background` | `--input-background` |

### **配置生效区域**
- **头部区域**：背景渐变、文字颜色、边框颜色
- **聊天气泡**：用户消息和AI助手消息的背景色和文字颜色
- **页面背景**：整体背景渐变和聊天区域背景色
- **输入区域**：输入框背景、边框、文字颜色

### **技术优势**
- **完全动态**：CSS中没有任何硬编码，100%配置驱动
- **性能优化**：CSS变量比JavaScript动态设置样式更高效
- **维护简单**：只需要修改一个配置文件
- **扩展性强**：可以轻松添加新的颜色配置

## 颜色配置说明

### **RGB颜色格式**
所有颜色都使用RGB格式，便于在色板中直观选择和预览：

```javascript
// 示例颜色配置
header: {
  background: 'linear-gradient(90deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)',
  textColor: 'rgb(255, 255, 255)',  // 白色
  borderColor: 'rgb(109, 40, 217)', // 深紫色
}
```

### **RGB格式优势**
- **直观选择**：可以在色板中直接选择颜色
- **实时预览**：修改后立即看到颜色效果
- **精确控制**：可以精确调整红、绿、蓝三个通道
- **透明度支持**：可以使用 `rgba()` 格式添加透明度

### **常用颜色参考**
- **白色**：`rgb(255, 255, 255)`
- **黑色**：`rgb(0, 0, 0)`
- **红色**：`rgb(255, 0, 0)`
- **绿色**：`rgb(0, 255, 0)`
- **蓝色**：`rgb(0, 0, 255)`
- **紫色**：`rgb(139, 92, 246)`
- **橙色**：`rgb(255, 165, 0)`
- **灰色**：`rgb(128, 128, 128)`

## 常用颜色搭配

### 蓝色主题
- 主色：`rgb(59, 130, 246)`
- 渐变：`linear-gradient(90deg, rgb(59, 130, 246) 0%, rgb(29, 78, 216) 100%)`

### 绿色主题
- 主色：`rgb(16, 185, 129)`
- 渐变：`linear-gradient(90deg, rgb(16, 185, 129) 0%, rgb(5, 150, 105) 100%)`

### 橙色主题
- 主色：`rgb(249, 115, 22)`
- 渐变：`linear-gradient(90deg, rgb(249, 115, 22) 0%, rgb(234, 88, 12) 100%)`

### 紫色主题（当前）
- 主色：`rgb(139, 92, 246)`
- 渐变：`linear-gradient(90deg, rgb(139, 92, 246) 0%, rgb(124, 58, 237) 100%)`

## 注意事项

1. 颜色值使用十六进制格式，如 `#ffffff`
2. 渐变背景使用 `linear-gradient()` 函数
3. 修改后需要重新编译小程序才能看到效果
4. 确保文字颜色与背景色有足够的对比度

## 示例：切换到绿色主题

```javascript
// 修改头部背景
header: {
  background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
  // ... 其他配置
}

// 修改用户消息背景
chatBubbles: {
  user: {
    background: '#10b981',
    // ... 其他配置
  }
}

// 修改页面背景
page: {
  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  // ... 其他配置
}
```
