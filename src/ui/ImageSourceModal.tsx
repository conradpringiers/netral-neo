import { Image as ImageIcon, Link2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { host } from '../host';
import { useAppStore } from '../state/store';
import { Modal } from './Modal';

const URL_RE = /^(https?:\/\/|data:image\/)/i;

export function ImageSourceModal() {
  const prompt = useAppStore((state) => state.imagePrompt);
  const resolveImage = useAppStore((state) => state.resolveImage);
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setUrl('');
    setError(null);
    setBusy(false);
    setPreviewFailed(false);
  }, [prompt?.id]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [url]);

  if (!prompt) return null;

  const close = (asset: { src: string; alt?: string } | null) => {
    setUrl('');
    setError(null);
    setBusy(false);
    setPreviewFailed(false);
    resolveImage(asset);
  };

  const upload = async () => {
    setError(null);
    setBusy(true);
    try {
      const picked = await host.pickImage();
      if (!picked) {
        setBusy(false);
        return;
      }
      close({ src: picked.dataUrl, alt: picked.name });
    } catch (uploadError) {
      setBusy(false);
      setError(
        uploadError instanceof Error ? uploadError.message : 'Could not read that image.',
      );
    }
  };

  const useUrl = () => {
    const value = url.trim();
    if (!value) {
      setError('Paste an image URL first.');
      return;
    }
    if (!URL_RE.test(value)) {
      setError('Use an http(s) image URL, or a data:image URL.');
      return;
    }
    close({ src: value });
  };

  const canPreview = URL_RE.test(url.trim());

  return (
    <Modal
      open
      onClose={() => close(null)}
      title={prompt.title}
      description="Upload a file, or paste an image URL. Online images are linked, not copied into the document."
      width={540}
      footer={
        <button type="button" className="btn btn-sm" onClick={() => close(null)}>
          Cancel
        </button>
      }
    >
      <div className="image-source">
        <button
          type="button"
          className="image-source-upload"
          onClick={() => void upload()}
          disabled={busy}
        >
          <span className="image-source-upload-icon">
            <Upload size={17} />
          </span>
          <span className="image-source-upload-text">
            <strong>{busy ? 'Reading image…' : 'Upload from computer'}</strong>
            <small>Stored inside the document</small>
          </span>
        </button>

        <div className="image-source-or">
          <span>or</span>
        </div>

        <div className="image-source-url">
          <input
            className="field-input"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                useUrl();
              }
            }}
            placeholder="https://…/photo.jpg"
            spellCheck={false}
            aria-label="Image URL"
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={useUrl}>
            <Link2 size={13} /> Use URL
          </button>
        </div>

        {canPreview ? (
          <div className="image-source-preview">
            {previewFailed ? (
              <span className="image-source-preview-fail">
                <ImageIcon size={15} /> Preview unavailable — the host may block hotlinking.
              </span>
            ) : (
              <img src={url.trim()} alt="" onError={() => setPreviewFailed(true)} />
            )}
          </div>
        ) : null}

        {error ? <p className="ai-error">{error}</p> : null}

        <p className="image-source-hint">
          Online images stay on their original server, so documents stay small and exports keep
          the link. If an image disappears or hotlinking is blocked, the page will show a broken
          image.
        </p>
      </div>
    </Modal>
  );
}
