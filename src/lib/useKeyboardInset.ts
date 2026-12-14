import { useEffect, useState } from 'react';

/** 키보드로 가려진 화면 아래쪽 높이(px). 키보드가 없으면 0 (add-purchase-input design 위험 대응) */
export function keyboardInset(innerHeight: number, vv: { height: number; offsetTop: number }): number {
  const h = innerHeight - vv.height - vv.offsetTop;
  return h > 120 ? Math.round(h) : 0; // 주소창 접힘 같은 작은 변화는 무시
}

export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setInset(keyboardInset(window.innerHeight, vv));
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}
