const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

const ROOT_DIR = path.resolve(__dirname, '..');

const pets = [
  {
    id: 1,
    name: 'Кіт породи манічкін',
    species: 'Котики',
    ageYears: 2,
    photoUrl: 'assets/img/cat.jpg',
    notes: 'Спокійний домашній котик, любить теплі пледи'
  },
  {
    id: 2,
    name: 'Морська свинка Бубу',
    species: 'Морські свинки',
    ageYears: 1,
    photoUrl: 'assets/img/guinea-pig.jpg',
    notes: 'Полюбляє свіжу зелень і моркву'
  },
  {
    id: 3,
    name: 'Рікі',
    species: 'Морські свинки',
    ageYears: 2,
    photoUrl: 'assets/img/guinea-pig.jpg',
    notes: 'Активна свинка, любить прогулянки на траві'
  },
  {
    id: 4,
    name: 'Мурчик',
    species: 'Котики',
    ageYears: 3,
    photoUrl: 'assets/img/cat.jpg',
    notes: 'Грайливий кіт, обожнює лазерну указку'
  },
  {
    id: 5,
    name: 'Барсік',
    species: 'Собаки',
    ageYears: 4,
    photoUrl: 'assets/img/cat.jpg',
    notes: 'Дружелюбний песик із локального сервера'
  }
];

// Заголовки безпеки (CORS Access-Control-Allow-Origin: * не додається, бо клієнт і API на одному origin)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' https://unpkg.com 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self';"
  );
  next();
});

// Перехоплення помилок декодування URL (наприклад, /%) -> 400 JSON
app.use((req, res, next) => {
  try {
    decodeURIComponent(req.path);
    next();
  } catch (err) {
    return res.status(400).json({ error: 'Некоректний URL-запит (помилка декодування)' });
  }
});

// Надійна перевірка меж директорії через path.relative() (замість startsWith)
function isInsideRoot(targetPath) {
  const resolved = path.resolve(targetPath);
  const relative = path.relative(ROOT_DIR, resolved);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

// Роздача лише дозволених клієнтських файлів (index.html, script.js, css/, assets/)
app.get('/', (req, res) => {
  const filePath = path.join(ROOT_DIR, 'index.html');
  if (!isInsideRoot(filePath)) return res.status(403).json({ error: 'Доступ заборонено' });
  res.sendFile(filePath);
});

app.get('/index.html', (req, res) => {
  const filePath = path.join(ROOT_DIR, 'index.html');
  if (!isInsideRoot(filePath)) return res.status(403).json({ error: 'Доступ заборонено' });
  res.sendFile(filePath);
});

app.get('/script.js', (req, res) => {
  const filePath = path.join(ROOT_DIR, 'script.js');
  if (!isInsideRoot(filePath)) return res.status(403).json({ error: 'Доступ заборонено' });
  res.sendFile(filePath);
});

app.use('/css', express.static(path.join(ROOT_DIR, 'css')));
app.use('/assets', express.static(path.join(ROOT_DIR, 'assets')));

app.get('/api/pets', (req, res) => {
  res.json(pets);
});

app.get('/api/pets/random', (req, res) => {
  const randomIndex = Math.floor(Math.random() * pets.length);
  res.json(pets[randomIndex]);
});

app.get('/api/pets/:id', (req, res) => {
  const pet = pets.find((p) => String(p.id) === req.params.id);
  if (!pet) {
    return res.status(404).json({ error: 'Тварину не знайдено' });
  }
  res.json(pet);
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ендпоінт не знайдено' });
});

// Усі інші файли кореня (README.md, .gitignore, server/server.js тощо) недоступні
app.use((req, res) => {
  res.status(404).json({ error: 'Ресурс не знайдено' });
});

// Глобальний обробник помилок (страховка на випадок URIError)
app.use((err, req, res, next) => {
  if (err instanceof URIError) {
    return res.status(400).json({ error: 'Некоректний URL-запит' });
  }
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});