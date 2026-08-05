'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  FolderTree,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { Quiz, QuizCategory } from '@/types';

type Tab = 'categories' | 'quizzes' | 'questions';

const TABS: ReadonlyArray<{ id: Tab; label: string; icon: LucideIcon }> = [
  { id: 'categories', label: 'Catégories', icon: FolderTree },
  { id: 'quizzes', label: 'Quiz', icon: ListChecks },
  { id: 'questions', label: 'Questions', icon: HelpCircle },
];

const DIFFICULTIES: ReadonlyArray<{ value: string; label: string; classes: string }> = [
  { value: 'beginner', label: 'Débutant', classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { value: 'intermediate', label: 'Intermédiaire', classes: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'advanced', label: 'Avancé', classes: 'bg-red-100 text-red-700 border-red-200' },
];

function difficultyBadge(difficulty: string | null | undefined) {
  return DIFFICULTIES.find((d) => d.value === difficulty) ?? DIFFICULTIES[0]!;
}

const INPUT_CLASS =
  'w-full rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

const PRIMARY_BTN =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 font-bold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';

const CARD_CLASS = 'rounded-2xl border-2 border-slate-200 bg-white p-6';

const EMPTY_ANSWERS = [1, 2, 3, 4].map((n) => ({
  answer_text: '',
  is_correct: false,
  answer_order: n,
}));

export default function AdminQuizPage(): React.JSX.Element {
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('quizzes');
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);

  const [newCategory, setNewCategory] = useState({ name: '', description: '', color: '#2563eb', icon: '' });
  const [newQuiz, setNewQuiz] = useState({ title: '', description: '', category_id: '', difficulty: 'beginner' });
  const [newQuestion, setNewQuestion] = useState({
    question_text: '',
    explanation: '',
    question_order: 1,
    answers: EMPTY_ANSWERS,
  });

  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [categoriesRes, quizzesRes] = await Promise.all([
        fetch('/api/quiz/categories'),
        fetch('/api/quiz'),
      ]);
      if (!categoriesRes.ok || !quizzesRes.ok) throw new Error('Failed to fetch data');
      const categoriesData = await categoriesRes.json();
      const quizzesData = await quizzesRes.json();
      setCategories(categoriesData.data || []);
      setQuizzes(quizzesData.data || []);
      if (categoriesData.data?.length > 0 && !newQuiz.category_id) {
        setNewQuiz((prev) => ({ ...prev, category_id: categoriesData.data[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [newQuiz.category_id]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await fetchData();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchData]);

  const showMessage = (msg: string, isError = false) => {
    if (isError) {
      setError(msg);
      setSuccess(null);
    } else {
      setSuccess(msg);
      setError(null);
    }
    setTimeout(() => {
      setError(null);
      setSuccess(null);
    }, 3000);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/quiz/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory),
      });
      if (!res.ok) throw new Error('Failed to create category');
      const data = await res.json();
      setCategories([...categories, data.data]);
      setNewCategory({ name: '', description: '', color: '#2563eb', icon: '' });
      showMessage('Catégorie créée.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error creating category', true);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Supprimer cette catégorie ?')) return;
    try {
      const res = await fetch(`/api/quiz/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete category');
      setCategories(categories.filter((c) => c.id !== id));
      showMessage('Catégorie supprimée.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error deleting category', true);
    }
  };

  const handleAddQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingQuizId ? 'PATCH' : 'POST';
      const url = editingQuizId ? `/api/quiz/${editingQuizId}` : '/api/quiz';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newQuiz),
      });
      if (!res.ok) throw new Error(editingQuizId ? 'Failed to update quiz' : 'Failed to create quiz');
      const data = await res.json();
      if (editingQuizId) {
        setQuizzes(quizzes.map((q) => (q.id === editingQuizId ? data.data : q)));
        setEditingQuizId(null);
      } else {
        setQuizzes([data.data, ...quizzes]);
      }
      setNewQuiz({
        title: '',
        description: '',
        category_id: categories[0]?.id || '',
        difficulty: 'beginner',
      });
      showMessage(editingQuizId ? 'Quiz mis à jour.' : 'Quiz créé.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error creating quiz', true);
    }
  };

  const handleEditQuiz = (quiz: Quiz) => {
    setNewQuiz({
      title: quiz.title,
      description: quiz.description || '',
      category_id: quiz.category_id,
      difficulty: quiz.difficulty || 'beginner',
    });
    setEditingQuizId(quiz.id);
    setTab('quizzes');
  };

  const handleDeleteQuiz = async (id: string) => {
    if (!confirm('Supprimer ce quiz ? Toutes ses questions seront également supprimées.')) return;
    try {
      const res = await fetch(`/api/quiz/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete quiz');
      setQuizzes(quizzes.filter((q) => q.id !== id));
      if (selectedQuiz?.id === id) setSelectedQuiz(null);
      showMessage('Quiz supprimé.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error deleting quiz', true);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;
    try {
      const res = await fetch(`/api/quiz/${selectedQuiz.id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newQuestion),
      });
      if (!res.ok) throw new Error('Failed to add question');
      const data = await res.json();
      const updatedQuiz = {
        ...selectedQuiz,
        questions: [...(selectedQuiz.questions || []), data.data],
      };
      setSelectedQuiz(updatedQuiz);
      setQuizzes(quizzes.map((q) => (q.id === selectedQuiz.id ? updatedQuiz : q)));
      setNewQuestion({
        question_text: '',
        explanation: '',
        question_order: (selectedQuiz.questions?.length ?? 0) + 1,
        answers: EMPTY_ANSWERS,
      });
      showMessage('Question ajoutée.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error adding question', true);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!confirm('Supprimer cette question ?')) return;
    try {
      const res = await fetch(`/api/quiz/questions/${questionId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete question');
      if (selectedQuiz) {
        const updatedQuiz = {
          ...selectedQuiz,
          questions: selectedQuiz.questions?.filter((q) => q.id !== questionId),
        };
        setSelectedQuiz(updatedQuiz);
        setQuizzes(quizzes.map((q) => (q.id === selectedQuiz.id ? updatedQuiz : q)));
      }
      showMessage('Question supprimée.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error deleting question', true);
    }
  };

  /** Remplace une réponse sans muter l'objet d'état existant. */
  const patchAnswer = (idx: number, patch: Partial<(typeof EMPTY_ANSWERS)[number]>) => {
    setNewQuestion((prev) => ({
      ...prev,
      answers: prev.answers.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-brand-600" aria-hidden="true" />
          <p className="font-semibold text-slate-600">Chargement…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
        >
          <Target className="h-5 w-5" />
        </span>
        <h1 className="text-3xl font-bold text-slate-900">Gestion des quiz</h1>
      </div>

      {/* Onglets */}
      <div role="tablist" aria-label="Sections quiz" className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = tab === id;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
                isActive
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="font-semibold text-red-900">{error}</p>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border-l-4 border-emerald-400 bg-emerald-50 p-4"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <p className="font-semibold text-emerald-900">{success}</p>
        </div>
      ) : null}

      {/* Catégories */}
      {tab === 'categories' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={CARD_CLASS}>
            <h2 className="mb-4 text-xl font-bold text-slate-900">Ajouter une catégorie</h2>
            <form onSubmit={handleAddCategory} className="space-y-3">
              <input
                type="text"
                placeholder="Nom"
                aria-label="Nom de la catégorie"
                value={newCategory.name}
                onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                required
                className={INPUT_CLASS}
              />
              <textarea
                placeholder="Description"
                aria-label="Description de la catégorie"
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                rows={3}
                className={INPUT_CLASS}
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Couleur de la catégorie"
                  value={newCategory.color}
                  onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                  className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border-2 border-slate-200 bg-white p-1"
                />
                <input
                  type="text"
                  placeholder="Nom d'icône Lucide (ex : shield-check)"
                  aria-label="Icône de la catégorie"
                  value={newCategory.icon}
                  onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <button type="submit" className={PRIMARY_BTN}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ajouter
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 rounded-2xl border-2 border-slate-200 bg-white p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-8 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color || '#2563eb' }}
                  />
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-900">{c.name}</h3>
                    {c.description ? (
                      <p className="truncate text-sm text-slate-600">{c.description}</p>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Supprimer
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Quiz */}
      {tab === 'quizzes' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={CARD_CLASS}>
            <h2 className="mb-4 text-xl font-bold text-slate-900">
              {editingQuizId ? 'Modifier le quiz' : 'Nouveau quiz'}
            </h2>
            <form onSubmit={handleAddQuiz} className="space-y-3">
              <input
                type="text"
                placeholder="Titre"
                aria-label="Titre du quiz"
                value={newQuiz.title}
                onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
                required
                className={INPUT_CLASS}
              />
              <select
                aria-label="Catégorie du quiz"
                value={newQuiz.category_id}
                onChange={(e) => setNewQuiz({ ...newQuiz, category_id: e.target.value })}
                required
                className={INPUT_CLASS}
              >
                <option value="">Sélectionner une catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <textarea
                placeholder="Description"
                aria-label="Description du quiz"
                value={newQuiz.description}
                onChange={(e) => setNewQuiz({ ...newQuiz, description: e.target.value })}
                rows={3}
                className={INPUT_CLASS}
              />
              <select
                aria-label="Difficulté du quiz"
                value={newQuiz.difficulty}
                onChange={(e) => setNewQuiz({ ...newQuiz, difficulty: e.target.value })}
                className={INPUT_CLASS}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
              <button type="submit" className={PRIMARY_BTN}>
                {editingQuizId ? (
                  <>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Mettre à jour
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Ajouter
                  </>
                )}
              </button>
              {editingQuizId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuizId(null);
                    setNewQuiz({ title: '', description: '', category_id: '', difficulty: 'beginner' });
                  }}
                  className="w-full rounded-lg border-2 border-slate-200 bg-white px-4 py-2 font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  Annuler
                </button>
              ) : null}
            </form>
          </div>

          <div className="space-y-3 lg:col-span-2">
            {quizzes.map((q) => {
              const diff = difficultyBadge(q.difficulty);
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border-2 border-slate-200 bg-white p-4 transition-colors hover:border-brand-300"
                >
                  <h3 className="text-lg font-bold text-slate-900">{q.title}</h3>
                  {q.description ? <p className="text-sm text-slate-600">{q.description}</p> : null}

                  <div className="mb-3 mt-2 flex flex-wrap gap-2">
                    {q.category?.name ? (
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        {q.category.name}
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${diff.classes}`}
                    >
                      {diff.label}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {q.questions?.length || 0} questions
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuiz(q);
                        setTab('questions');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                    >
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      Questions
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditQuiz(q)}
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Éditer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuiz(q.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Questions */}
      {tab === 'questions' && selectedQuiz ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={CARD_CLASS}>
            <h2 className="mb-4 text-xl font-bold text-slate-900">{selectedQuiz.title}</h2>
            <form onSubmit={handleAddQuestion} className="max-h-[70vh] space-y-4 overflow-y-auto">
              <div>
                <label
                  htmlFor="question-text"
                  className="mb-1 block text-sm font-bold text-slate-900"
                >
                  Question
                </label>
                <textarea
                  id="question-text"
                  placeholder="Texte de la question"
                  value={newQuestion.question_text}
                  onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })}
                  required
                  rows={3}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="question-explanation"
                  className="mb-1 block text-sm font-bold text-slate-900"
                >
                  Explication <span className="font-medium text-slate-500">(optionnelle)</span>
                </label>
                <textarea
                  id="question-explanation"
                  placeholder="Astuce affichée après la réponse"
                  value={newQuestion.explanation}
                  onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                  rows={2}
                  className={INPUT_CLASS}
                />
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-bold text-slate-900">Réponses</legend>
                <div className="space-y-2">
                  {newQuestion.answers.map((a, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={`Réponse ${idx + 1}`}
                        aria-label={`Réponse ${idx + 1}`}
                        value={a.answer_text}
                        onChange={(e) => patchAnswer(idx, { answer_text: e.target.value })}
                        required
                        className={`${INPUT_CLASS} flex-1`}
                      />
                      <label className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={a.is_correct}
                          onChange={(e) => patchAnswer(idx, { is_correct: e.target.checked })}
                          className="h-4 w-4 accent-brand-600"
                        />
                        Correct
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>

              <button type="submit" className={PRIMARY_BTN}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ajouter la question
              </button>
            </form>
          </div>

          <div className="lg:col-span-2">
            <div className="max-h-[70vh] space-y-3 overflow-y-auto">
              {selectedQuiz.questions?.map((q, idx) => (
                <div key={q.id} className="rounded-2xl border-2 border-slate-200 bg-white p-4">
                  <h3 className="mb-2 font-bold text-slate-900">
                    Q{idx + 1}. {q.question_text}
                  </h3>

                  {q.explanation ? (
                    <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                      {q.explanation}
                    </p>
                  ) : null}

                  <ul className="mb-3 space-y-1">
                    {q.answers?.map((a) => (
                      <li
                        key={a.id}
                        className={`flex items-center gap-2 rounded-r-lg border-l-4 px-2 py-1 text-sm ${
                          a.is_correct
                            ? 'border-emerald-600 bg-emerald-50 font-bold text-emerald-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {a.is_correct ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Bonne réponse" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        )}
                        {a.answer_text}
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border-2 border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'questions' && !selectedQuiz ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <ListChecks className="mx-auto mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="font-semibold text-slate-600">
            Sélectionnez un quiz dans l&apos;onglet «&nbsp;Quiz&nbsp;» pour gérer ses questions.
          </p>
        </div>
      ) : null}
    </div>
  );
}
