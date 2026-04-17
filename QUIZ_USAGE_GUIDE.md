# 📚 Guide Complet du Système de Quiz

## Table des matières
1. [Installation](#installation)
2. [Utilisation des API](#utilisation-des-api)
3. [Utilisation des React Hooks](#utilisation-des-react-hooks)
4. [Exemples pratiques](#exemples-pratiques)
5. [Troubleshooting](#troubleshooting)

---

## Installation

### Prérequis
- Next.js 16+ avec App Router
- Supabase configuré
- TypeScript

### Étapes

#### 1. Appliquer la migration
```bash
# Depuis le dossier du projet
npx supabase migration up

# Ou vérifiez l'état des migrations
npx supabase migration list
```

La migration `20260417000000_create_quiz_system.sql` crée :
- Tables : `quiz_categories`, `quizzes`, `quiz_questions`, `quiz_answers`, `quiz_results`
- Indexes pour les performances
- Politiques RLS pour la sécurité

#### 2. Initialiser les données (optionnel)

**Méthode 1 - Manuellement via l'admin :**
```bash
1. Accédez à http://localhost:3000/admin/quiz
2. Créez des catégories
3. Créez des quiz
4. Ajoutez des questions (4 réponses par question)
```

**Méthode 2 - Script d'initialisation :**

Créez un fichier temporaire (ex: `scripts/init-quiz.ts`) :
```typescript
import { initializeQuizData } from '@/lib/quiz-init';

async function main() {
  const result = await initializeQuizData();
  console.log(result);
}

main();
```

Exécutez-le (selon votre setup) :
```bash
npx tsx scripts/init-quiz.ts
```

---

## Utilisation des API

### Endpoints publics (lecture)

#### 1. Récupérer tous les quiz
```bash
curl http://localhost:3000/api/quiz
```

Réponse :
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Quiz Phishing",
      "category_id": "uuid",
      "difficulty": "beginner",
      "questions_count": 10,
      "questions": [
        {
          "id": "uuid",
          "question_text": "Qu'est-ce que le phishing?",
          "answers": [
            {
              "id": "uuid",
              "answer_text": "Une tentative de vol...",
              "is_correct": true,
              "answer_order": 1
            }
          ]
        }
      ]
    }
  ]
}
```

#### 2. Récupérer un quiz spécifique
```bash
curl http://localhost:3000/api/quiz/{quiz-id}
```

#### 3. Récupérer les catégories
```bash
curl http://localhost:3000/api/quiz/categories
```

#### 4. Soumettre un quiz et obtenir le score
```bash
curl -X POST http://localhost:3000/api/quiz/{quiz-id}/submit \
  -H "Content-Type: application/json" \
  -d '{
    "answers": {
      "question-id-1": "answer-id-1",
      "question-id-2": "answer-id-2",
      ...
    }
  }'
```

Réponse :
```json
{
  "success": true,
  "result": {
    "id": "uuid",
    "score": 80,
    "correct_answers": 8,
    "total_questions": 10,
    "completed_at": "2024-01-17T10:30:00Z"
  }
}
```

### Endpoints admin (création/modification)

**Authentification requise** : Utilisateur avec `role = 'admin'`

#### Créer une catégorie
```bash
curl -X POST http://localhost:3000/api/quiz/categories \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Phishing Avancé",
    "description": "Techniques de phishing sophistiquées",
    "color": "#EF4444",
    "icon": "🎣"
  }'
```

#### Créer un quiz
```bash
curl -X POST http://localhost:3000/api/quiz \
  -H "Content-Type: application/json" \
  -d '{
    "category_id": "category-uuid",
    "title": "Mon Quiz Custom",
    "description": "Description du quiz",
    "difficulty": "intermediate"
  }'
