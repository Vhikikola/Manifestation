import { useState, useRef, useEffect } from 'react';
import type { CSSProperties, ChangeEvent } from 'react';

// ==========================================
// 🔧 CONFIGURATION
// ==========================================
const FLIER_URL =
  'https://res.cloudinary.com/dmwcoqbmq/image/upload/v1770446527/Rhapsody_manifestation_Squad_Challenge_4_kbmi1b.png';

// --- ICONS ---
const IconUpload = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);
const IconDownload = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const App = () => {
  // STRICT TYPES
  const [frameImage, setFrameImage] = useState<HTMLImageElement | null>(null);
  const [userPhoto, setUserPhoto] = useState<HTMLImageElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 1080, h: 1080 });
  const [transform, setTransform] = useState({ x: 540, y: 540, scale: 1 });
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const lastTouchRef = useRef({ x: 0, y: 0, dist: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Load Flier
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = FLIER_URL;
    img.onload = () => {
      setCanvasSize({ w: img.naturalWidth, h: img.naturalHeight });
      setFrameImage(img);
      setTransform((prev) => ({
        ...prev,
        x: img.naturalWidth / 2,
        y: img.naturalHeight / 2,
      }));
      setLoading(false);
    };
  }, []);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Clear
    ctx.clearRect(0, 0, canvasSize.w, canvasSize.h);

    // 2. Draw User Photo
    if (userPhoto) {
      ctx.save();
      ctx.translate(transform.x, transform.y);
      ctx.scale(transform.scale, transform.scale);
      ctx.drawImage(userPhoto, -userPhoto.width / 2, -userPhoto.height / 2);
      ctx.restore();
    } else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvasSize.w, canvasSize.h);
      ctx.fillStyle = '#ccc';
      ctx.font = 'bold 80px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('PHOTO HERE', canvasSize.w / 2, canvasSize.h / 2);
    }

    // 3. Draw Flier
    if (frameImage) {
      ctx.drawImage(frameImage, 0, 0, canvasSize.w, canvasSize.h);
    }
  }, [frameImage, userPhoto, transform, canvasSize]);

  // Handlers
  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (!event.target?.result) return;
        const img = new Image();
        img.onload = () => {
          setUserPhoto(img);
          const scale = (canvasSize.w * 0.5) / img.width;
          setTransform((prev) => ({ ...prev, scale }));
        };
        img.src = event.target.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Touch Logic Helpers
  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvasSize.w / rect.width;
    const scaleY = canvasSize.h / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const getDistance = (touches: any) => {
    return Math.hypot(
      touches[0].pageX - touches[1].pageX,
      touches[0].pageY - touches[1].pageY
    );
  };

  // Using 'any' type for events to prevent TypeScript strict mode errors
  const handleStart = (e: any) => {
    // Check if it's a touch event
    if (e.touches) {
      if (e.touches.length === 2) {
        lastTouchRef.current = {
          ...lastTouchRef.current,
          dist: getDistance(e.touches),
        };
        return;
      }
      setIsDragging(true);
      const pt = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
      lastTouchRef.current = { ...lastTouchRef.current, x: pt.x, y: pt.y };
    } else {
      // Mouse event
      setIsDragging(true);
      const pt = getCanvasPoint(e.clientX, e.clientY);
      lastTouchRef.current = { ...lastTouchRef.current, x: pt.x, y: pt.y };
    }
  };

  const handleMove = (e: any) => {
    if (e.cancelable) e.preventDefault();

    if (e.touches) {
      if (e.touches.length === 2) {
        const newDist = getDistance(e.touches);
        const oldDist = lastTouchRef.current.dist;
        if (oldDist > 0) {
          const scaleFactor = newDist / oldDist;
          setTransform((prev) => ({
            ...prev,
            scale: prev.scale * scaleFactor,
          }));
        }
        lastTouchRef.current.dist = newDist;
      } else if (isDragging || e.touches.length === 1) {
        const pt = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
        const dx = pt.x - lastTouchRef.current.x;
        const dy = pt.y - lastTouchRef.current.y;
        setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        lastTouchRef.current = { ...lastTouchRef.current, x: pt.x, y: pt.y };
      }
    } else if (isDragging) {
      const pt = getCanvasPoint(e.clientX, e.clientY);
      const dx = pt.x - lastTouchRef.current.x;
      const dy = pt.y - lastTouchRef.current.y;
      setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
      lastTouchRef.current = { ...lastTouchRef.current, x: pt.x, y: pt.y };
    }
  };

  const downloadImage = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `Manifestation-Squad-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png', 1.0);
    link.click();
  };

  // --- STYLES ---
  const styles: { [key: string]: CSSProperties } = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#0f172a',
      fontFamily: 'sans-serif',
      color: 'white',
      padding: '20px',
    },
    title: {
      fontSize: '24px',
      fontWeight: 'bold',
      color: '#facc15',
      textAlign: 'center',
      marginBottom: '20px',
    },
    canvasWrapper: {
      width: '100%',
      maxWidth: '500px',
      border: '4px solid #eab308',
      borderRadius: '12px',
      overflow: 'hidden',
      backgroundColor: '#000',
      marginBottom: '20px',
      display: 'flex',
      justifyContent: 'center',
    },
    canvas: {
      width: '100%',
      height: 'auto',
      display: 'block',
      touchAction: 'none',
    },
    controls: {
      width: '100%',
      maxWidth: '500px',
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      padding: '20px',
      borderRadius: '16px',
      backdropFilter: 'blur(10px)',
    },
    button: {
      width: '100%',
      padding: '16px',
      borderRadius: '12px',
      border: 'none',
      fontWeight: 'bold',
      fontSize: '16px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      marginBottom: '10px',
    },
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>MANIFESTATION SQUAD</h1>

      <div style={styles.canvasWrapper}>
        {loading && <p style={{ padding: 20 }}>Loading Flier...</p>}
        <canvas
          ref={canvasRef}
          width={canvasSize.w}
          height={canvasSize.h}
          style={styles.canvas}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={() => setIsDragging(false)}
        />
      </div>

      <div style={styles.controls}>
        <button
          style={{
            ...styles.button,
            backgroundColor: '#2563eb',
            color: 'white',
          }}
          onClick={() => photoInputRef.current?.click()}
        >
          <IconUpload /> Upload Photo
        </button>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handlePhotoUpload}
        />

        <button
          style={{
            ...styles.button,
            backgroundColor: userPhoto ? '#16a34a' : '#475569',
            color: userPhoto ? 'white' : '#94a3b8',
            cursor: userPhoto ? 'pointer' : 'not-allowed',
          }}
          onClick={downloadImage}
          disabled={!userPhoto}
        >
          <IconDownload /> Download Result
        </button>

        <p
          style={{
            textAlign: 'center',
            fontSize: '12px',
            marginTop: '10px',
            color: '#94a3b8',
          }}
        >
          Pinch to Zoom • Drag to Move
        </p>
      </div>
    </div>
  );
};

export default App;
