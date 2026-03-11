import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadAndGenerate } from './utils/api';
import styles from './App.module.css';

// ─── Icons (inline SVG) ───────────────────────────────────────────────────────
const UploadIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);
const FileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
  </svg>
);
const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const STATES = { IDLE: 'idle', UPLOADING: 'uploading', PROCESSING: 'processing', SUCCESS: 'success', ERROR: 'error' };

export default function App() {
  const [file, setFile] = useState(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(STATES.IDLE);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) {
      setFile(accepted[0]);
      setStatus(STATES.IDLE);
      setError('');
      setStep(2);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'application/vnd.ms-excel': ['.xls'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
    onDropRejected: (fileRejections) => {
      const msg = fileRejections[0]?.errors[0]?.message || 'Invalid file';
      setError(msg);
    },
  });

  const removeFile = (e) => {
    e.stopPropagation();
    setFile(null);
    setStep(1);
    setStatus(STATES.IDLE);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !email) return;

    setStatus(STATES.UPLOADING);
    setProgress(0);
    setError('');

    try {
      const data = await uploadAndGenerate(file, email, (pct) => {
        setProgress(pct);
        if (pct === 100) setStatus(STATES.PROCESSING);
      });
      setResult(data);
      setStatus(STATES.SUCCESS);
      setStep(3);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Something went wrong. Please try again.';
      setError(msg);
      setStatus(STATES.ERROR);
    }
  };

  const reset = () => {
    setFile(null); setEmail(''); setStatus(STATES.IDLE);
    setProgress(0); setResult(null); setError(''); setStep(1);
  };

  const isLoading = status === STATES.UPLOADING || status === STATES.PROCESSING;
  const formatSize = (bytes) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>
            <span className={styles.logoMark}>R</span>
            <span>Rabbitt AI</span>
          </div>
          <nav className={styles.headerNav}>
            <a href={`${import.meta.env.VITE_API_URL || ''}/api-docs`} target="_blank" rel="noopener noreferrer" className={styles.navLink}>
              API Docs ↗
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroTag}>Sales Intelligence</div>
        <h1 className={styles.heroTitle}>
          Turn raw data into<br/>
          <em>executive clarity</em>
        </h1>
        <p className={styles.heroSub}>
          Upload your CSV or Excel file. Get an AI-crafted briefing<br/>
          delivered straight to your inbox — in seconds.
        </p>
      </section>

      {/* Main Card */}
      <main className={styles.main}>
        <div className={styles.card}>
          {/* Progress steps */}
          <div className={styles.steps}>
            {['Upload File', 'Configure', 'Done'].map((label, i) => (
              <div key={label} className={`${styles.stepItem} ${step > i + 1 ? styles.stepDone : ''} ${step === i + 1 ? styles.stepActive : ''}`}>
                <div className={styles.stepNum}>
                  {step > i + 1 ? <CheckIcon /> : i + 1}
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>

          {/* ── Step 1 & 2: Form ── */}
          {step < 3 && (
            <form onSubmit={handleSubmit} className={styles.form}>
              {/* Dropzone */}
              <div className={styles.field}>
                <label className={styles.label}>Sales Data File</label>
                <div
                  {...getRootProps()}
                  className={`${styles.dropzone} ${isDragActive ? styles.dropzoneActive : ''} ${file ? styles.dropzoneHasFile : ''}`}
                >
                  <input {...getInputProps()} />
                  {file ? (
                    <div className={styles.filePreview}>
                      <FileIcon />
                      <div className={styles.fileInfo}>
                        <span className={styles.fileName}>{file.name}</span>
                        <span className={styles.fileSize}>{formatSize(file.size)}</span>
                      </div>
                      <button type="button" onClick={removeFile} className={styles.removeBtn} aria-label="Remove file">
                        <XIcon />
                      </button>
                    </div>
                  ) : (
                    <div className={styles.dropContent}>
                      <UploadIcon />
                      <p className={styles.dropText}>
                        {isDragActive ? 'Drop it here…' : 'Drag & drop your file here'}
                      </p>
                      <p className={styles.dropHint}>CSV or XLSX · Max 5 MB · <span className={styles.browseLink}>Browse files</span></p>
                    </div>
                  )}
                </div>
              </div>

              {/* Email */}
              <div className={styles.field}>
                <label className={styles.label} htmlFor="email">Recipient Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="executive@company.com"
                  className={styles.input}
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Error */}
              {error && (
                <div className={styles.errorBanner}>
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              {/* Progress bar */}
              {isLoading && (
                <div className={styles.progressWrap}>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{ width: status === STATES.PROCESSING ? '100%' : `${progress}%` }}
                    />
                  </div>
                  <p className={styles.progressLabel}>
                    {status === STATES.UPLOADING && `Uploading… ${progress}%`}
                    {status === STATES.PROCESSING && 'Generating AI summary…'}
                  </p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={isLoading || !file || !email}
              >
                {isLoading ? (
                  <span className={styles.spinner} />
                ) : (
                  'Generate & Send Report →'
                )}
              </button>
            </form>
          )}

          {/* ── Step 3: Success ── */}
          {step === 3 && result && (
            <div className={styles.success}>
              <div className={styles.successIcon}>✓</div>
              <h2 className={styles.successTitle}>Report Delivered</h2>
              <p className={styles.successBody}>
                Your AI-generated executive briefing has been sent to <strong>{email}</strong>.<br/>
                <span className={styles.muted}>{result.rowsProcessed} rows processed · Request ID: {result.requestId?.slice(0, 8)}…</span>
              </p>
              <button onClick={reset} className={styles.resetBtn}>
                Analyse another file
              </button>
            </div>
          )}
        </div>

        {/* Features strip */}
        <div className={styles.features}>
          {[
            { icon: '🔒', title: 'Secured', desc: 'API key auth, rate limiting, Helmet headers' },
            { icon: '⚡', title: 'Instant', desc: 'Gemini 1.5 Flash — results in seconds' },
            { icon: '📬', title: 'Email-ready', desc: 'Formatted HTML report to any inbox' },
            { icon: '🐳', title: 'Containerized', desc: 'Docker + docker-compose ready' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className={styles.feature}>
              <span className={styles.featureIcon}>{icon}</span>
              <strong>{title}</strong>
              <span>{desc}</span>
            </div>
          ))}
        </div>
      </main>

      <footer className={styles.footer}>
        <span>© 2026 Rabbitt AI — Sales Insight Automator</span>
        <a href={`${import.meta.env.VITE_API_URL || ''}/api-docs`} target="_blank" rel="noopener noreferrer">Swagger Docs ↗</a>
      </footer>
    </div>
  );
}
