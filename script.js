// Крок 3. Перевірка підключення скрипта
console.log('script.js підключено');

// Крок 4. Масив даних тварин
const animals = [
  { name: 'Кіт породи манічкін', species: 'Котики', ageYears: 2 },
  { name: 'Морська свинка Бубу', species: 'Морські свинки', ageYears: 1 }
];

// Крок 5. Виводить у консоль тварин певного виду та підраховує їх кількість
function showAnimalsBySpecies(list, targetSpecies) {
  console.log(`--- Тварини виду "${targetSpecies}" ---`);
  let count = 0;

  for (const animal of list) {
    if (animal.species === targetSpecies) {
      const status = classifyAge(animal.ageYears);
      const months = ageInMonths(animal.ageYears);
      console.log(`${animal.name} — ${animal.ageYears} р. (${months} міс.), статус: ${status}`);
      count++;
    }
  }

  console.log(`Усього знайдено: ${count}`);
}

// Крок 6. Класифікує тварину за віком («молода» або «доросла»)
function classifyAge(ageYears) {
  if (ageYears < 2) {
    return 'молода';
  } else {
    return 'доросла';
  }
}

// Крок 7. Переводить вік тварини з років у місяці
const ageInMonths = years => years * 12;

// Виклик функцій для перевірки результатів у консолі
showAnimalsBySpecies(animals, 'Котики');
showAnimalsBySpecies(animals, 'Морські свинки');
console.log('Перевірка ageInMonths(3):', ageInMonths(3));