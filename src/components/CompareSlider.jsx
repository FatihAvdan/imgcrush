import { useState, useRef, useCallback, useEffect } from 'react';

export default function CompareSlider({
  originalUrl,
  processedUrl,
  originalLabel,
  processedLabel,
  savedPct,
}) {
  const [splitPos, setSplitPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [panning, setPanning] = useState(false);
  const [origErr, setOrigErr] = useState(false);
  const [procErr, setProcErr] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const containerRef = useRef(null);

  const handleSplitMouseDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (dragging) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPos(Math.max(5, Math.min(95, x)));
    }
    if (panning) {
      setPan({
        x: dragStart.current.panX + (e.clientX - dragStart.current.x) / zoom,
        y: dragStart.current.panY + (e.clientY - dragStart.current.y) / zoom,
      });
    }
  }, [dragging, panning, zoom]);

  const handleMouseUp = useCallback(() => {
    setDragging(false);
    setPanning(false);
  }, []);

  const handleBgMouseDown = useCallback((e) => {
    if (e.target.closest('[data-slider-handle]')) return;
    if (zoom <= 1) return;
    e.preventDefault();
    setPanning(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  }, [zoom, pan]);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = (e.clientX - rect.left) / rect.width - 0.5;
      const cy = (e.clientY - rect.top) / rect.height - 0.5;
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setZoom((z) => {
        const newZoom = Math.max(1, Math.min(5, z + delta));
        const zoomDelta = newZoom - z;
        setPan((prev) => ({
          x: prev.x - cx * zoomDelta * 200,
          y: prev.y - cy * zoomDelta * 200,
        }));
        return newZoom;
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const imgTransform = `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`;

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        position: 'relative',
        overflow: 'hidden',
        cursor: dragging ? 'ew-resize' : panning ? 'grabbing' : zoom > 1 ? 'grab' : 'default',
        background: '#111 url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22%3E%3Crect width=%2210%22 height=%2210%22 fill=%22%231a1a1a%22/%3E%3Crect x=%2210%22 y=%2210%22 width=%2210%22 height=%2210%22 fill=%22%231a1a1a%22/%3E%3C/svg%3E")',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 0,
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onMouseDown={handleBgMouseDown}
    >
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
        {procErr ? (
          <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>ⓘ</div>
        ) : (
          <img
            src={processedUrl || originalUrl}
            alt="Processed"
            style={{
              transform: imgTransform,
              transformOrigin: 'center center',
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
            }}
            draggable={false}
            onError={() => setProcErr(true)}
          />
        )}
      </div>

      <div style={{
        position: 'absolute',
        inset: 0,
        clipPath: `inset(0 ${100 - splitPos}% 0 0)`,
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {origErr ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>ⓘ</div>
          ) : (
            <img
              src={originalUrl}
              alt="Original"
              style={{
                transform: imgTransform,
                transformOrigin: 'center center',
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
              }}
              draggable={false}
              onError={() => setOrigErr(true)}
            />
          )}
        </div>
      </div>

      <div
        data-slider-handle
        onMouseDown={handleSplitMouseDown}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${splitPos}%`,
          width: '3px',
          background: 'var(--accent)',
          cursor: 'ew-resize',
          transform: 'translateX(-50%)',
          zIndex: 2,
          boxShadow: '0 0 8px rgba(96, 96, 255, 0.5)',
        }}
      >
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          background: 'var(--accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: '14px',
          boxShadow: 'var(--shadow-md)',
        }}>
          ⇔
        </div>
      </div>

      <div style={{
        position: 'absolute',
        top: '10px',
        left: '12px',
        fontSize: 'var(--font-size-xs)',
        padding: '3px 8px',
        borderRadius: 'var(--radius-sm)',
        background: 'rgba(0,0,0,0.7)',
        color: 'var(--text-secondary)',
        pointerEvents: 'none',
        zIndex: 3,
      }}>
        {originalLabel}
      </div>

      <div style={{
        position: 'absolute',
        top: '10px',
        right: '12px',
        fontSize: 'var(--font-size-xs)',
        padding: '3px 8px',
        borderRadius: 'var(--radius-sm)',
        background: 'rgba(0,0,0,0.7)',
        color: processedUrl === originalUrl ? 'var(--text-secondary)' : 'var(--text-success)',
        pointerEvents: 'none',
        zIndex: 3,
      }}>
        {processedLabel}
        {savedPct > 0 && <span> (-{savedPct}%)</span>}
      </div>

      {zoom > 1 && (
        <div style={{
          position: 'absolute',
          bottom: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(0,0,0,0.8)',
          borderRadius: 'var(--radius-md)',
          padding: '4px 12px',
          zIndex: 5,
        }}>
          <button
            onClick={(e) => { e.stopPropagation(); setZoom((z) => Math.max(1, z - 0.25)); }}
            style={{
              background: 'none', border: 'none', color: '#fff', cursor: 'pointer',
              fontSize: '16px', padding: '2px 4px', lineHeight: 1,
            }}
          >−</button>
          <span style={{ color: '#fff', fontSize: 'var(--font-size-sm)', minWidth: '40px', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); setZoom((z) => Math.min(5, z + 0.25)); }}
            style={{
              background: 'none', border: 'none', color: '#fff', cursor: 'pointer',
              fontSize: '16px', padding: '2px 4px', lineHeight: 1,
            }}
          >+</button>
          <button
            onClick={(e) => { e.stopPropagation(); resetZoom(); }}
            style={{
              background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer',
              fontSize: 'var(--font-size-xs)', padding: '2px 4px',
            }}
          >↺</button>
        </div>
      )}
    </div>
  );
}
