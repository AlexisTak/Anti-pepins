/**
 * Script pour initialiser les données de quiz dans Supabase
 * Utilisez ce script pour peupler la base de données avec des quiz de démonstration
 * 
 * À exécuter depuis le backend ou via une page admin
 */

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { initialQuizCategories, initialQuizzes, initialQuestions } from './quiz-data';

export async function initializeQuizData() {
  const supabase = createServerSupabaseClient();

  try {
    // 1. Create categories
    const { data: categoryData, error: categoryError } = await supabase
      .from('quiz_categories')
      .insert(
        initialQuizCategories.map((cat) => ({
          name: cat.name,
          description: cat.description,
        }))
      )
      .select();

    if (categoryError) throw categoryError;
    console.log(`✓ Created ${categoryData?.length || 0} categories`);

    // 2. Create quizzes
    const { data: quizData, error: quizError } = await supabase
      .from('quizzes')
      .insert(
        initialQuizzes.map((quiz) => ({
          category_id: categoryData?.[quiz.categoryIndex]?.id,
          title: quiz.title,
          description: quiz.description,
          difficulty: quiz.difficulty,
          questions_count: 10,
        }))
      )
      .select();

    if (quizError) throw quizError;
    console.log(`✓ Created ${quizData?.length || 0} quizzes`);

    // 3. Create questions and answers
    for (const question of initialQuestions) {
      const quizId = quizData?.[question.quizIndex]?.id;
      if (!quizId) continue;

      const { data: questionData, error: questionError } = await supabase
        .from('quiz_questions')
        .insert({
          quiz_id: quizId,
          question_text: question.question_text,
          explanation: question.explanation,
          question_order: question.question_order,
        })
        .select()
        .single();

      if (questionError) throw questionError;

      // Add answers
      const { error: answersError } = await supabase
        .from('quiz_answers')
        .insert(
          question.answers.map((answer) => ({
            question_id: questionData.id,
            answer_text: answer.answer_text,
            is_correct: answer.is_correct,
            answer_order: answer.answer_order,
          }))
        );

      if (answersError) throw answersError;
    }

    console.log(`✓ Created ${initialQuestions.length} questions with answers`);
    return { success: true, message: 'Quiz data initialized successfully' };
  } catch (error) {
    console.error('Error initializing quiz data:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