```

#### Ajouter une question
```bash
curl -X POST http://localhost:3000/api/quiz/{quiz-id}/questions \
  -H "Content-Type: application/json" \
  -d '{
    "question_text": "Quel est l''indicateur du phishing?",
    "explanation": "Les emails suspectes ont des adresses bizarres",
    "question_order": 1,
    "answers": [
      {
        "answer_text": "Une adresse email officielle",
        "is_correct": false,
        "answer_order": 1
      },
      {
        "answer_text": "Une adresse email légèrement différente",
        "is_correct": true,
        "answer_order": 2
      },
      {
        "answer_text": "Un logo haute résolution",
        "is_correct": false,
        "answer_order": 3
      },
      {
        "answer_text": "Une signature professionnelle",
        "is_correct": false,
        "answer_order": 4
      }
    ]
  }'
```

#### Supprimer une catégorie
```bash
curl -X DELETE http://localhost:3000/api/quiz/categories/{category-id}
```

#### Supprimer un quiz
```bash
curl -X DELETE http://localhost:3000/api/quiz/{quiz-id}
```

#### Supprimer une question
```bash
curl -X DELETE http://localhost:3000/api/quiz/questions/{question-id}
```

---

## Utilisation des React Hooks

### `useQuizzes()`
Récupère tous les quiz.

```typescript
'use client';
import { useQuizzes } from '@/hooks/useQuiz';

export function MyComponent() {
  const { quizzes, loading, error, fetchQuizzes } = useQuizzes();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  if (loading) return <div>Chargement...</div>;
  if (error) return <div>Erreur: {error}</div>;

  return (
    <div>
      {quizzes.map(quiz => (
        <div key={quiz.id}>{quiz.title}</div>
      ))}
    </div>
  );
}
```

### `useQuizCategories()`
Récupère les catégories.

```typescript
import { useQuizCategories } from '@/hooks/useQuiz';

export function CategoryList() {
  const { categories, loading, error, fetchCategories } = useQuizCategories();

  useEffect(() => {
    fetchCategories();
  }, []);

  return (
    <div>
      {categories.map(cat => (
        <div key={cat.id}>{cat.name}</div>
      ))}
    </div>
  );
}
```

### `useQuiz(quizId)`
Récupère un quiz spécifique avec ses questions.

```typescript
import { useQuiz } from '@/hooks/useQuiz';

export function QuizDetail({ quizId }: { quizId: string }) {
  const { quiz, loading, error, refetch } = useQuiz(quizId);

  if (loading) return <div>Chargement du quiz...</div>;
  if (!quiz) return <div>Quiz non trouvé</div>;

  return (
    <div>
      <h1>{quiz.title}</h1>
      <p>{quiz.questions?.length} questions</p>
    </div>
  );
}
```

### `useSubmitQuiz(quizId)`
Soumet les réponses et obtient le score.

```typescript
import { useSubmitQuiz } from '@/hooks/useQuiz';

