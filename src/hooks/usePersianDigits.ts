import { useEffect } from 'react';

const englishToPersianMap: { [key: string]: string } = {
  '0': '۰', '1': '۱', '2': '۲', '3': '۳', '4': '۴',
  '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹'
};

const abbreviationMap: { [key: string]: string } = {
  'k': ' هزار',
  'm': ' میلیون',
  'b': ' میلیارد',
  't': ' تریلیون'
};

const BLOCKED_TAGS = new Set([
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'KBD',
  'SAMP',
]);

function isBlockedElement(el: Element): boolean {
  const tag = el.tagName?.toUpperCase();
  if (tag && BLOCKED_TAGS.has(tag)) {
    return true;
  }
  if (el.classList && el.classList.contains('en-num')) {
    return true;
  }
  if (el.hasAttribute('data-en-num')) {
    return true;
  }
  const editable = el.getAttribute('contenteditable');
  if (editable === '' || editable === 'true') {
    return true;
  }
  return false;
}

function getNodeConversionContext(
  node: Node,
  abbrSelectors: string[]
): { allowed: boolean; expandAbbreviations: boolean } {
  let current: Node | null = node;
  let expandAbbreviations = false;

  while (current && current !== document.documentElement) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const el = current as Element;
      if (isBlockedElement(el)) {
        return { allowed: false, expandAbbreviations: false };
      }
      if (!expandAbbreviations && abbrSelectors.length > 0 && el.matches) {
        for (const selector of abbrSelectors) {
          if (el.matches(selector)) {
            expandAbbreviations = true;
            break;
          }
        }
      }
    }
    current = current.parentNode;
  }

  return { allowed: true, expandAbbreviations };
}

function convertTextNode(node: Node, expandAbbreviations: boolean) {
  if (!node.nodeValue) return;
  // Fast check: does it contain any ASCII digit?
  if (!/\d/.test(node.nodeValue)) return;

  let text = node.nodeValue;

  // Replace compact metric abbreviations (e.g. 100k -> 100 هزار, 1.5M -> 1.5 میلیون)
  // only inside explicitly opted-in metric containers (.fa-num / .persian-digits).
  if (expandAbbreviations) {
    text = text.replace(/([\d.,]+)\s*([kKmMBbTt])\b/g, (match, numberPart, suffix) => {
      const translatedSuffix = abbreviationMap[suffix.toLowerCase()];
      // Wrap in RLE (\u202B) and PDF (\u202C) to force RTL rendering of the number and word,
      // ensuring the word (e.g., میلیون) appears on the left of the number visually.
      return translatedSuffix ? `\u202B${numberPart}${translatedSuffix}\u202C` : match;
    });
  }

  // Replace ASCII digits with Persian digits, BUT skip tokens containing Latin letters.
  // This ensures codes like "ESP-32", emails, filenames, and "A1" keep their English digits.
  text = text.replace(/(\S+)/g, (word) => {
    if (/[a-zA-Z]/.test(word)) {
      return word;
    }
    return word.replace(/\d/g, (match) => englishToPersianMap[match] || match);
  });

  if (text !== node.nodeValue) {
    node.nodeValue = text;
  }
}

const DEFAULT_ABBR_SELECTORS = ['.fa-num', '.persian-digits'];

export function usePersianDigits(enabled: boolean = true, selectors: string[] = DEFAULT_ABBR_SELECTORS) {
  useEffect(() => {
    if (!enabled || !document.body) return;

    const processNode = (node: Node, inheritedAbbr: boolean = false) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const ctx = getNodeConversionContext(node, selectors);
        if (!ctx.allowed) return;
        convertTextNode(node, inheritedAbbr || ctx.expandAbbreviations);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        if (isBlockedElement(el)) return;
        let nextAbbr = inheritedAbbr;
        if (!nextAbbr && selectors.length > 0 && el.matches) {
          for (const selector of selectors) {
            if (el.matches(selector)) {
              nextAbbr = true;
              break;
            }
          }
        }
        node.childNodes.forEach((child) => processNode(child, nextAbbr));
      }
    };

    // 1. Initial global pass across document.body (includes portals, tooltips, guides, tables, modals)
    processNode(document.body);

    // 2. Watch for dynamic DOM changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            processNode(node);
          });
        } else if (mutation.type === 'characterData') {
          if (mutation.target.nodeType === Node.TEXT_NODE) {
            const ctx = getNodeConversionContext(mutation.target, selectors);
            if (!ctx.allowed) return;
            convertTextNode(mutation.target, ctx.expandAbbreviations);
          }
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => observer.disconnect();
  }, [enabled]);
}
