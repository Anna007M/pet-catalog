// Обрано фреймворк Vue 3, оскільки він підключається одним CDN-скриптом без Babel та збірки й має зрозумілий декларативний синтаксис шаблонів.
const DOG_API_URL = 'https://dog.ceo/api/breeds/image/random';

const PetCard = {
  props: ['name', 'species', 'ageYears', 'img', 'alt'],
  data() {
    return {
      isFavorite: false
    };
  },
  methods: {
    toggleFavorite() {
      this.isFavorite = !this.isFavorite;
    }
  },
  template: `
    <article
      class="animal-card"
      :class="[ageYears < 2 ? 'young' : 'adult', { favorite: isFavorite }]"
      :data-species="species"
      @click="toggleFavorite"
      style="cursor: pointer;"
    >
      <h3>{{ name }} {{ isFavorite ? '★' : '☆' }}</h3>
      <p class="animal-species">Категорія: {{ species }}</p>
      <p>Вік: {{ ageYears }} р.</p>
      <p v-if="isFavorite"><strong>★ В обраному</strong></p>
      <img :src="img" :alt="alt">
    </article>
  `
};

Vue.createApp({
  components: { PetCard },
  data() {
    return {
      selectedSpecies: 'all',
      apiStatus: '',
      isLoading: false,
      nextId: 3,
      newPet: {
        name: '',
        species: '',
        ageYears: ''
      },
      animals: [
        {
          id: 1,
          name: 'Кіт породи манічкін',
          species: 'Котики',
          ageYears: 2,
          img: 'assets/img/cat.jpg',
          alt: 'Фото кота'
        },
        {
          id: 2,
          name: 'Морська свинка Бубу',
          species: 'Морські свинки',
          ageYears: 1,
          img: 'assets/img/guinea-pig.jpg',
          alt: 'Фото морської свинки Бубу'
        }
      ]
    };
  },
  computed: {
    filteredPets() {
      if (this.selectedSpecies === 'all') {
        return this.animals;
      }
      return this.animals.filter(pet => pet.species === this.selectedSpecies);
    }
  },
  methods: {
    addPet() {
      this.animals.push({
        id: this.nextId++,
        name: this.newPet.name,
        species: this.newPet.species,
        ageYears: Number(this.newPet.ageYears),
        img: this.newPet.species === 'Котики' ? 'assets/img/cat.jpg' : 'assets/img/guinea-pig.jpg',
        alt: `Фото ${this.newPet.name}`
      });
      this.newPet = { name: '', species: '', ageYears: '' };
    },
    // Асинхронне завантаження випадкового фото собаки з Dog CEO API (https://dog.ceo/api/breeds/image/random)
    async loadDogFromApi() {
      this.apiStatus = 'Завантаження...';
      this.isLoading = true;
      try {
        const response = await fetch(DOG_API_URL);
        if (!response.ok) {
          throw new Error(`Помилка HTTP: статус ${response.status}`);
        }
        const data = await response.json();
        if (data.status !== 'success') {
          throw new Error('API повернув помилковий статус');
        }
        const existingDog = this.animals.find(pet => pet.isFromApi);

        if (existingDog) {
          existingDog.img = data.message;
        } else {
          this.animals.push({
            id: this.nextId++,
            name: 'Випадковий песик з API',
            species: 'Собаки',
            ageYears: 2,
            img: data.message,
            alt: 'Фото собаки з Dog CEO API',
            isFromApi: true
          });
        }
        this.apiStatus = '';
      } catch (error) {
        this.apiStatus = 'Не вдалося завантажити фото собаки. Перевірте з’єднання та спробуйте ще раз.';
        console.error('Помилка запиту до API:', error);
      } finally {
        this.isLoading = false;
      }
    }
  },
  mounted() {
    this.loadDogFromApi();
  }
}).mount('#app');

// Перевірка підключення скрипта
console.log('script.js підключено');

