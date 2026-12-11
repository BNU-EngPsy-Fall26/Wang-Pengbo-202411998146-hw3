/* 首次欢迎页和可跳过的使用导览。 */
(() => {
  const guide = document.getElementById('guide-dialog');
  const guideButton = document.getElementById('guide-open');
  const question = document.getElementById('q');
  const tour = document.getElementById('tour-dialog');
  const highlight = document.getElementById('tour-highlight');
  const panel = document.getElementById('tour-panel');
  const progress = document.getElementById('tour-progress');
  const title = document.getElementById('tour-title');
  const description = document.getElementById('tour-text');
  const previous = document.getElementById('tour-prev');
  const next = document.getElementById('tour-next');
  const skip = document.getElementById('tour-skip');
  const seenKey = 'engpsy-xiaoke-guide:v1';
  const steps = [
    {
      target: question,
      title: '从这里问小刻',
      description: '在输入框写下问题，再点「发送」。首屏的示例也能填进这里。没听懂时，接着说「能讲简单一点吗？」',
    },
    {
      target: document.getElementById('browse-cards'),
      title: '知识卡和课件在这里',
      description: '点「知识卡与课件」可以按周浏览。回答里的页码能跳到课件原页，打开过知识卡后还可以接着复习。',
    },
    {
      target: document.getElementById('feedback-open'),
      title: '用过后，来留个反馈',
      description: '体验结束后，点顶部的「填写反馈」，可以评价好不好用、信不信任回答，再导出反馈文件。',
    },
  ];
  let stepIndex = 0;
  let positionFrame = 0;

  function clamp(number, min, max) {
    return Math.max(min, Math.min(number, max));
  }

  function placeTour() {
    if (!tour.open) return;
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const target = steps[stepIndex].target.getBoundingClientRect();
    const margin = 12;
    const gap = 12;
    const pad = 5;
    const left = clamp(target.left - pad, 0, width);
    const right = clamp(target.right + pad, 0, width);
    const top = clamp(target.top - pad, 0, height);
    const bottom = clamp(target.bottom + pad, 0, height);
    Object.assign(highlight.style, {
      left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px',
    });

    panel.style.maxHeight = '';
    const { offsetWidth: panelWidth, offsetHeight: panelHeight } = panel;
    const spaceAbove = top - gap - margin;
    const spaceBelow = height - bottom - gap - margin;
    const spaceLeft = left - gap - margin;
    const spaceRight = width - right - gap - margin;
    const fitsVertically = Math.max(spaceAbove, spaceBelow) >= panelHeight;
    const fitsBeside = Math.max(spaceLeft, spaceRight) >= panelWidth;
    if (!fitsVertically && fitsBeside) {
      panel.style.maxHeight = height - margin * 2 + 'px';
      panel.style.left = (spaceRight >= panelWidth ? right + gap : left - gap - panelWidth) + 'px';
      panel.style.top = clamp((top + bottom - panel.offsetHeight) / 2, margin, height - margin - panel.offsetHeight) + 'px';
      return;
    }

    const below = spaceBelow >= panelHeight || (spaceAbove < panelHeight && spaceBelow >= spaceAbove);
    panel.style.maxHeight = Math.max(0, below ? spaceBelow : spaceAbove) + 'px';
    panel.style.left = clamp((left + right - panelWidth) / 2, margin, width - margin - panelWidth) + 'px';
    panel.style.top = clamp(below ? bottom + gap : top - gap - panel.offsetHeight, margin, height - margin - panel.offsetHeight) + 'px';
  }

  function revealTarget() {
    steps[stepIndex].target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    placeTour();
  }

  function showStep(index) {
    stepIndex = index;
    const step = steps[index];
    progress.textContent = `第 ${index + 1} 步，共 ${steps.length} 步`;
    title.textContent = step.title;
    description.textContent = step.description;
    previous.hidden = index === 0;
    next.textContent = index === steps.length - 1 ? '完成指引' : '下一步';
    if (!tour.open) {
      tour.returnValue = '';
      tour.showModal();
    }
    revealTarget();
    title.focus({ preventScroll: true });
    title.parentElement.scrollTop = 0;
  }

  function openGuide() {
    guide.returnValue = '';
    guide.showModal();
    guide.scrollTop = 0;
  }

  guideButton.addEventListener('click', openGuide);
  guide.addEventListener('close', () => {
    try { localStorage.setItem(seenKey, 'seen'); } catch { /* 存储受限时仍可使用指引。 */ }
    if (guide.returnValue === 'start') showStep(0);
    else guideButton.focus({ preventScroll: true });
  });

  previous.addEventListener('click', () => showStep(stepIndex - 1));
  next.addEventListener('click', () => {
    if (stepIndex === steps.length - 1) tour.close('finished');
    else showStep(stepIndex + 1);
  });
  skip.addEventListener('click', () => tour.close('skipped'));
  tour.addEventListener('close', () => {
    if (tour.returnValue === 'finished') question.focus();
    else guideButton.focus();
  });

  window.addEventListener('scroll', () => {
    if (!tour.open || positionFrame) return;
    positionFrame = requestAnimationFrame(() => {
      positionFrame = 0;
      placeTour();
    });
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (tour.open) revealTarget();
  });

  let seen = false;
  try { seen = localStorage.getItem(seenKey) === 'seen'; } catch { /* 允许本次打开指引。 */ }
  if (!seen) openGuide();
})();
