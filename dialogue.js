window.enableBeginnerReplies();

const log = document.getElementById('log');
const form = document.getElementById('f');
const question = document.getElementById('q');
const send = document.getElementById('send');
const reset = document.getElementById('reset');
const welcome = document.getElementById('welcome');
const conversation = document.getElementById('conversation');
const notebook = conversation.closest('.notebook');

function textElement(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function createThread() {
  return { session: newSession(), messages: [], pending: false };
}

let activeThread = createThread();

function setSending(sending) {
  send.disabled = sending;
  send.textContent = sending ? '发送中…' : '发送';
}

function scrollToLatest() {
  conversation.scrollTop = conversation.scrollHeight;
}

function isFollowingReplies() {
  return conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight < 40;
}

function revealReply(message) {
  if (message.offsetHeight <= conversation.clientHeight - 32) {
    scrollToLatest();
    return;
  }
  conversation.scrollTop += message.getBoundingClientRect().top - conversation.getBoundingClientRect().top - 16;
}

function addMessage(role, name) {
  const message = document.createElement('article');
  message.className = `message message-${role}`;
  const label = document.createElement('div');
  label.className = 'message-name';
  label.textContent = name;
  const body = document.createElement('div');
  body.className = 'message-body';
  message.append(label, body);
  log.append(message);
  return { message, body };
}

function addReplyMetadata(container, response) {
  for (const { id, sourceFile, pages } of response.citations) {
    const source = textElement('div', '', 'message-sources');
    source.append(textElement('span', `${id} ${sourceFile}`), window.makeCourseCitation(sourceFile, pages));
    container.append(source);
  }
  const details = [];
  if (Number.isFinite(response.latency_ms)) details.push(`用时 ${(response.latency_ms / 1000).toFixed(1)} 秒`);
  if (Number.isFinite(response.quota?.calls_left)) details.push(`今天还可提问 ${response.quota.calls_left} 次`);
  if (details.length) container.append(textElement('div', details.join(' · '), 'message-meta'));
  if (!response.sources?.length) return;
  const sources = textElement('div', '', 'message-sources');
  sources.append(textElement('span', '相关知识卡'));
  for (const card of response.sources) {
    const button = textElement('button', `${card.id} ${card.title}`, 'source-button');
    button.type = 'button';
    button.addEventListener('click', () => window.openKnowledgeCards(card.id));
    sources.append(button);
  }
  container.append(sources);
}

function showError(reply, error, text) {
  reply.message.classList.add('message-error');
  const reason = document.createElement('div');
  reason.setAttribute('role', 'alert');
  reason.textContent = `出错了：${error.message}`;
  const restore = document.createElement('button');
  restore.type = 'button';
  restore.className = 'quiet-button recover';
  restore.textContent = '恢复到输入框';
  restore.addEventListener('click', () => {
    if (!question.value.trim()) question.value = text;
    question.focus();
    question.setSelectionRange(0, question.value.length);
  });
  reply.body.replaceChildren(reason, restore);
}

async function ask(text) {
  const thread = activeThread;
  thread.pending = true;
  thread.messages.push({ role: 'user', content: text });
  welcome.hidden = true;
  notebook.classList.add('with-messages');
  addMessage('user', '你').body.innerHTML = renderReply(text);
  const reply = addMessage('bot', '小刻');
  const thinking = document.createElement('div');
  thinking.id = 'request-status';
  thinking.className = 'thinking';
  thinking.setAttribute('role', 'status');
  reply.body.append(thinking);
  thinking.textContent = '小刻在想……';
  setSending(true);
  scrollToLatest();

  try {
    const result = await askAgent(thread.messages, { session: thread.session });
    if (thread !== activeThread) return;
    const follow = isFollowingReplies();
    thread.messages.push({ role: 'assistant', content: result.reply });
    reply.body.innerHTML = renderReply(result.text);
    addReplyMetadata(reply.message, result);
    if (follow) revealReply(reply.message);
  } catch (error) {
    if (thread !== activeThread) return;
    const follow = isFollowingReplies();
    thread.messages.pop();
    showError(reply, error, text);
    if (follow) revealReply(reply.message);
  } finally {
    if (thread === activeThread) {
      thread.pending = false;
      setSending(false);
    }
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = question.value.trim();
  if (!text || activeThread.pending) return;
  question.value = '';
  if (document.activeElement === send) question.focus({ preventScroll: true });
  ask(text);
});

question.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  form.requestSubmit();
});

document.querySelectorAll('[data-prompt]').forEach((button) => {
  button.addEventListener('click', () => {
    question.value = button.dataset.prompt;
    question.focus();
  });
});

reset.addEventListener('click', () => {
  activeThread = createThread();
  question.value = '';
  log.replaceChildren();
  welcome.hidden = false;
  notebook.classList.remove('with-messages');
  setSending(false);
  question.focus({ preventScroll: true });
});

if (!window.CONFIG?.PROJECT || window.CONFIG.PROJECT === 'ABC234') {
  document.getElementById('config-note').hidden = false;
}
