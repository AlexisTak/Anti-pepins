import { useEffect, useState } from 'react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { QuizResult } from '@/types';

export async function getQuizResults(userId?: string) {
  const supabase = createServerSupabaseClient();

  try {
    let query = supabase
      .from('quiz_results')
      .select(
        `
        *,
        quiz:quizzes(
          title,
          category:quiz_categories(name)
        )
      `
      )
      .order('completed_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.limit(100);

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch results',
    };
  }
}

export async function getQuizStats(quizId: string) {
  const supabase = createServerSupabaseClient();

  try {
    const { data, error } = await supabase
      .from('quiz_results')
      .select('score, correct_answers, total_questions')
      .eq('quiz_id', quizId);

    if (error) throw error;

    // Calculate statistics
    const stats = {
      totalAttempts: data?.length || 0,
      averageScore: data && data.length > 0
        ? Math.round(
            data.reduce((sum, result) => sum + result.score, 0) / data.length
          )
        : 0,
      highestScore: data && data.length > 0
        ? Math.max(...data.map((result) => result.score))
        : 0,
      lowestScore: data && data.length > 0
        ? Math.min(...data.map((result) => result.score))
        : 0,
    };

    return { data: stats, error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch stats',
    };
  }
}

export async function getUserAchievements(userId?: string) {
  if (!userId) return { data: [], error: null };

  const supabase = createServerSupabaseClient();

  try {
    const { data, error } = await supabase
      .from('quiz_results')
      .select('quiz_id, score')
      .eq('user_id', userId)
      .gte('score', 80)
      .order('completed_at', { ascending: false });

    if (error) throw error;

    const achievements = [
      {
        id: 'perfect-score',
        name: '🏆 Score Parfait',
        description: 'Obtenez 100/100 à un quiz',
        unlocked: data?.some((r) => r.score === 100) || false,
      },
      {
        id: 'high-scorer',
        name: '⭐ Haut Scorer',
        description: 'Obtenez 80+ à 5 quiz différents',
        unlocked: (data?.length || 0) >= 5,
      },
      {
        id: 'quiz-master',
        name: '👑 Quiz Master',
        description: 'Complétez 10 quiz',
        unlocked: false, // À vérifier avec les données
      },
    ];

    return { data: achievements, error: null };
  } catch (error) {
    return {
      data: [],
      error: error instanceof Error ? error.message : 'Failed to fetch achievements',
    };
  }
}
