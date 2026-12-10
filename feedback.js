/* 完成体验后填写反馈：标准 SUS（10 题 5 点李克特）+ 信任评分 + 总结，导出为文件。 */
(() => {
  const dialog = document.getElementById('feedback-dialog');
  const openButton = document.getElementById('feedback-open');
  const closeButton = document.getElementById('feedback-close');
  const form = document.getElementById('feedback-form');
  const susList = document.getElementById('sus-list');
  const trustSlider = document.getElementById('trust-slider');
  const trustValue = document.getElementById('trust-value');
  const summary = document.getElementById('feedback-summary');
  const status = document.getElementById('feedback-status');
  const progress = document.getElementById('feedback-progress');
  const exportButton = document.getElementById('feedback-export');

  // 标准 SUS 10 题。奇数题为正向，偶数题为反向（记分时反转）。
  const SUS_ITEMS = [
    '我愿意经常使用「小刻的观察手册」。',
    '我觉得它不必要地复杂。',
    '我觉得它很容易使用。',
    '我觉得我需要有人帮助才能使用它。',
    '我觉得它的各项功能整合得很好。',
    '我觉得它的不同功能之间有很多不一致。',
    '我觉得大多数人都能很快学会使用它。',
    '我觉得它用起来很麻烦。',
    '在使用它时，我感到很有信心。',
    '我需要先学很多东西，才能开始用它。',
  ];
  const LIKERT_OPTIONS = ['强烈反对', '反对', '中立', '同意', '强烈同意'];
  const storageKey = 'engpsy-xiaoke-feedback:v1';

  function readStored() {
    try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; }
  }

  function saveStored(data) {
    try { localStorage.setItem(storageKey, JSON.stringify(data)); return true; }
    catch { return false; }
  }

  function makeSusItems() {
    SUS_ITEMS.forEach((text, index) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'sus-item';
      const legend = document.createElement('legend');
      legend.textContent = `${index + 1}. ${text}`;
      fieldset.append(legend);

      const options = document.createElement('div');
      options.className = 'sus-options';
      options.setAttribute('role', 'radiogroup');
      options.setAttribute('aria-label', text);

      LIKERT_OPTIONS.forEach((label, value) => {
        const id = `sus-${index}-${value}`;
        const wrap = document.createElement('label');
        wrap.className = 'sus-option';
        wrap.htmlFor = id;

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `sus-${index}`;
        radio.value = String(value);
        radio.id = id;
        radio.addEventListener('change', updateProgress);
        wrap.append(radio, document.createTextNode(label));
        options.append(wrap);
      });

      fieldset.append(options);
      susList.append(fieldset);
    });
  }

  function susScore(answers) {
    if (!answers || answers.length !== SUS_ITEMS.length) return null;
    let total = 0;
    answers.forEach((value, index) => {
      // 奇数题（第 1、3、5、7、9 题，index 为偶数）正向：分值 - 1
      // 偶数题（第 2、4、6、8、10 题，index 为奇数）反向：5 - 分值
      const score = index % 2 === 0 ? value - 1 : 5 - value;
      total += score;
    });
    return total * 2.5; // 满分 40 → ×2.5 → 0–100
  }

  function susGrade(score) {
    if (score == null) return '未完成';
    if (score >= 85) return 'A（优秀）';
    if (score >= 70) return 'B（良好）';
    if (score >= 50) return 'C（一般）';
    if (score >= 25) return 'D（较差）';
    return 'F（很差）';
  }

  function collectAnswers() {
    const answers = [];
    for (let i = 0; i < SUS_ITEMS.length; i++) {
      const checked = susList.querySelector(`input[name="sus-${i}"]:checked`);
      answers.push(checked ? Number(checked.value) : null);
    }
    return answers;
  }

  function answeredCount(answers) {
    return answers.filter((value) => value != null).length;
  }

  function updateProgress() {
    const answers = collectAnswers();
    const answered = answeredCount(answers);
    progress.textContent = answered === SUS_ITEMS.length
      ? '已全部作答，可以导出。'
      : `已作答 ${answered}/${SUS_ITEMS.length}。`;
    status.textContent = '';
  }

  function buildExportData() {
    const answers = collectAnswers();
    const sus = susScore(answers);
    const trust = Number(trustSlider.value);
    return {
      meta: {
        title: '小刻的观察手册 · 体验反馈',
        exportedAt: new Date().toISOString(),
        version: '1.0',
      },
      sus: {
        answers: answers.map((value, index) => ({
          item: index + 1,
          statement: SUS_ITEMS[index],
          value: value == null ? null : value + 1, // 导出时用 1–5 表示
          label: value == null ? null : LIKERT_OPTIONS[value],
        })),
        score: sus,
        grade: susGrade(sus),
      },
      trust: {
        score: trust,
        max: 10,
      },
      summary: summary.value.trim(),
    };
  }

  function toHumanReadable(data) {
    const lines = [];
    lines.push('小刻的观察手册 · 体验反馈');
    lines.push(`导出时间：${data.meta.exportedAt}`);
    lines.push('');
    lines.push('—— 系统可用性（SUS，0–100）——');
    data.sus.answers.forEach((a) => {
      lines.push(`${a.item}. ${a.statement}`);
      lines.push(`   ${a.label ?? '（未作答）'}`);
    });
    lines.push(`SUS 得分：${data.sus.score == null ? '未完成' : data.sus.score.toFixed(1)}（${data.sus.grade}）`);
    lines.push('');
    lines.push(`—— 信任评分 ——`);
    lines.push(`总体信任：${data.trust.score} / ${data.trust.max}`);
    lines.push('');
    lines.push('—— 总结与问题 ——');
    lines.push(data.summary || '（未填写）');
    lines.push('');
    return lines.join('\n');
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  let warnedIncomplete = false;

  function exportFeedback() {
    const data = buildExportData();
    const answered = answeredCount(data.sus.answers.map((a) => a.value == null ? null : a.value - 1));
    if (answered < SUS_ITEMS.length && !warnedIncomplete) {
      warnedIncomplete = true;
      status.textContent = `还有 ${SUS_ITEMS.length - answered} 题未作答。再点一次「导出反馈文件」即可带未完成项导出。`;
      return;
    }
    warnedIncomplete = false;
    saveStored(data);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `xiaoke-feedback-${stamp}.json`;
    download(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
    status.textContent = `已导出 ${filename}，感谢你的反馈！`;
    progress.textContent = '反馈已导出。';
  }

  function openFeedback() {
    dialog.showModal();
    updateProgress();
  }

  function resetFeedback() {
    susList.querySelectorAll('input[type="radio"]').forEach((input) => { input.checked = false; });
    trustSlider.value = '8';
    trustValue.textContent = '8 / 10';
    summary.value = '';
    status.textContent = '';
    updateProgress();
  }

  openButton.addEventListener('click', openFeedback);
  closeButton.addEventListener('click', () => dialog.close());
  exportButton.addEventListener('click', exportFeedback);
  trustSlider.addEventListener('input', () => { trustValue.textContent = `${trustSlider.value} / 10`; });

  // 关闭时保留已填内容，方便再次打开继续；显式「重置」不提供，避免误清。
  dialog.addEventListener('close', () => { if (document.activeElement === closeButton) openButton.focus(); });

  makeSusItems();
  updateProgress();
})();
