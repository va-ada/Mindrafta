import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  apiFetchConceptMaps,
  apiSaveConceptMap,
  apiGetNotes,
  ConceptMapListItem,
} from '../api/api';
import { Note } from '../types/common';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import InteractiveConceptMap from '../components/study/InteractiveConceptMap';
import { Button } from '../components/ui/Button';
import AIStatusBadge from '../components/common/AIStatusBadge';

const ConceptMapsPage: React.FC = () => {
  const [maps, setMaps] = useState<ConceptMapListItem[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('all');
  const [selectedMap, setSelectedMap] = useState<ConceptMapListItem | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [m, n] = await Promise.all([apiFetchConceptMaps(), apiGetNotes()]);
      setMaps(m.data?.data || []);
      setNotes(n.data?.data || []);
    } catch {
      toast.error('Failed to load concept maps');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const subjects = useMemo(() => {
    const s: string[] = ['all'];
    maps.forEach(m => { if (m.subject && !s.includes(m.subject)) s.push(m.subject); });
    return s;
  }, [maps]);

  const filtered = useMemo(() => maps.filter(m => {
    const matchesSearch = !search || m.title.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = subject === 'all' || m.subject === subject;
    return matchesSearch && matchesSubject;
  }), [maps, search, subject]);

  const notesWithoutMap = useMemo(() => {
    const mapped: Record<string, boolean> = {};
    maps.forEach(m => { mapped[m.noteId] = true; });
    return notes.filter(n => !mapped[n.id]);
  }, [notes, maps]);

  const generateFor = async (note: Note) => {
    if (!note.extractedText && !note.content) {
      toast.error('This note has no extracted text yet');
      return;
    }
    setGenerating(note.id);
    try {
      await apiSaveConceptMap(note.id, note.extractedText || note.content || '');
      toast.success('Concept map generated');
      await load();
      setShowGenerator(false);
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Failed to generate concept map');
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Concept Maps</h1>
          <p className="text-slate-600 dark:text-slate-400">Visual snapshots of every saved note</p>
        </div>
        <div className="flex items-center gap-3">
          <AIStatusBadge />
          <Button onClick={() => setShowGenerator(true)} variant="primary" size="sm">
            + Generate from a note
          </Button>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title…"
          className="flex-1 p-3 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="p-3 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        >
          {subjects.map(s => <option key={s} value={s}>{s === 'all' ? 'All subjects' : s}</option>)}
        </select>
      </div>

      {loading && <div className="p-12"><LoadingSpinner /></div>}

      {!loading && filtered.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center shadow">
          <div className="text-6xl mb-4">🗺️</div>
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
            No concept maps yet
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            Generate one from a note to see your ideas connected as a graph.
          </p>
          <Button onClick={() => setShowGenerator(true)} variant="primary">
            Generate your first concept map
          </Button>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(m => (
            <button
              key={m.noteId}
              onClick={() => setSelectedMap(m)}
              className="text-left bg-white dark:bg-slate-800 rounded-2xl p-5 shadow hover:shadow-lg transition-shadow"
            >
              <div className="text-3xl mb-2">🗺️</div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1 line-clamp-2">
                {m.title}
              </h3>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                {m.subject || 'General'} · {m.nodeCount} nodes
              </div>
              <div className="text-xs text-slate-400">
                Updated {new Date(m.updatedAt).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedMap && selectedMap.graph && (
        <Modal isOpen={true} onClose={() => setSelectedMap(null)} title={selectedMap.title}>
          <div className="text-xs text-slate-500 mb-2">
            AI-generated — review before relying on this. Tier: <span className="font-mono">{selectedMap.graph.meta?.tier || 'unknown'}</span>
          </div>
          <InteractiveConceptMap mapData={selectedMap.graph as any} onClose={() => setSelectedMap(null)} />
        </Modal>
      )}

      {showGenerator && (
        <Modal isOpen={true} onClose={() => setShowGenerator(false)} title="Generate from a note">
          {notesWithoutMap.length === 0 ? (
            <p className="text-slate-600 dark:text-slate-400 p-4">
              Every note already has a concept map. Upload a new note to generate another.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700 max-h-96 overflow-y-auto">
              {notesWithoutMap.map(n => (
                <li key={n.id} className="flex items-center justify-between py-3">
                  <div className="flex-1 mr-4">
                    <div className="font-medium text-slate-800 dark:text-slate-100">{n.title}</div>
                    <div className="text-xs text-slate-500">{n.subject || 'General'}</div>
                  </div>
                  <Button
                    onClick={() => generateFor(n)}
                    variant="primary"
                    size="sm"
                    disabled={generating === n.id}
                  >
                    {generating === n.id ? 'Generating…' : 'Generate'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
};

export default ConceptMapsPage;
