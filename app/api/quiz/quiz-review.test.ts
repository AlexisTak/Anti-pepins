import editorialCatalog from '@/lib/quiz-catalog-data.json';
import { GET as listQuizzes } from './route';
import { GET as listCategories } from './categories/route';
import { GET as readQuiz } from './[id]/route';
import { POST as submitQuiz } from './[id]/submit/route';

const quizId = '17022323-af2a-4f9c-aad9-95a68cd128e2';
const first = '37a6e4a6-16a7-4cd5-86f5-2c9b75a2f884';
const second = '63fb3a4d-cf25-466d-87a3-f7ce180e00eb';
const correctFirst = '0a77d4d7-ce51-4131-a301-330403857259';
const wrongSecond = '22e73581-e136-4291-8a7d-a8ccf7f6b2fe';

const params = (id = quizId) => ({ params: Promise.resolve({ id }) });
function submit(body: string, contentType = 'application/json', id = quizId) {
  return submitQuiz(new Request('http://localhost/api/quiz/' + id + '/submit', {
    method: 'POST', headers: { 'Content-Type': contentType }, body,
  }), params(id));
}

test('le catalogue public conserve les UUID, les douze catégories et leurs vingt-quatre quiz', async () => {
  const { data: quizzes } = await listQuizzes().json();
  const { data: categories } = await listCategories().json();

  expect(categories).toHaveLength(12);
  expect(quizzes).toHaveLength(24);
  for (const { id } of categories) {
    expect(quizzes.filter((quiz: { category_id: string }) => quiz.category_id === id)).toHaveLength(2);
  }
  expect(quizzes.find((quiz: { id: string }) => quiz.id === quizId)).toMatchObject({
    title: 'Phishing : les bases', questions_count: 5,
  });
  expect(JSON.stringify(quizzes)).not.toMatch(/is_correct|explanation|question_text/);
});

test('tous les quiz éditoriaux ont au moins une question et une seule bonne réponse par question', async () => {
  const { data: quizzes } = await listQuizzes().json();
  for (const quiz of quizzes as { id: string; questions_count: number }[]) {
    expect(quiz.questions_count).toBeGreaterThan(0);
    const response = await readQuiz(new Request('http://localhost/api/quiz/' + quiz.id), params(quiz.id));
    const { data } = await response.json();
    expect(data.questions).toHaveLength(quiz.questions_count);
  }
  for (const quiz of editorialCatalog.quizzes) {
    for (const question of quiz.questions) {
      expect(question.answers.filter((answer) => answer.is_correct)).toHaveLength(1);
    }
  }
});

test('le détail public offre les choix sans solution ni explication', async () => {
  const response = await readQuiz(new Request('http://localhost/api/quiz/' + quizId), params());
  expect(response.status).toBe(200);
  const { data } = await response.json();

  expect(data.questions).toHaveLength(5);
  expect(data.questions[0].answers).toHaveLength(4);
  expect(data.questions[0].answers.some((answer: { id: string }) => answer.id === correctFirst)).toBe(true);
  expect(JSON.stringify(data)).not.toMatch(/is_correct|explanation/);
});

test('le score et la correction sont calculés dans la réponse sans état ni cookie', async () => {
  const body = JSON.stringify({ answers: { [first]: correctFirst, [second]: wrongSecond } });
  const a = await submit(body);
  const b = await submit(body);
  expect(a.status).toBe(200);
  expect(a.headers.get('Cache-Control')).toBe('private, no-store');
  expect(a.headers.get('set-cookie')).toBeNull();

  const { result, corrections } = await a.json();
  expect(result).toMatchObject({ quiz_id: quizId, score: 20, total_questions: 5, correct_answers: 1 });
  expect(corrections[0]).toMatchObject({ questionId: first, isCorrect: true, explanation: expect.any(String) });
  expect(corrections[1]).toMatchObject({ questionId: second, isCorrect: false, correctAnswerText: expect.any(String) });
  expect(corrections[2]).toMatchObject({ selectedAnswerText: null, isCorrect: false });
  expect((await b.json()).result.id).not.toBe(result.id);
});

test('un choix ne peut pas être associé à une autre question', async () => {
  const response = await submit(JSON.stringify({ answers: { [second]: correctFirst } }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: 'Les réponses doivent correspondre à ce quiz.' });
});

test('un quiz absent reste introuvable à la lecture comme à la soumission', async () => {
  const absent = '00000000-0000-4000-8000-000000000099';
  expect((await readQuiz(new Request('http://localhost/api/quiz/' + absent), params(absent))).status).toBe(404);
  expect((await submit('{"answers":{}}', 'application/json', absent)).status).toBe(404);
});

test('la soumission refuse les formats et volumes invalides sans corrections', async () => {
  expect((await submit('{"answers":{}}', 'text/plain')).status).toBe(415);
  expect((await submit('{mauvais')).status).toBe(400);
  expect((await submit(JSON.stringify({ answers: {}, unused: 'a'.repeat(8500) }))).status).toBe(413);
});
