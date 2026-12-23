import { applyRollingText } from './link-motion.js';
export function mountBranding() {
  document.querySelectorAll('.bio-compact-footer .bio-footer-links > a').forEach(applyRollingText);
}
