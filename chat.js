/* index.html 和 eval.html 共用的课程代理。API 密钥由课程服务器管理。 */
function newSession() {
  return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function postCourseRequest(path, body) {
  let response;
  try {
    response = await fetch(window.CONFIG.LAB + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`连不上课程服务器，请检查网络（${error.message}）`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`课程服务器返回格式错误（HTTP ${response.status}）`);
  }
  if (!response.ok || data?.ok !== true) {
    const reason = typeof data?.msg === 'string' && data.msg.trim();
    throw new Error(reason || `课程请求失败（HTTP ${response.status}）`);
  }
  return data;
}

async function askAgent(messages, { session, version } = {}) {
  const config = window.CONFIG;
  const keep = messages.slice(-(config.KEEP_TURNS * 2 + 1));
  const cards = window.selectKnowledgeCards(keep);
  const data = await postCourseRequest('/api/hw3/chat', {
    project: config.PROJECT,
    system: window.buildSystem(cards),
    messages: keep,
    session: session || '',
    version: version || config.VERSION,
    temperature: config.TEMPERATURE,
    max_tokens: config.MAX_TOKENS,
  });
  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('课程服务器没有返回可显示的回答，请稍后重试。');
  }
  const citationInfo = window.resolveReplyCitations(data.reply, cards);
  return { ...data, sources: cards, ...citationInfo };
}

async function labelLog(logId, label, note = '') {
  return postCourseRequest('/api/hw3/label', { project: window.CONFIG.PROJECT, log_id: logId, label, note });
}

// 先转义用户和模型的文本，再显示模板支持的粗体、行内代码和换行。
function renderReply(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escaped = String(text ?? '').replace(/[&<>"']/g, (character) => entities[character]);
  return escaped.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
}

window.askAgent = askAgent;
window.labelLog = labelLog;
window.renderReply = renderReply;
window.newSession = newSession;
