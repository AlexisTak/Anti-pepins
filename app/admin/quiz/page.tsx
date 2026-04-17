'use client';

import { useEffect, useState } from 'react';
import type { Quiz, QuizCategory, QuizQuestion, QuizAnswer } from '@/types';

export default function AdminQuizPage() {
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tab, setTab] = useState<'categories' | 'quizzes' | 'questions'>('quizzes');
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);

  const [newCategory, setNewCategory] = useState({ name: '', description: '', color: '#3B82F6', icon: '' });
  const [newQuiz, setNewQuiz] = useState({ title: '', description: '', category_id: '', difficulty: 'beginner' });
  const [newQuestion, setNewQuestion] = useState({
    question_text: '',
    explanation: '',
    question_order: 1,
    answers: [
      { answer_text: '', is_correct: false, answer_order: 1 },
      { answer_text: '', is_correct: false, answer_order: 2 },
      { answer_text: '', is_correct: false, answer_order: 3 },
      { answer_text: '', is_correct: false, answer_order: 4 },
    ],
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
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
        setNewQuiz(prev => ({ ...prev, category_id: categoriesData.data[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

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
      setNewCategory({ name: '', description: '', color: '#3B82F6', icon: '' });
      showMessage('Catégorie créée avec succès!');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error creating category', true);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Êtes-vous sûr?')) return;
    try {
      const res = await fetch(`/api/quiz/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete category');
      setCategories(categories.filter(c => c.id !== id));
      showMessage('Catégorie supprimée avec succès!');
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
        setQuizzes(quizzes.map(q => q.id === editingQuizId ? data.data : q));
        setEditingQuizId(null);
      } else {
        setQuizzes([data.data, ...quizzes]);
      }
      setNewQuiz({ title: '', description: '', category_id: categories[0]?.id || '', difficulty: 'beginner' });
      showMessage(editingQuizId ? 'Quiz mis à jour avec succès!' : 'Quiz créé avec succès!');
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
    if (!confirm('Êtes-vous sûr? Cela supprimera aussi toutes les questions.')) return;
    try {
      const res = await fetch(`/api/quiz/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete quiz');
      setQuizzes(quizzes.filter(q => q.id !== id));
      if (selectedQuiz?.id === id) setSelectedQuiz(null);
      showMessage('Quiz supprimé avec succès!');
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
      setQuizzes(quizzes.map(q => q.id === selectedQuiz.id ? updatedQuiz : q));
      setNewQuestion({
        question_text: '',
        explanation: '',
        question_order: (selectedQuiz.questions?.length ?? 0) + 1,
        answers: [
          { answer_text: '', is_correct: false, answer_order: 1 },
          { answer_text: '', is_correct: false, answer_order: 2 },
          { answer_text: '', is_correct: false, answer_order: 3 },
          { answer_text: '', is_correct: false, answer_order: 4 },
        ],
      });
      showMessage('Question ajoutée avec succès!');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error adding question', true);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!confirm('Êtes-vous sûr?')) return;
    try {
      const res = await fetch(`/api/quiz/questions/${questionId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete question');
      if (selectedQuiz) {
        const updatedQuiz = {
          ...selectedQuiz,
          questions: selectedQuiz.questions?.filter(q => q.id !== questionId),
        };
        setSelectedQuiz(updatedQuiz);
        setQuizzes(quizzes.map(q => q.id === selectedQuiz.id ? updatedQuiz : q));
      }
      showMessage('Question supprimée avec succès!');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error deleting question', true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-emerald-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-semibold">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900 mb-8">🎯 Gestion des Quiz</h1>

      <div className="flex gap-2 mb-6">
        {(['categories', 'quizzes', 'questions'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 font-bold border-2 shadow-[2px_2px_0_0_#d1d5db] transition-all ${
              tab === t
                ? 'bg-emerald-600 text-white border-slate-300'
                : 'bg-white text-slate-900 border-slate-300 hover:bg-emerald-50'
            }`}
          >
            {t === 'categories' && '📁 Catégories'}
            {t === 'quizzes' && '📝 Quiz'}
            {t === 'questions' && '❓ Questions'}
          </button>
        ))}
      </div>

      {error && <div className="p-4 bg-red-100 border-2 border-red-400 text-red-700 font-bold">❌ {error}</div>}
      {success && <div className="p-4 bg-emerald-100 border-2 border-emerald-400 text-emerald-700 font-bold">✓ {success}</div>}

      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db]">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Ajouter une catégorie</h2>
            <form onSubmit={handleAddCategory} className="space-y-3">
              <input type="text" placeholder="Nom" value={newCategory.name} onChange={(e) => setNewCategory({...newCategory, name: e.target.value})} required className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" />
              <textarea placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({...newCategory, description: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" rows={3} />
              <input type="text" placeholder="Couleur (ex: #10b981)" value={newCategory.color} onChange={(e) => setNewCategory({...newCategory, color: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" />
              <input type="text" placeholder="Emoji/Icône" value={newCategory.icon} onChange={(e) => setNewCategory({...newCategory, icon: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" />
              <button type="submit" className="w-full px-4 py-2 bg-emerald-600 text-white font-bold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_#d1d5db] transition-all">Ajouter</button>
            </form>
          </div>
          <div className="lg:col-span-2 space-y-3">
            {categories.map(c => (
              <div key={c.id} className="p-4 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{c.icon} {c.name}</h3>
                  {c.description && <p className="text-sm text-slate-600">{c.description}</p>}
                </div>
                <button onClick={() => handleDeleteCategory(c.id)} className="px-3 py-2 bg-red-600 text-white font-bold text-sm border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">🗑 Supprimer</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db]">
            <h2 className="text-xl font-bold text-slate-900 mb-4">{editingQuizId ? '✎ Modifier' : '➕ Nouveau Quiz'}</h2>
            <form onSubmit={handleAddQuiz} className="space-y-3">
              <input type="text" placeholder="Titre" value={newQuiz.title} onChange={(e) => setNewQuiz({...newQuiz, title: e.target.value})} required className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" />
              <select value={newQuiz.category_id} onChange={(e) => setNewQuiz({...newQuiz, category_id: e.target.value})} required className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold">
                <option value="">Sélectionner une catégorie</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <textarea placeholder="Description" value={newQuiz.description} onChange={(e) => setNewQuiz({...newQuiz, description: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" rows={3} />
              <select value={newQuiz.difficulty} onChange={(e) => setNewQuiz({...newQuiz, difficulty: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold">
                <option value="beginner">🟢 Débutant</option>
                <option value="intermediate">🟡 Intermédiaire</option>
                <option value="advanced">🔴 Avancé</option>
              </select>
              <button type="submit" className="w-full px-4 py-2 bg-emerald-600 text-white font-bold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_#d1d5db] transition-all">{editingQuizId ? 'Mettre à jour' : 'Ajouter'}</button>
              {editingQuizId && <button type="button" onClick={() => {setEditingQuizId(null); setNewQuiz({title: '', description: '', category_id: '', difficulty: 'beginner'});}} className="w-full px-4 py-2 bg-slate-300 text-slate-900 font-bold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">Annuler</button>}
            </form>
          </div>
          <div className="lg:col-span-2 space-y-3">
            {quizzes.map(q => (
              <div key={q.id} className="p-4 border-2 border-slate-300 bg-white hover:bg-emerald-50 transition-colors shadow-[2px_2px_0_0_#d1d5db]">
                <h3 className="text-lg font-bold text-slate-900">{q.title}</h3>
                {q.description && <p className="text-sm text-slate-600">{q.description}</p>}
                <div className="flex flex-wrap gap-2 mt-2 mb-3">
                  <span className="text-xs font-bold px-2 py-1 bg-slate-100 border border-slate-300">{q.category?.name}</span>
                  <span className="text-xs font-bold px-2 py-1 bg-slate-100 border border-slate-300">{q.difficulty === 'beginner' ? '🟢 Débutant' : q.difficulty === 'intermediate' ? '🟡 Intermédiaire' : '🔴 Avancé'}</span>
                  <span className="text-xs font-bold px-2 py-1 bg-slate-100 border border-slate-300">{q.questions?.length || 0} questions</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => {setSelectedQuiz(q); setTab('questions');}} className="px-3 py-2 bg-blue-600 text-white font-bold text-sm border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">❓ Questions</button>
                  <button onClick={() => handleEditQuiz(q)} className="px-3 py-2 bg-slate-600 text-white font-bold text-sm border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">✎ Éditer</button>
                  <button onClick={() => handleDeleteQuiz(q.id)} className="px-3 py-2 bg-red-600 text-white font-bold text-sm border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">🗑 Supprimer</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'questions' && selectedQuiz && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db]">
            <h2 className="text-xl font-bold text-slate-900 mb-4">{selectedQuiz.title}</h2>
            <form onSubmit={handleAddQuestion} className="space-y-3 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="text-sm font-bold text-slate-900">Question:</label>
                <textarea placeholder="Texte de la question" value={newQuestion.question_text} onChange={(e) => setNewQuestion({...newQuestion, question_text: e.target.value})} required className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" rows={3} />
              </div>
              <div>
                <label className="text-sm font-bold text-slate-900">Explication (optionnelle):</label>
                <textarea placeholder="Astuce/Explication" value={newQuestion.explanation} onChange={(e) => setNewQuestion({...newQuestion, explanation: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-300 text-slate-900 font-semibold" rows={2} />
              </div>
              <div>
                <label className="text-sm font-bold text-slate-900">Réponses:</label>
                <div className="space-y-2">
                  {newQuestion.answers.map((a, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input type="text" placeholder={`Réponse ${idx + 1}`} value={a.answer_text} onChange={(e) => {const newAnswers = [...newQuestion.answers]; newAnswers[idx].answer_text = e.target.value; setNewQuestion({...newQuestion, answers: newAnswers});}} required className="flex-1 px-2 py-1 border-2 border-slate-300 text-slate-900 font-semibold text-sm" />
                      <label className="flex items-center gap-1 font-bold text-sm">
                        <input type="checkbox" checked={a.is_correct} onChange={(e) => {const newAnswers = [...newQuestion.answers]; newAnswers[idx].is_correct = e.target.checked; setNewQuestion({...newQuestion, answers: newAnswers});}} className="w-4 h-4 accent-emerald-600" />
                        <span className="text-slate-700">Correct</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full px-4 py-2 bg-emerald-600 text-white font-bold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_#d1d5db] transition-all">Ajouter la question</button>
            </form>
          </div>
          <div className="lg:col-span-2 space-y-3">
            <div className="max-h-[70vh] overflow-y-auto space-y-3">
              {selectedQuiz.questions?.map((q, idx) => (
                <div key={q.id} className="p-4 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db]">
                  <h4 className="font-bold text-slate-900 mb-2">Q{idx + 1}: {q.question_text}</h4>
                  {q.explanation && <p className="text-sm text-slate-600 mb-3 italic">💡 {q.explanation}</p>}
                  <div className="space-y-1 mb-3">
                    {q.answers?.map(a => (
                      <div key={a.id} className={`text-sm px-2 py-1 border-l-4 ${a.is_correct ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold' : 'border-slate-300 bg-slate-50 text-slate-700'}`}>
                        {a.is_correct ? '✓' : '○'} {a.answer_text}
                      </div>
                    ))}
                  </div>
                  <button onClick={() => handleDeleteQuestion(q.id)} className="px-3 py-1 bg-red-600 text-white font-bold text-xs border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]">🗑 Supprimer</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'questions' && !selectedQuiz && (
        <div className="p-6 border-2 border-dashed border-slate-300 bg-slate-50 text-center">
          <p className="text-slate-600 font-bold">Sélectionnez un quiz pour ajouter des questions</p>
        </div>
      )}
    </div>
  );
}
