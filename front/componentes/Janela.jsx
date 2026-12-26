'use client';
import { useEffect, useRef } from 'react';

export default function Janela({ rotulo, fecha, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={rotulo} onClose={fecha} onMouseDown={(e) => e.target === ref.current && ref.current.close()}>
      {children}
    </dialog>
  );
}