export function QuizSubmit({ quizId }: { quizId: string }) {
  const { submitQuiz, loading, error } = useSubmitQuiz(quizId);

  const handleSubmit = async () => {
    try {
      const answers = {
        'question-1': 'answer-1',
        'question-2': 'answer-2',
      };
      const result = await submitQuiz(answers);
      console.log(`Score: ${result.score}%`);
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  return (
    <button onClick={handleSubmit} disabled={loading}>
      {loading ? 'Soumission...' : 'Valider'}
    </button>
  );
}
```

---

## Exemples pratiques

### Exemple 1 : Page de listing des quiz
```typescript
'use client';
import { useQuizzes, useQuizCategories } from '@/hooks/useQuiz';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function QuizListPage() {
  const { quizzes, fetchQuizzes } = useQuizzes();
  const { categories, fetchCategories } = useQuizCategories();
  const [selectedCat, setSelectedCat] = useState<string | null>(null);

  useEffect(() => {
    fetchQuizzes();
    fetchCategories();
  }, []);

  const filtered = selectedCat
    ? quizzes.filter(q => q.category_id === selectedCat)
    : quizzes;

  return (
    <div>
      <h1>Quiz disponibles</h1>

      {/* Catégories */}
      <div className="flex gap-2">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCat(cat.id)}
            className={selectedCat === cat.id ? 'active' : ''}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Quiz */}
      <div className="grid">
        {filtered.map(quiz => (
          <Link key={quiz.id} href={`/quiz/${quiz.id}`}>
            <h2>{quiz.title}</h2>
            <p>{quiz.questions_count} questions</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

### Exemple 2 : Formulaire d'admin pour créer une question

```typescript
'use client';
import { useState } from 'react';

export function AddQuestionForm({ quizId }: { quizId: string }) {
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`/api/quiz/${quizId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_text: question,
          question_order: 1,
          answers: answers.map((text, idx) => ({
            answer_text: text,
            is_correct: idx === correctIndex,
            answer_order: idx + 1,
          })),
        }),
      });

      if (response.ok) {
        alert('Question ajoutée!');
        setQuestion('');
        setAnswers(['', '', '', '']);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Question..."
        required
      />

      {answers.map((answer, idx) => (
        <div key={idx}>
          <input
            value={answer}
            onChange={(e) => {
              const newAnswers = [...answers];
              newAnswers[idx] = e.target.value;
              setAnswers(newAnswers);
            }}
            placeholder={`Réponse ${idx + 1}`}
            required
          />
          <label>
            <input
              type="radio"
              checked={correctIndex === idx}
              onChange={() => setCorrectIndex(idx)}
            />
            Correct
          </label>
        </div>
      ))}

      <button type="submit" disabled={loading}>
        {loading ? 'Envoi...' : 'Ajouter'}
      </button>
    </form>
  );
}
```

---

## Troubleshooting

### ❌ "Unauthorized - admin access required"
**Problème** : Vous n'êtes pas admin

**Solution** :
1. Assurez-vous d'être connecté en tant qu'admin
2. Vérifiez `profiles.role = 'admin'` dans la base de données

### ❌ "Failed to fetch quizzes"
**Problème** : Erreur d'API

**Solution** :
1. Vérifiez que la migration a été exécutée
2. Vérifiez les logs serveur pour les détails d'erreur
3. Vérifiez que Supabase est connecté

### ❌ Les questions n'apparaissent pas
**Problème** : Les relations n'ont pas chargé

**Solution** :
```typescript
// Assurez-vous d'utiliser la bonne requête SELECT
const { data } = await supabase
  .from('quizzes')
  .select(`
    *,
    questions:quiz_questions(
      *,
      answers:quiz_answers(*)
    )
  `);
```

### ❌ Score incorrect
**Problème** : Le calcul du score est faux

**Solution** :
```typescript
// Vérifiez que vous comparez les IDs correctement
if (correctAnswer.id === userAnswerId) {
  correctCount++;
}

// Le score doit être un pourcentage
const score = (correctCount / total) * 100;
```

### ❌ Rate limit atteint
**Problème** : Trop de requêtes

**Solution** :
- Attendez quelques secondes
- Réduisez le nombre de requêtes
- Ajustez les limites dans `checkRateLimit()`

---

## Performance

### Optimisations recommandées

1. **Memoization des requêtes**
```typescript
const { quizzes, fetchQuizzes } = useQuizzes();

useEffect(() => {
  fetchQuizzes();
}, []); // Dependencies vides = 1 seul chargement
```

2. **Lazy loading des questions**
```typescript
// Ne charger les questions que si nécessaire
const quiz = await supabase
  .from('quizzes')
  .select('*, questions:quiz_questions(*)') // Charge en même temps
```

3. **Pagination pour les résultats**
```typescript
const PAGE_SIZE = 10;
const offset = (page - 1) * PAGE_SIZE;

const { data } = await supabase
  .from('quiz_results')
  .select('*')
  .range(offset, offset + PAGE_SIZE - 1);
```

---

## Documentation supplémentaire

- [QUIZ_README.md](./QUIZ_README.md) - Vue d'ensemble du système
- [types/index.ts](./types/index.ts) - Définitions des types
- [Migration SQL](./supabase/migrations/20260417000000_create_quiz_system.sql)
- [Données initiales](./lib/quiz-data.ts)

---

**Dernière mise à jour** : 17 avril 2026
