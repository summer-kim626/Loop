/** 요소가 50% 이상, 1초 이상 보이면 한 번 부른다 (REQ-148 simulator_view) */
export const SEEN_MS = 1000;

export function onSeen(el: Element, callback: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const io = new IntersectionObserver((entries) => {
    clearTimeout(timer);
    if (entries[entries.length - 1].intersectionRatio < 0.5) return;
    timer = setTimeout(() => { io.disconnect(); callback(); }, SEEN_MS);
  }, { threshold: 0.5 });
  io.observe(el);
  return () => { clearTimeout(timer); io.disconnect(); };
}
