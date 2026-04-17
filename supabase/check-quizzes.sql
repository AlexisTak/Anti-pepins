-- Vérifier tous les quizzes existants
SELECT id, title, difficulty, category_id 
FROM public.quizzes 
ORDER BY difficulty, title;