/*
  Функцію ручного рендеру renderPets() та ручне оновлення DOM із практикумів 7–9
  закоментовано, оскільки виведення списку та інтерактивність перенесено на Vue-компонент PetCard.

// Дані варіанта №12 (додано поля img та alt для рендеру карток)
const animals = [
  {
    name: 'Кіт породи манічкін',
    species: 'Котики',
    ageYears: 2,
    img: 'assets/img/cat.jpg',
    alt: 'Фото кота'
  },
  {
    name: 'Морська свинка Бубу',
    species: 'Морські свинки',
    ageYears: 1,
    img: 'assets/img/guinea-pig.jpg',
    alt: 'Фото морської свинки Бубу'
  }
];

// Програмно видаляємо статичні картки-заглушки з HTML
const staticCards = document.querySelectorAll('#pets-list .animal-card');
for (const card of staticCards) {
  card.remove();
}

// Вибираємо контейнер для списку тварин
const listContainer = document.querySelector('#pets-list');

// Функція рендеру: створює картки тварин у DOM на основі масиву
function renderPets(pets) {
  listContainer.innerHTML = '';

  for (const pet of pets) {
    // Створюємо елемент картки та вкладені елементи
    const card = document.createElement('article');
    card.classList.add('animal-card');

    const title = document.createElement('h3');
    title.textContent = pet.name;

    const species = document.createElement('p');
    species.classList.add('animal-species');
    species.textContent = `Категорія: ${pet.species}`;

    const image = document.createElement('img');
    image.src = pet.img;

    // Додаємо атрибути (img.alt, data-species) та умовний клас (young / adult)
    image.alt = pet.alt;
    card.dataset.species = pet.species;

    if (pet.ageYears < 2) {
      card.classList.add('young');
    } else {
      card.classList.add('adult');
    }

    // Додаємо елементи в картку, а картку — у контейнер
    card.append(title, species, image);
    listContainer.append(card);
  }
}

// Викликаємо рендер для відображення списку на сторінці
renderPets(animals);

// Виводить у консоль тварин певного виду та підраховує їх кількість
function showAnimalsBySpecies(list, targetSpecies) {
  console.log(`Тварини виду "${targetSpecies}"`);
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

// Класифікує тварину за віком («молода» або «доросла»)
function classifyAge(ageYears) {
  if (ageYears < 2) {
    return 'молода';
  } else {
    return 'доросла';
  }
}

// Переводить вік тварини з років у місяці
const ageInMonths = years => years * 12;

// Виклик функцій для перевірки результатів у консолі
showAnimalsBySpecies(animals, 'Котики');
showAnimalsBySpecies(animals, 'Морські свинки');
console.log('Перевірка ageInMonths(3):', ageInMonths(3));

// Оновлює лічильник загальної кількості тварин на сторінці
const petsCount = document.querySelector('#pets-count');
petsCount.textContent = `Усього тварин в каталозі: ${animals.length}`;

// Обробка надсилання форми: додає нову тварину в масив, оновлює DOM та очищує форму
const addPetForm = document.querySelector('#add-pet-form');

addPetForm.addEventListener('submit', (event) => {

event.preventDefault();

const name = document.querySelector('#pet-name').value.trim();
const species = document.querySelector('#pet-species').value;
const ageYears = Number(document.querySelector('#pet-age').value);

const newPet = {
    name,
    species,
    ageYears,
    img: species === 'Котики' ? 'assets/img/cat.jpg' : 'assets/img/guinea-pig.jpg',
    alt: `Фото ${name}`
  };

  animals.push(newPet);

  renderPets(animals);
  petsCount.textContent = `Усього тварин в каталозі: ${animals.length}`;

  addPetForm.reset();

});

// Додаткова валідація віку тварини (перевірка діапазону від 0 до 50 років)
const ageInput = document.querySelector('#pet-age');

ageInput.addEventListener('input', () => {
  const age = Number(ageInput.value);

  if (ageInput.value !== '' && (age < 0 || age > 50)) {
    ageInput.setCustomValidity('Вік тварини має бути від 0 до 50 років');
  } else {
    ageInput.setCustomValidity('');
  }
});

// Фільтрація списку тварин за обраним видом через подію change
const speciesFilter = document.querySelector('#animal-type');

speciesFilter.addEventListener('change', () => {
  const selectedSpecies = speciesFilter.value;

  const filteredPets = selectedSpecies === 'all'
    ? animals
    : animals.filter((pet) => pet.species === selectedSpecies);

  renderPets(filteredPets);
  petsCount.textContent = `Усього тварин в каталозі: ${filteredPets.length}`;
});

const reloadBtn = document.querySelector('#reload-btn');
const apiStatus = document.querySelector('#api-status');

// Асинхронне завантаження випадкового фото собаки з публічного Dog CEO API (https://dog.ceo/api/breeds/image/random)
async function loadDogFromApi() {

  apiStatus.textContent = 'Завантаження...';
  reloadBtn.disabled = true;

  try {
    const response = await fetch(DOG_API_URL);

    if (!response.ok) {
      throw new Error(`Помилка HTTP: статус ${response.status}`);
    }

    const data = await response.json();
    console.log('Відповідь Dog CEO API:', data);

    if (data.status !== 'success') {
      throw new Error('API повернув помилковий статус');
    }

    const apiDog = {
      name: 'Випадковий песик з API',
      species: 'Собаки',
      ageYears: 2,
      img: data.message,
      alt: 'Фото собаки з Dog CEO API'
    };

    animals.push(apiDog);
    renderPets(animals);
    petsCount.textContent = `Усього тварин в каталозі: ${animals.length}`;
    apiStatus.textContent = '';
  } catch (error) {
    apiStatus.textContent = 'Не вдалося завантажити фото собаки. Перевірте з’єднання та спробуйте ще раз.';
    console.error('Помилка запиту до API:', error);
  } finally {
    reloadBtn.disabled = false;
  }
  
}

reloadBtn.addEventListener('click', loadDogFromApi);

loadDogFromApi();
*/