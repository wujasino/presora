const replaceElement = (element: Element, tagName: string, className?: string) => {
  const replacement = element.ownerDocument.createElement(tagName);
  if (className) replacement.className = className;

  while (element.firstChild) {
    replacement.appendChild(element.firstChild);
  }

  element.replaceWith(replacement);
};

export const formatLegalDocument = (html: string): string => {
  const document = new DOMParser().parseFromString(html, 'text/html');

  document.querySelectorAll('style, svg').forEach((element) => element.remove());
  document.querySelectorAll('[style]').forEach((element) => element.removeAttribute('style'));

  document.querySelectorAll('table').forEach((table) => replaceElement(table, 'section', 'legal-document-section'));
  document.querySelectorAll('thead, tbody, tfoot').forEach((group) => replaceElement(group, 'div'));
  document.querySelectorAll('tr').forEach((row) => replaceElement(row, 'section', 'legal-document-row'));
  document.querySelectorAll('th').forEach((heading) => replaceElement(heading, 'h2'));
  document.querySelectorAll('td').forEach((cell) => replaceElement(cell, 'div'));

  document.querySelectorAll('.legal-doc').forEach((element) => element.classList.remove('legal-doc'));
  return `<div class="legal-document">${document.body.innerHTML}</div>`;
};
