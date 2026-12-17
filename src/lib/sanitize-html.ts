'use client';

const ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'BR',
  'P',
  'DIV',
  'SPAN',
  'UL',
  'OL',
  'LI',
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent || '');
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toUpperCase();

  // Descarta completamente tags perigosas e seu conteúdo interno
  if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'TEMPLATE'].includes(tag)) {
    return null;
  }

  if (ALLOWED_TAGS.has(tag)) {
    const cleanEl = doc.createElement(tag.toLowerCase());
    el.childNodes.forEach((child) => {
      const sanitizedChild = sanitizeNode(child, doc);
      if (sanitizedChild) cleanEl.appendChild(sanitizedChild);
    });
    return cleanEl;
  }

  // Para outras tags não listadas, preserva apenas o conteúdo textual seguro dos filhos
  const frag = doc.createDocumentFragment();
  el.childNodes.forEach((child) => {
    const sanitizedChild = sanitizeNode(child, doc);
    if (sanitizedChild) frag.appendChild(sanitizedChild);
  });
  return frag;
}

/**
 * Sanitiza HTML de anotações clínicas (evoluções), permitindo apenas formatação
 * básica de texto e bloqueando scripts, atributos inline (onerror/onclick) e XSS.
 */
export function sanitizeClinicalHtml(rawHtml?: string | null): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(rawHtml).replace(/\n/g, '<br />');
  }

  try {
    const parser = new DOMParser();
    const parsed = parser.parseFromString(rawHtml, 'text/html');
    const outDoc = document.implementation.createHTMLDocument('');
    const container = outDoc.createElement('div');

    parsed.body.childNodes.forEach((child) => {
      const clean = sanitizeNode(child, outDoc);
      if (clean) container.appendChild(clean);
    });

    return container.innerHTML;
  } catch {
    return escapeHtml(rawHtml);
  }
}

/**
 * Extrai texto puro de um HTML sem disparar execução de scripts/handlers (ex: img onerror).
 */
export function htmlToPlainTextSafe(rawHtml?: string | null): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  try {
    const parser = new DOMParser();
    const parsed = parser.parseFromString(rawHtml, 'text/html');
    return (parsed.body.textContent || '').trim();
  } catch {
    return rawHtml.replace(/<[^>]+>/g, ' ').trim();
  }
}
