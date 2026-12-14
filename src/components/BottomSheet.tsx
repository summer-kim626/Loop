import { useEffect, useId, type ReactNode } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  dashed?: boolean;
}

export function BottomSheet({ title, onClose, children, dashed }: Props) {
  const id = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`sheet${dashed ? ' dashed' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id}
        onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="row between">
          <h2 className="sheet-title" id={id}>{title}</h2>
          <button type="button" className="link-btn" onClick={onClose}>닫기</button>
        </div>
        {children}
      </div>
    </div>
  );
}
