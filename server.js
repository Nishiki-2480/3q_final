require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const methodOverride = require('method-override');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3000;
const categories = { CLASS: '授業', CLUB: '課外活動', OTHER: 'その他' };

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));
app.use(morgan('dev'));
app.use((req, res, next) => { res.locals.categories = categories; next(); });

function validateQuestion(body) {
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  const author = String(body.author || '').trim();
  const category = String(body.category || '');
  const errors = [];
  if (!title) errors.push('タイトルを入力してください。');
  if (!content) errors.push('質問内容を入力してください。');
  if (!author) errors.push('投稿者名を入力してください。');
  if (!Object.hasOwn(categories, category)) errors.push('カテゴリを選択してください。');
  return { errors, data: { title, content, author, category } };
}

function validateAnswer(body) {
  const author = String(body.author || '').trim();
  const content = String(body.content || '').trim();
  const errors = [];
  if (!author) errors.push('回答者名を入力してください。');
  if (!content) errors.push('回答内容を入力してください。');
  return { errors, data: { author, content } };
}

app.get('/', async (req, res, next) => {
  try {
    const keyword = String(req.query.keyword || '').trim();
    const category = String(req.query.category || '');
    const where = {};
    if (keyword) where.OR = [{ title: { contains: keyword, mode: 'insensitive' } }, { content: { contains: keyword, mode: 'insensitive' } }];
    if (Object.hasOwn(categories, category)) where.category = category;
    const questions = await prisma.question.findMany({ where, orderBy: { createdAt: 'desc' }, include: { _count: { select: { answers: true } } } });
    res.render('index', { questions, keyword, category });
  } catch (err) { next(err); }
});

app.get('/questions/new', (req, res) => res.render('question-form', { question: {}, errors: [], formTitle: '質問を投稿' }));

app.post('/questions', async (req, res, next) => {
  const { errors, data } = validateQuestion(req.body);
  if (errors.length) return res.status(422).render('question-form', { question: data, errors, formTitle: '質問を投稿' });
  try { const question = await prisma.question.create({ data }); res.redirect(`/questions/${question.id}`); } catch (err) { next(err); }
});

app.get('/questions/:id', async (req, res, next) => {
  try {
    const question = await prisma.question.findUnique({ where: { id: Number(req.params.id) }, include: { answers: { orderBy: { createdAt: 'asc' } } } });
    if (!question) return res.status(404).render('error', { message: '質問が見つかりません。' });
    res.render('show', { question });
  } catch (err) { next(err); }
});

app.get('/questions/:id/edit', async (req, res, next) => {
  try { const question = await prisma.question.findUnique({ where: { id: Number(req.params.id) } }); if (!question) return res.status(404).render('error', { message: '質問が見つかりません。' }); res.render('question-form', { question, errors: [], formTitle: '質問を編集' }); } catch (err) { next(err); }
});

app.put('/questions/:id', async (req, res, next) => {
  const { errors, data } = validateQuestion(req.body);
  const id = Number(req.params.id);
  if (errors.length) return res.status(422).render('question-form', { question: { ...data, id }, errors, formTitle: '質問を編集' });
  try { await prisma.question.update({ where: { id }, data }); res.redirect(`/questions/${id}`); } catch (err) { next(err); }
});

app.delete('/questions/:id', async (req, res, next) => {
  try { await prisma.question.delete({ where: { id: Number(req.params.id) } }); res.redirect('/'); } catch (err) { next(err); }
});

app.post('/questions/:id/answers', async (req, res, next) => {
  const { errors, data } = validateAnswer(req.body);
  const questionId = Number(req.params.id);
  if (errors.length) { const question = await prisma.question.findUnique({ where: { id: questionId }, include: { answers: true } }); return res.status(422).render('show', { question, errors }); }
  try { await prisma.answer.create({ data: { ...data, questionId } }); res.redirect(`/questions/${questionId}`); } catch (err) { next(err); }
});

app.delete('/answers/:id', async (req, res, next) => {
  try { const answer = await prisma.answer.delete({ where: { id: Number(req.params.id) } }); res.redirect(`/questions/${answer.questionId}`); } catch (err) { next(err); }
});

app.use((err, req, res, next) => { console.error(err); res.status(500).render('error', { message: 'サーバーでエラーが発生しました。DATABASE_URLとDB接続を確認してください。' }); });

app.listen(port, () => console.log(`Q&A app listening on http://localhost:${port}`));
