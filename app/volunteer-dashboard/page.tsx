'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { useVolunteerChat } from '@/hooks/useVolunteerChat';
import { SENDER_ROLE, type AdminChatSession, type ChatMessage } from '@/types/chat';

type VolunteerSection = 'chat' | 'quizzes';

interface VolunteerUser {
  id: string;
  email?: string;
}

interface QuizCategory {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

interface Quiz {
  id: string;
  category_id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  questions_count: number;
  created_at: string;
}

const VOLUNTEER_SECTIONS: ReadonlyArray<{ id: VolunteerSection; label: string; icon: string }> = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'quizzes', label: 'Quiz', icon: '📚' },
];

export default function VolunteerDashboard() {
  const router = useRouter();
  const { sessions, activeSessionId, setActiveSession, replyToSession, notifyTyping } = useVolunteerChat();
  
  const [section, setSection] = useState<VolunteerSection>('chat');
  const [user, setUser] = useState<VolunteerUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [showNewQuizForm, setShowNewQuizForm] = useState(false);
  const [newQuizForm, setNewQuizForm] = useState<NewQuizForm>({
    category_id: '',
    title: '',
    description: '',
    difficulty: 'beginner',
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const supabase = useMemo(
    () =>
      supabaseUrl && supabaseAnonKey
        ? createBrowserClient(supabaseUrl, supabaseAnonKey)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Redirect to login if the session is revoked / refresh token is invalid
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        router.replace('/volunteer/login');
      }
    });
    return () => subscription.unsubscribe();
  }, [supabase, router]);

  // Check user authentication and load data
  useEffect(() => {
    async function loadUserData() {
      if (!supabase) return;

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push('/volunteer/login');
          return;
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (profile?.role !== 'volunteer') {
          router.push('/volunteer/login?error=unauthorized');
          return;
        }

        setUser(user);
      } catch (error) {
        console.error('Error loading user:', error);
        router.push('/volunteer/login');
      } finally {
        setIsLoading(false);
      }
    }

    loadUserData();
  }, [supabase, router]);

  // Load quizzes and categories
  useEffect(() => {
    async function loadQuizzes() {
      if (!supabase || section !== 'quizzes') return;

      try {
        const [{ data: cats }, { data: qs }] = await Promise.all([
          supabase.from('quiz_categories').select('*'),
          supabase.from('quizzes').select('*').order('created_at', { ascending: false }),
        ]);

        if (cats) setCategories(cats);
        if (qs) setQuizzes(qs);
      } catch (error) {
        console.error('Error loading quizzes:', error);
      }
    }

    loadQuizzes();
  }, [supabase, section]);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push('/volunteer/login');
  };

  const handleAddQuiz = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase || !newQuizForm.category_id || !newQuizForm.title) return;

    try {
      const { error } = await supabase.from('quizzes').insert([
        {
          category_id: newQuizForm.category_id,
          title: newQuizForm.title,
          description: newQuizForm.description,
          difficulty: newQuizForm.difficulty,
          questions_count: 0,
        },
      ]);

      if (error) throw error;

      // Reload quizzes
      const { data } = await supabase
        .from('quizzes')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setQuizzes(data);

      // Reset form
      setNewQuizForm({
        category_id: '',
        title: '',
        description: '',
        difficulty: 'beginner',
      });
      setShowNewQuizForm(false);
    } catch (error) {
      console.error('Error adding quiz:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  const activeSession = activeSessionId ? sessions.get(activeSessionId) ?? null : null;

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Espace Bénévole</h1>
            <p className="text-sm text-slate-500 mt-1">Bienvenue, {user?.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Déconnexion
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-48 bg-white border-r border-slate-200">
          <nav className="p-4 space-y-2">
            {VOLUNTEER_SECTIONS.map(({ id, label, icon }) => (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  section === id
                    ? 'bg-primary-100 text-primary-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="mr-2">{icon}</span>
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          {section === 'chat' && (
            <ChatSection
              sessions={sessions}
              activeSessionId={activeSessionId}
              activeSession={activeSession}
              setActiveSession={setActiveSession}
              replyToSession={replyToSession}
              notifyTyping={notifyTyping}
            />
          )}

          {section === 'quizzes' && (
            <QuizzesSection
              quizzes={quizzes}
              categories={categories}
              showNewQuizForm={showNewQuizForm}
              setShowNewQuizForm={setShowNewQuizForm}
              newQuizForm={newQuizForm}
              setNewQuizForm={setNewQuizForm}
              onAddQuiz={handleAddQuiz}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface ChatSectionProps {
  sessions: Map<string, AdminChatSession>;
  activeSessionId: string | null;
  activeSession: AdminChatSession | null;
  setActiveSession: (id: string) => void;
  replyToSession: (id: string, text: string) => Promise<void>;
  notifyTyping: (id: string) => void;
}

function ChatSection({
  sessions,
  activeSessionId,
  activeSession,
  setActiveSession,
  replyToSession,
  notifyTyping,
}: Readonly<ChatSectionProps>) {
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async () => {
    if (!activeSessionId || !messageText.trim() || isSending) return;

    setIsSending(true);
    try {
      await replyToSession(activeSessionId, messageText.trim());
      setMessageText('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Sessions List */}
      <div className="w-64 bg-white border-r border-slate-200 overflow-y-auto">
        <div className="p-4 space-y-2">
          {sessions.size === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Aucune conversation
            </div>
          ) : (
            Array.from(sessions.values()).map(session => (
              <button
                key={session.sessionId}
                onClick={() => setActiveSession(session.sessionId)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeSessionId === session.sessionId
                    ? 'bg-primary-100 text-primary-900'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="font-medium truncate">Session {session.sessionId.slice(0, 8)}</div>
                <div className="text-xs text-slate-500">
                  {new Date(session.lastActivity).toLocaleTimeString('fr-FR')}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Display */}
      <div className="flex-1 flex flex-col">
        {activeSession ? (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4">
              {activeSession.messages.map((msg: ChatMessage) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === SENDER_ROLE.ADMIN ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-md px-4 py-2 rounded-lg text-sm ${
                      msg.sender === SENDER_ROLE.ADMIN
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-slate-900 border border-slate-200'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <p className="text-xs mt-1 opacity-75">
                      {new Date(msg.timestamp).toLocaleTimeString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="bg-white border-t border-slate-200 p-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Écrivez votre réponse..."
                  disabled={isSending}
                  className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!messageText.trim() || isSending}
                  className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSending ? 'Envoi...' : 'Envoyer'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-500">
            Sélectionnez une conversation
          </div>
        )}
      </div>
    </div>
  );
}

interface NewQuizForm {
  category_id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

interface QuizzesSectionProps {
  quizzes: Quiz[];
  categories: QuizCategory[];
  showNewQuizForm: boolean;
  setShowNewQuizForm: (show: boolean) => void;
  newQuizForm: NewQuizForm;
  setNewQuizForm: (form: NewQuizForm) => void;
  onAddQuiz: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
}

function QuizzesSection({
  quizzes,
  categories,
  showNewQuizForm,
  setShowNewQuizForm,
  newQuizForm,
  setNewQuizForm,
  onAddQuiz,
}: Readonly<QuizzesSectionProps>) {
  return (
    <div className="p-6 overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Gestion des Quiz</h2>
          <p className="text-sm text-slate-500 mt-1">Créez et gérez les quiz</p>
        </div>
        <button
          onClick={() => setShowNewQuizForm(!showNewQuizForm)}
          className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
        >
          {showNewQuizForm ? 'Annuler' : '+ Nouveau Quiz'}
        </button>
      </div>

      {showNewQuizForm && (
        <div className="mb-6 bg-white border border-slate-200 rounded-lg p-4">
          <form onSubmit={onAddQuiz} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="category-select" className="block text-sm font-medium text-slate-700 mb-1">Catégorie</label>
                <select
                  id="category-select"
                  value={newQuizForm.category_id}
                  onChange={e => setNewQuizForm({ ...newQuizForm, category_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Sélectionnez une catégorie</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="difficulty-select" className="block text-sm font-medium text-slate-700 mb-1">Difficulté</label>
                <select
                  id="difficulty-select"
                  value={newQuizForm.difficulty}
                  onChange={e => setNewQuizForm({ ...newQuizForm, difficulty: e.target.value as NewQuizForm['difficulty'] })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="beginner">Débutant</option>
                  <option value="intermediate">Intermédiaire</option>
                  <option value="advanced">Avancé</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="quiz-title" className="block text-sm font-medium text-slate-700 mb-1">Titre</label>
              <input
                id="quiz-title"
                type="text"
                value={newQuizForm.title}
                onChange={e => setNewQuizForm({ ...newQuizForm, title: e.target.value })}
                placeholder="Titre du quiz"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label htmlFor="quiz-description" className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <textarea
                id="quiz-description"
                value={newQuizForm.description}
                onChange={e => setNewQuizForm({ ...newQuizForm, description: e.target.value })}
                placeholder="Description du quiz"
                rows={3}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
            >
              Créer le quiz
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quizzes.map(quiz => {
          const category = categories.find(c => c.id === quiz.category_id);
          return (
            <div key={quiz.id} className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: category?.color || '#3B82F6' }}
                >
                  {category?.icon || '📚'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 text-sm truncate">{quiz.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{category?.name}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {quiz.questions_count} questions • {quiz.difficulty}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {quizzes.length === 0 && !showNewQuizForm && (
        <div className="text-center py-12 text-slate-500">
          <p>Aucun quiz créé pour le moment</p>
        </div>
      )}
    </div>
  );
}
