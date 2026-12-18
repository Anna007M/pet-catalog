const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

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

app.use(express.static(path.join(__dirname, '..')));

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

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});