(() => {
  const courseFiles = new Map([
    ['北师大_工程心理学_W1-04.pdf', 'W01–W04'],
    ['北师大_工程心理学_W05-08.pdf', 'W05–W08'],
    ['北师大_工程心理学_W09.pdf', 'W09'],
    ['北师大_工程心理学_W10.pdf', 'W10'],
  ]);

  function courseLink(sourceFile, page, label) {
    const link = document.createElement('a');
    link.className = 'course-citation-page';
    link.textContent = label;
    link.href = `./assets/course-pdfs/${encodeURIComponent(sourceFile)}#page=${page}`;
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }

  const directory = document.getElementById('course-pdfs');
  for (const [sourceFile, week] of courseFiles) {
    const link = courseLink(sourceFile, 1, week);
    link.setAttribute('aria-label', `打开 ${week} 课件 PDF（新标签页）`);
    directory.append(link);
  }

  window.makeCourseCitation = (sourceFile, pages) => {
    const source = String(sourceFile ?? '').trim();
    const citation = document.createElement('span');
    citation.className = 'course-citation';
    if (courseFiles.has(source)) {
      for (const { first, label } of window.parseCoursePages(pages)) {
        const link = courseLink(source, first, label);
        link.setAttribute('aria-label', `打开 ${source}，${label}（新标签页）`);
        citation.append(link);
      }
    }
    if (!citation.childElementCount) citation.textContent = '页码待核对';
    return citation;
  };
})();
