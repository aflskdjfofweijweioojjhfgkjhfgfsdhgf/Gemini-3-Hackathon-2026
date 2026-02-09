import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  HelpCircle,
  Image,
  Lock,
  RefreshCw,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { onNodeChange, updateNodeDoc, updateResumeCardFields } from '../services/firestoreService';
import { createVersion } from '../services/versionService';
import { ResumeData, ResumeNode } from '../types';
import { generateMarkdown } from '../utils/markdownBlocks';
import InlineField from './InlineField';


/**
 * Resume editor with markdown editing, preview, and structured data views.
 * Uses an onSnapshot listener so the node stays in sync with Firestore.
 * Layout uses negative margins to break out of SidebarLayout padding.
 */
const Editor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isPro } = useSubscription();
  const [resume, setResume] = useState<ResumeNode | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'editor'>('preview');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const downloadRef = useRef<HTMLDivElement>(null);

  // Track whether we've done the initial markdown sync
  const initialSynced = useRef(false);

  const uid = currentUser?.uid;

  // Subscribe to realtime node updates
  useEffect(() => {
    if (!id || !uid) return;

    const unsub = onNodeChange(uid, id, (node) => {
      if (!node) {
        navigate('/');
        return;
      }
      setResume(node);

      // Only set markdown from Firestore on first load — after that
      // the user may have local edits we don't want to overwrite
      if (!initialSynced.current) {
        initialSynced.current = true;
        setMarkdown(node.markdown);
      }
    });

    return unsub;
  }, [id, uid, navigate]);

  const handleSave = async () => {
    if (!resume || !uid) return;
    if (!hasUnsavedChanges) {
      // Brief flash to reassure user the content is saved
      setSaveFlash(true);
      setTimeout(() => setSaveFlash(false), 1500);
      return;
    }
    const updated: ResumeNode = {
      ...resume,
      markdown,
      updatedAt: Date.now()
    };
    await updateNodeDoc(updated);
    setHasUnsavedChanges(false);
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1500);
  };

  /** Saves structured data changes and creates a new version if data changed. */
  const handleDataSave = async (newData: ResumeData) => {
    if (!resume || !id || !uid) return;
    await createVersion(uid, id, newData);
    setMarkdown(generateMarkdown(newData));
    setHasUnsavedChanges(false);
  };

  const handleRegenerate = () => {
    if (!resume) return;
    if (confirm("This will overwrite your manual Markdown edits with data from the Structured Data tab. Proceed?")) {
      const newMd = generateMarkdown(resume.data);
      setMarkdown(newMd);
      setHasUnsavedChanges(true);
    }
  };

  const handleMarkdownChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMarkdown(e.target.value);
    setHasUnsavedChanges(true);
  };

  const downloadMarkdown = () => {
    const element = document.createElement("a");
    const file = new Blob([markdown], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${resume?.data.person.name.replace(/\s+/g, '_')}_resume.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setDownloadOpen(false);
  };

  /** Download the resume as a plain text file. */
  const downloadText = () => {
    // Strip markdown formatting for a clean plain-text version
    const plain = markdown
      .replace(/^#{1,3}\s+/gm, '')   // remove heading markers
      .replace(/\*\*(.+?)\*\*/g, '$1') // remove bold
      .replace(/\*(.+?)\*/g, '$1')    // remove italic
      .replace(/^- /gm, '• ')         // bullets to unicode
      .replace(/\[(.+?)\]\((.+?)\)/g, '$1 ($2)'); // links to text
    const element = document.createElement('a');
    const file = new Blob([plain], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${resume?.data.person.name.replace(/\s+/g, '_')}_resume.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setDownloadOpen(false);
  };

  /** Capture the preview panel as a PNG image and trigger download. */
  const downloadPng = async () => {
    const previewEl = document.getElementById('resume-preview');
    if (!previewEl) return;

    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(previewEl, { scale: 2, useCORS: true });
    const link = document.createElement('a');
    link.download = `${resume?.data.person.name.replace(/\s+/g, '_')}_resume.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloadOpen(false);
  };

  // Close download dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (downloadRef.current && !downloadRef.current.contains(e.target as HTMLElement)) {
        setDownloadOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /** Simple markdown to HTML converter for preview. */
  const renderMarkdownPreview = (md: string): string => {
    return md
      .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold text-gray-900 dark:text-white mt-6 mb-2">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 class="text-lg font-bold text-gray-900 dark:text-white mt-8 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900 dark:text-white">$1</strong>')
      .replace(/\*(.+?)\*/g, '<em class="italic text-gray-500 dark:text-gray-400">$1</em>')
      .replace(/^- (.+)$/gm, '<li class="ml-4 text-gray-700 dark:text-gray-300 text-sm leading-relaxed">$1</li>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" class="text-gray-900 dark:text-white underline hover:text-gray-600 dark:hover:text-gray-300">$1</a>')
      .replace(/^---$/gm, '<hr class="my-6 border-gray-200 dark:border-gray-700" />')
      .replace(/\n\n/g, '</p><p class="text-sm text-gray-700 dark:text-gray-300 leading-relaxed mb-4">')
      .replace(/^(.+)$/gm, (match) => {
        if (match.startsWith('<')) return match;
        return match;
      });
  };

  // ─── Loading state ────────────────────────────────────────────
  if (!resume) {
    return (
      <div className="min-h-full -m-4 md:-m-6 flex items-center justify-center">
        <p className="text-sm text-gray-400 dark:text-gray-500">Loading resume…</p>
      </div>
    );
  }

  const tabClass = (tab: typeof activeTab) =>
    `flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide border-b-2 transition-colors ${activeTab === tab
      ? 'border-gray-900 text-gray-900 dark:border-white dark:text-white'
      : 'border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
    }`;

  return (
    <div className="min-h-full -m-4 md:-m-6 flex flex-col">

      {/* ── Header bar ───────────────────────────────────────── */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12 gap-4">
            {/* Left: Back + name */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => navigate('/resumes')}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                  {resume.data.person.name}
                </h1>
              </div>
              {hasUnsavedChanges && (
                <span className="shrink-0 text-[10px] font-medium text-amber-500 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 rounded-full px-2 py-0.5">
                  Unsaved
                </span>
              )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Insights — enabled for Pro users, locked for Basic */}
              {isPro ? (
                <Link
                  to={`/resumes/${id}/insights`}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Insights
                </Link>
              ) : (
                <button
                  disabled
                  title="Upgrade to Pro to unlock AI Insights"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-60"
                >
                  <Lock className="w-3 h-3" />
                  <Sparkles className="w-3.5 h-3.5" />
                  Insights
                </button>
              )}

              {/* Download dropdown */}
              <div className="relative" ref={downloadRef}>
                <button
                  onClick={() => setDownloadOpen(!downloadOpen)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Download resume"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {downloadOpen && (
                  <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 z-50">
                    <button
                      onClick={downloadMarkdown}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Markdown (.md)
                    </button>
                    <button
                      onClick={downloadText}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Type className="w-3.5 h-3.5" />
                      Plain Text (.txt)
                    </button>
                    <button
                      onClick={downloadPng}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Image className="w-3.5 h-3.5" />
                      Image (.png)
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={handleSave}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${saveFlash
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-white'
                    : hasUnsavedChanges
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
              >
                {saveFlash ? (
                  <><Check className="w-3.5 h-3.5" /> Saved</>
                ) : (
                  <><Save className="w-3.5 h-3.5" /> Save</>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Card Metadata (inline-editable) ───────────────────── */}
      <div className="bg-gray-50/80 dark:bg-gray-800/50 border-b border-gray-200/60 dark:border-gray-700/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-1.5">
          <InlineField
            value={resume.resumeTitle || ''}
            placeholder="Add a title…"
            onSave={v => updateResumeCardFields(uid!, resume.id, { resumeTitle: v })}
            className="text-sm font-semibold"
          />
          <InlineField
            value={resume.description || ''}
            placeholder="Add a description…"
            onSave={v => updateResumeCardFields(uid!, resume.id, { description: v })}
            className="text-sm text-gray-600 dark:text-gray-300"
          />
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <InlineField
              value={resume.createdFor?.organization || ''}
              placeholder="Add target company…"
              onSave={v => updateResumeCardFields(uid!, resume.id, { createdFor: { organization: v } })}
              className="text-xs text-gray-500 dark:text-gray-400"
            />
          </div>
        </div>
      </div>

      {/* ── Warnings ─────────────────────────────────────────── */}
      {resume.data.warnings.length > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-900/10 border-b border-amber-200/60 dark:border-amber-800/40">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start gap-2.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
              {resume.data.warnings.join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200/60 dark:border-gray-700/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1">
          <button onClick={() => setActiveTab('preview')} className={tabClass('preview')}>
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button onClick={() => setActiveTab('editor')} className={tabClass('editor')}>
            <FileText className="w-3.5 h-3.5" />
            Markdown Editor
            <button
              onClick={(e) => e.stopPropagation()}
              title="Markdown is a lightweight text formatting syntax. Use # for headings, ** for bold, - for bullet points, and more."
              className="ml-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <HelpCircle className="w-3 h-3" />
            </button>
          </button>
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-1 flex flex-col w-full">
          <div className="overflow-hidden flex-1 flex flex-col">

            {activeTab === 'preview' && (
              <div id="resume-preview" className="flex-1 overflow-y-auto p-6 sm:p-8 lg:p-10 bg-white dark:bg-gray-900">
                <div
                  className="prose prose-sm prose-gray dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: renderMarkdownPreview(markdown) }}
                />
              </div>
            )}

            {activeTab === 'editor' && (
              <div className="flex-1 flex flex-col min-h-0 relative bg-white dark:bg-gray-900">
                <div className="flex-1 overflow-y-auto flex">
                  {/* Line number gutter */}
                  <div
                    className="shrink-0 select-none text-right pr-3 pl-4 py-6 text-xs font-mono leading-relaxed text-gray-900 dark:text-gray-500 border-r border-gray-200/60 dark:border-gray-700/60"
                    aria-hidden="true"
                  >
                    {markdown.split('\n').map((_, i) => (
                      <div key={i} className="h-[1.625rem]">{i + 1}</div>
                    ))}
                  </div>
                  {/* Textarea */}
                  <textarea
                    value={markdown}
                    onChange={handleMarkdownChange}
                    className="flex-1 p-6 text-sm text-gray-800 dark:text-gray-200 bg-transparent resize-none focus:outline-none font-mono leading-relaxed"
                    spellCheck={false}
                    placeholder="Start writing your resume in Markdown…"
                    style={{ lineHeight: '1.625rem' }}
                  />
                </div>
                <div className="absolute top-3 right-3 z-10 opacity-0 hover:opacity-100 transition-opacity">
                  <button
                    onClick={handleRegenerate}
                    title="Regenerate Markdown from Structured Data"
                    className="p-1.5 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-sm text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;
