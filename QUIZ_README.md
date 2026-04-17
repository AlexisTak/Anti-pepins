# 🎯 Système de Quiz pour Anti-Pepins

Un système complet de quiz pour tester les connaissances des utilisateurs sur les techniques d'arnaque web.

## 🎮 Fonctionnalités

### Pour les utilisateurs
- **Lisez les quiz disponibles** - Parcourez les quiz par catégorie
- **Jouez aux quiz** - Répondez à 10 questions avec 4 options chacune
- **Obtenez votre score** - Voir le pourcentage, le nombre de bonnes réponses et les explications
- **Suivez vos résultats** - Historique personnel des tentatives

### Pour les administrateurs
- **Gérez les catégories** - Créer, modifier, supprimer des catégories
- **Gérez les quiz** - Créer, modifier, supprimer des quiz avec plusieurs niveaux de difficulté
- **Gérez les questions** - Ajouter, modifier, supprimer des questions (jusqu'à 10 par quiz)
- **Gérez les réponses** - 4 réponses par question avec indication de la bonne réponse
- **Ajouter des explications** - Fournir des indices/explications pour chaque question

## 📦 Installation

### 1. Migration Supabase
La migration SQL crée automatiquement :
- Table `quiz_categories` - Catégories de quiz
- Table `quizzes` - Quiz avec niveaux de difficulté
- Table `quiz_questions` - Questions (max 10 par quiz)
- Table `quiz_answers` - Réponses (4 par question)
- Table `quiz_results` - Résultats des utilisateurs
- Politiques RLS pour la sécurité

**La migration a déjà été créée** et se trouve à :
```
supabase/migrations/20260417000000_create_quiz_system.sql
```

Appliquez-la via :
```bash
npx supabase migration up
```

### 2. Types TypeScript
Les types sont déjà ajoutés à `types/index.ts` :
- `QuizCategory`, `Quiz`, `QuizQuestion`, `QuizAnswer`
- `QuizResult`, `QuizSubmission`, `QuizResponse`
- `QuizDifficulty`, `QUIZ_DIFFICULTIES`

### 3. Initialiser les données
Pour remplir la base avec des quiz de démonstration :

**Option A - Depuis l'admin :**
1. Accédez à `/admin/quiz`
2. Créez manuellement les catégories et quiz

**Option B - Script d'initialisation :**
```typescript
import { initializeQuizData } from '@/lib/quiz-init';

const result = await initializeQuizData();
console.log(result);
```

Les données de démonstration se trouvent dans `lib/quiz-data.ts` avec :
- 5 catégories (Phishing, Faux Sites, Ingénierie Sociale, etc.)
- 3 quiz de démonstration
- 10 questions par quiz

## 🗂️ Structure des fichiers

```
app/
├── api/quiz/
│   ├── route.ts                    # GET /api/quiz, POST /api/quiz (create)
│   ├── [id]/
│   │   ├── route.ts                # GET, DELETE quiz
│   │   ├── questions/route.ts      # POST questions
│   │   └── submit/route.ts         # POST submit answers
│   ├── categories/
│   │   ├── route.ts                # GET, POST categories
│   │   └── [id]/route.ts           # DELETE category
│   └── questions/
│       └── [questionId]/route.ts   # DELETE question
├── quiz/
│   ├── page.tsx                    # Listing des quiz
│   └── [id]/page.tsx               # Jeu du quiz
└── admin/quiz/
    └── page.tsx                    # Panel d'administration

hooks/
├── useQuiz.ts                      # Hooks pour les quizzes

lib/
├── quiz-data.ts                    # Données de démonstration
├── quiz-init.ts                    # Script d'initialisation
└── quiz-stats.ts                   # Statistiques des quiz

types/
└── index.ts                        # Types TypeScript (ajoutés)
```

## 🚀 Utilisation

### Pour les utilisateurs

#### Page de listing
```
GET /quiz
```
Affiche tous les quiz groupés par catégorie.

#### Page de jeu
```
GET /quiz/[id]
```
Interface interactive pour jouer au quiz avec :
- Progression visuelle
- Navigation entre questions
- Indicateurs de réponses
- Écran de résultats

### Pour les administrateurs

#### Panel d'administration
```
GET /admin/quiz
```
Trois onglets :
1. **Catégories** - Créer/supprimer des catégories
2. **Quiz** - Créer/supprimer des quiz
3. **Questions** - Ajouter/supprimer des questions

## 📊 API Endpoints

### Quiz publics
```
GET  /api/quiz                          # Lister tous les quiz
GET  /api/quiz/[id]                     # Obtenir un quiz avec questions
POST /api/quiz/[id]/submit              # Soumettre les réponses
```

### Catégories
```
GET  /api/quiz/categories               # Lister les catégories
POST /api/quiz/categories               # Créer (admin only)
DEL  /api/quiz/categories/[id]          # Supprimer (admin only)
```

### Questions (admin only)
```
POST /api/quiz/[id]/questions           # Ajouter une question
DEL  /api/quiz/questions/[questionId]   # Supprimer une question
```

### Quiz (admin only)
```
POST /api/quiz                          # Créer un quiz
DEL  /api/quiz/[id]                     # Supprimer un quiz
```

## 🔐 Sécurité

### Row Level Security (RLS)
- **Lectures publiques** - Tout le monde peut lire les quiz
- **Écritures admin** - Seuls les admins peuvent créer/modifier
- **Résultats personnels** - Les utilisateurs ne voient que leurs résultats

### Authentification
- Admin check via `isAdminRequest()`
- Session utilisateur optionnelle pour les résultats
- Rate limiting sur tous les endpoints

## 🎨 Personnalisation

### Changer les couleurs
Dans les données de catégories ou dans `app/quiz/page.tsx` :
```typescript
color: '#3B82F6' // Hex color
```

### Changer le nombre de questions
Modifiez dans la migration ou dans `createQuizSchema` :
```typescript
questions_count: 10
```

### Ajouter des niveaux de difficulté
Modifiez dans `QUIZ_DIFFICULTIES` :
```typescript
export const QUIZ_DIFFICULTIES = ["beginner", "intermediate", "advanced", "expert"];
```

## 📈 Statistiques et Résultats

Utilisez les fonctions dans `lib/quiz-stats.ts` :

```typescript
// Résultats d'un utilisateur
const { data: results } = await getQuizResults(userId);

// Statistiques d'un quiz
const { data: stats } = await getQuizStats(quizId);
// Returns: { totalAttempts, averageScore, highestScore, lowestScore }

// Réalisations de l'utilisateur
const { data: achievements } = await getUserAchievements(userId);
```

## 🐛 Débogage

### Problèmes courants

**Les quiz ne s'affichent pas ?**
- Vérifiez que les RLS policies sont correctes
- Assurez-vous que les quiz_categories existent

**Les réponses ne sont pas sauvegardées ?**
- Vérifiez les logs de l'API
- Assurez-vous que `user_id` est correct ou `null` pour les anonymes

**Les questions ne s'affichent pas ?**
- Vérifiez l'ordre des questions
- Assurez-vous que les réponses existent

## 📝 Notes de développement

### Structure de réponse d'API
```json
{
  "success": true,
  "result": {
    "id": "...",
    "score": 80,
    "correct_answers": 8,
    "total_questions": 10,
    "percentage": 80
  }
}
```

### Validation des questions
```typescript
// Chaque question DOIT avoir :
// - 4 réponses exactement
// - Au minimum 1 réponse correcte
// - Un order unique dans le quiz
```

## 🎓 Prochaines étapes

Pour améliorer encore le système :

1. **Badges/Réalisations** - Système de points
2. **Classement** - Leaderboard des meilleurs scores
3. **Certificats** - Générer des certificats PDF
4. **Images** - Ajouter des images aux questions
5. **Explications détaillées** - Ressources d'apprentissage liées
6. **Mode apprentissage** - Voir les réponses pendant le quiz

---

**Créé pour** : Anti-Pepins - Plateforme de sensibilisation aux arnaques web
