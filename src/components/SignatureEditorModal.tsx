'use client';
import React, { useEffect, useRef, useState } from 'react';
import { PenTool, Upload, Trash2, RotateCcw, X, Check, RefreshCw } from 'lucide-react';

export interface SavedSignature {
  signature: string | null;
  signerName: string | null;
}

// Lightweight client cache so opening multiple invoices doesn't re-fetch every time
let signatureCache: SavedSignature | null = null;
let inflightPromise: Promise<SavedSignature> | null = null;

export async function getInvoiceSignature(force = false): Promise<SavedSignature> {
  if (!force && signatureCache) return signatureCache;
  if (!force && inflightPromise) return inflightPromise;

  inflightPromise = fetch('/api/settings/signature')
    .then(async (res) => {
      if (!res.ok) return { signature: null, signerName: null };
      const data = await res.json();
      signatureCache = {
        signature: data.signature ?? null,
        signerName: data.signerName ?? null,
      };
      return signatureCache;
    })
    .catch(() => ({ signature: null, signerName: null }))
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function setInvoiceSignatureCache(val: SavedSignature) {
  signatureCache = val;
}

/** Trim transparent margins from a canvas and export as a compact PNG data URL. */
function trimCanvasToDataUrl(source: HTMLCanvasElement, padding = 10): string | null {
  const w = source.width;
  const h = source.height;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const { data } = ctx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null; // Blank canvas

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  // Cap max dimensions for fast DB storage & crisp rendering
  const maxOutW = 600;
  const maxOutH = 220;
  const scale = Math.min(1, maxOutW / (cropW + padding * 2), maxOutH / (cropH + padding * 2));
  const outW = Math.max(1, Math.round((cropW + padding * 2) * scale));
  const outH = Math.max(1, Math.round((cropH + padding * 2) * scale));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;

  outCtx.drawImage(
    source,
    minX,
    minY,
    cropW,
    cropH,
    Math.round(padding * scale),
    Math.round(padding * scale),
    Math.round(cropW * scale),
    Math.round(cropH * scale)
  );

  return out.toDataURL('image/png');
}

/** Load an uploaded image file, optionally strip white paper background, and trim/resize to PNG. */
function processUploadedImage(file: File, removeWhiteBg: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return reject(new Error('Canvas unavailable'));

        ctx.drawImage(img, 0, 0, w, h);

        if (removeWhiteBg) {
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          // Smooth threshold: near-white (>= 238) becomes transparent, light gray (185..238) fades smoothly
          for (let i = 0; i < d.length; i += 4) {
            const a = d[i + 3];
            if (a === 0) continue;
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (lum >= 238) {
              d[i + 3] = 0;
            } else if (lum > 180) {
              const factor = (238 - lum) / (238 - 180);
              d[i + 3] = Math.round(a * factor * factor);
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }

        const trimmed = trimCanvasToDataUrl(canvas, 12);
        if (!trimmed) return reject(new Error('Could not detect any signature strokes in the image.'));
        resolve(trimmed);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

interface SignatureEditorModalProps {
  open: boolean;
  initialSignature: string | null;
  initialSignerName: string | null;
  onClose: () => void;
  onSaved: (data: SavedSignature) => void;
}

const INK_COLORS = [
  { label: 'Navy', value: '#0f172a' },
  { label: 'Royal Blue', value: '#1e3a8a' },
  { label: 'Black', value: '#000000' },
];

export default function SignatureEditorModal({
  open,
  initialSignature,
  initialSignerName,
  onClose,
  onSaved,
}: SignatureEditorModalProps) {
  const [tab, setTab] = useState<'draw' | 'upload'>('draw');
  const [inkColor, setInkColor] = useState('#0f172a');
  const [strokeWidth, setStrokeWidth] = useState(2.6);
  const [hasDrawn, setHasDrawn] = useState(false);

  const [rawFile, setRawFile] = useState<File | null>(null);
  const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [processingFile, setProcessingFile] = useState(false);

  const [signerName, setSignerName] = useState(initialSignerName || '');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (open) {
      setSignerName(initialSignerName || '');
      setHasDrawn(false);
      setRawFile(null);
      setUploadedPreview(null);
      setError('');
      setTab('draw');
    }
  }, [open, initialSignerName]);

  // Initialize high-DPI canvas when draw tab is visible
  useEffect(() => {
    if (!open || tab !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    setHasDrawn(false);
  }, [open, tab]);

  // Re-process uploaded image when removeWhiteBg toggles
  useEffect(() => {
    if (!rawFile) return;
    let cancelled = false;
    setProcessingFile(true);
    setError('');
    processUploadedImage(rawFile, removeWhiteBg)
      .then((dataUrl) => {
        if (!cancelled) setUploadedPreview(dataUrl);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err.message || 'Failed to process image');
      })
      .finally(() => {
        if (!cancelled) setProcessingFile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [rawFile, removeWhiteBg]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      setHasDrawn(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    e.preventDefault();
    const pt = getPoint(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    setHasDrawn(false);
    setError('');
  };

  const handleSave = async () => {
    setError('');
    let signatureToSave: string | undefined = undefined;

    if (tab === 'draw' && hasDrawn && canvasRef.current) {
      const trimmed = trimCanvasToDataUrl(canvasRef.current, 12);
      if (!trimmed) {
        setError('Please draw your signature first.');
        return;
      }
      signatureToSave = trimmed;
    } else if (tab === 'upload' && uploadedPreview) {
      signatureToSave = uploadedPreview;
    } else if (!initialSignature) {
      setError(tab === 'draw' ? 'Please draw your signature before saving.' : 'Please choose a signature image first.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings/signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(signatureToSave !== undefined ? { signature: signatureToSave } : {}),
          signerName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save signature');

      const saved: SavedSignature = {
        signature: data.signature ?? null,
        signerName: data.signerName ?? null,
      };
      setInvoiceSignatureCache(saved);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save signature');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    setError('');
    try {
      const res = await fetch('/api/settings/signature', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove signature');

      const saved: SavedSignature = {
        signature: null,
        signerName: signerName.trim() || initialSignerName || null,
      };
      setInvoiceSignatureCache(saved);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to remove signature');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className="no-print"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 10, 20, 0.82)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 300,
        padding: '1rem',
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '500px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '1.5rem',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PenTool size={17} color="var(--primary)" /> Digital Signature
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Automatically appears under <strong>Prepared By</strong> on all invoices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.06)', border: 'none', width: 32, height: 32, borderRadius: 8, cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.35rem',
          padding: '0.25rem',
          borderRadius: '10px',
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid var(--border)',
          marginBottom: '1rem',
        }}>
          <button
            type="button"
            onClick={() => { setTab('draw'); setError(''); }}
            style={{
              height: '36px',
              borderRadius: '7px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: tab === 'draw' ? 'var(--primary)' : 'transparent',
              color: tab === 'draw' ? '#0b0f19' : 'var(--text-muted)',
            }}
          >
            <PenTool size={14} /> Draw Signature
          </button>
          <button
            type="button"
            onClick={() => { setTab('upload'); setError(''); }}
            style={{
              height: '36px',
              borderRadius: '7px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: tab === 'upload' ? 'var(--primary)' : 'transparent',
              color: tab === 'upload' ? '#0b0f19' : 'var(--text-muted)',
            }}
          >
            <Upload size={14} /> Upload Image
          </button>
        </div>

        {/* Draw Tab */}
        {tab === 'draw' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {INK_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setInkColor(c.value)}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: c.value,
                      border: inkColor === c.value ? '2px solid var(--primary-light)' : '2px solid rgba(255,255,255,0.2)',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
                <select
                  className="input"
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(parseFloat(e.target.value))}
                  style={{ height: '28px', width: 'auto', fontSize: '0.74rem', padding: '0 1.75rem 0 0.5rem', marginLeft: '0.25rem' }}
                >
                  <option value={1.8}>Fine</option>
                  <option value={2.6}>Medium</option>
                  <option value={3.8}>Bold</option>
                </select>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={clearCanvas}
                style={{ height: '28px', fontSize: '0.74rem', padding: '0 0.6rem' }}
              >
                <RotateCcw size={12} /> Clear
              </button>
            </div>

            <div style={{
              position: 'relative',
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              overflow: 'hidden',
              height: '165px',
            }}>
              {!hasDrawn && (
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  color: '#94a3b8',
                  fontSize: '0.82rem',
                }}>
                  <span>Sign here using mouse or finger</span>
                  <div style={{ width: '65%', borderBottom: '1px dashed #cbd5e1', marginTop: '1.75rem' }} />
                </div>
              )}
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  touchAction: 'none',
                  cursor: 'crosshair',
                }}
              />
            </div>
          </div>
        )}

        {/* Upload Tab */}
        {tab === 'upload' && (
          <div>
            <input
              type="file"
              id="sig-upload-input"
              accept="image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setRawFile(f);
                e.target.value = '';
              }}
            />
            <label
              htmlFor="sig-upload-input"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '135px',
                borderRadius: '8px',
                border: '1.5px dashed var(--border)',
                background: 'rgba(255,255,255,0.02)',
                cursor: 'pointer',
                padding: '1rem',
                textAlign: 'center',
                gap: '0.4rem',
              }}
            >
              {processingFile ? (
                <RefreshCw size={22} className="animate-spin" color="var(--primary)" />
              ) : uploadedPreview ? (
                <div style={{ background: '#ffffff', padding: '0.75rem 1.25rem', borderRadius: '6px', border: '1px solid #cbd5e1', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <img src={uploadedPreview} alt="Signature preview" style={{ maxHeight: '72px', maxWidth: '100%', objectFit: 'contain' }} />
                  <div style={{ width: '55%', borderTop: '1px solid #94a3b8', marginTop: '0.35rem', paddingTop: '0.2rem', fontSize: '0.68rem', color: '#475569' }}>
                    Prepared By
                  </div>
                </div>
              ) : (
                <>
                  <Upload size={22} color="var(--primary)" />
                  <span style={{ fontSize: '0.84rem', fontWeight: 500 }}>Click to upload signature image</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>PNG (transparent) or JPG photo on white paper</span>
                </>
              )}
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.6rem', fontSize: '0.78rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={removeWhiteBg}
                onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                style={{ accentColor: 'var(--primary)' }}
              />
              Auto-remove white paper background
            </label>
          </div>
        )}

        {/* Current saved preview (if exists and user hasn't drawn/uploaded a new one yet) */}
        {initialSignature && !hasDrawn && !uploadedPreview && (
          <div style={{ marginTop: '0.9rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Currently Saved Signature:</div>
            <div style={{ background: '#ffffff', borderRadius: '6px', padding: '0.5rem 0.75rem', border: '1px solid #cbd5e1', display: 'flex', justifyContent: 'center' }}>
              <img src={initialSignature} alt="Saved signature" style={{ maxHeight: '46px', maxWidth: '200px', objectFit: 'contain' }} />
            </div>
          </div>
        )}

        {/* Optional Signer Name */}
        <div style={{ marginTop: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            Signer Name (Optional)
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g. Md. Ariful Islam"
            value={signerName}
            onChange={(e) => setSignerName(e.target.value)}
            maxLength={100}
            style={{ height: '38px' }}
          />
        </div>

        {error && (
          <div style={{ marginTop: '0.85rem', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', fontSize: '0.8rem' }}>
            {error}
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {initialSignature ? (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleRemove}
              disabled={removing || saving}
              style={{ height: '36px', fontSize: '0.78rem', padding: '0 0.75rem', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
            >
              {removing ? <RefreshCw size={13} className="animate-spin" /> : <Trash2 size={13} />} Remove
            </button>
          ) : <div />}

          <div style={{ display: 'flex', gap: '0.55rem' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} style={{ height: '36px', fontSize: '0.8rem' }}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || removing || processingFile}
              style={{ height: '36px', fontSize: '0.8rem' }}
            >
              {saving ? <RefreshCw size={13} className="animate-spin" /> : <Check size={14} />}
              {saving ? 'Saving...' : 'Save Signature'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
