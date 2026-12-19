// Обрано фреймворк Vue 3, оскільки він підключається одним CDN-скриптом без Babel та збірки й має зрозумілий декларативний синтаксис шаблонів.
const DOG_API_URL = 'https://dog.ceo/api/breeds/image/random';
const LS_STORAGE_KEY = 'petCatalog_pets';
const DB_NAME = 'PetCatalogDB';
const DB_VERSION = 1;
const STORE_NAME = 'pets';

// Перевіряє, чи є адреса зображення безпечною (лише http://, https:// або локальний шлях assets/img/)
function isSafeImageUrl(url) {
  const value = (url || '').trim();
  if (!value) return false;

  // Блокуємо protocol-relative адреси (наприклад, //host/img.jpg)
  if (value.startsWith('//')) return false;

  // Дозволяємо локальні відносні шляхи лише всередині assets/img/ без виходу вгору (..)
  if (/^assets\/img\/[a-zA-Z0-9._/-]+$/.test(value) && !value.includes('..')) {
    return true;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Відкриває базу IndexedDB та створює об'єктне сховище з keyPath 'id' під час оновлення схеми
function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB не підтримується цим браузером.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      reject(event.target.error || new Error('Не вдалося відкрити базу IndexedDB.'));
    };
  });
}

// Додає новий запис у сховище IndexedDB через транзакцію readwrite
async function addItem(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(item);

    tx.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Помилка додавання запису в IndexedDB.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('Транзакцію додавання скасовано.'));
    };
  });
}

// Оновлює існуючий запис у сховищі IndexedDB через put у транзакції readwrite
async function updateItem(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(item);

    tx.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Помилка оновлення запису в IndexedDB.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('Транзакцію оновлення скасовано.'));
    };
  });
}

// Зчитує всі записи зі сховища IndexedDB через транзакцію readonly
async function getAllItems() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      db.close();
      resolve(request.result || []);
    };
    request.onerror = () => {
      db.close();
      reject(request.error || new Error('Помилка читання записів з IndexedDB.'));
    };
  });
}

// Видаляє запис за ключем id зі сховища IndexedDB через транзакцію readwrite
async function deleteItem(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Помилка видалення запису з IndexedDB.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('Транзакцію видалення скасовано.'));
    };
  });
}

const MIGRATION_FLAG_KEY = 'petCatalog_migratedToIndexedDB';

// Одноразово переносить дані з localStorage в IndexedDB, якщо сховище порожнє
async function migrateFromLocalStorageIfNeeded() {
  const alreadyMigrated = localStorage.getItem(MIGRATION_FLAG_KEY) === 'true';
  if (alreadyMigrated) {
    return;
  }

  const existingItems = await getAllItems();
  const localItems = loadFromLocalStorage();

  if (existingItems.length === 0 && Array.isArray(localItems) && localItems.length > 0) {
    for (const pet of localItems) {
      await addItem(pet);
    }
  }

  localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
}

function saveToLocalStorage(items) {
  try {
    localStorage.setItem(LS_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('Помилка збереження у localStorage:', error);
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(LS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.error('Помилка читання або розбору JSON з localStorage:', error);
    return null;
  }
}

// Таблиця маршрутів
const routes = [
  { path: '/', view: 'home' },
  { path: '/pets/:id', view: 'detail' },
  { path: '/species/:species', view: 'species' }
];

function matchRoute(path) {
  const pathParts = path.split('/').filter(Boolean);

  for (const route of routes) {
    const routeParts = route.path.split('/').filter(Boolean);
    if (routeParts.length !== pathParts.length) continue;

    const params = {};
    const isMatch = routeParts.every((part, i) => {
      if (part.startsWith(':')) {
        params[part.slice(1)] = decodeURIComponent(pathParts[i]);
        return true;
      }
      return part === pathParts[i];
    });

    if (isMatch) {
      return { view: route.view, params };
    }
  }

  return null;
}

const PetCard = {
  props: ['id', 'name', 'species', 'ageYears', 'photoUrl', 'notes'],
  emits: ['edit-pet', 'delete-pet'],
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
      <p v-if="notes">Нотатки: {{ notes }}</p>
      <p v-if="isFavorite"><strong>★ В обраному</strong></p>
      <img :src="photoUrl" :alt="'Фото ' + name">
      <div style="margin-top: 10px; display: flex; gap: 8px; align-items: center;">
        <a :href="'#/pets/' + id" data-link @click.stop>Детальніше</a>
        <button type="button" @click.stop="$emit('edit-pet', id)">Редагувати нотатку</button>
        <button type="button" @click.stop="$emit('delete-pet', id)">Видалити</button>
      </div>
    </article>
  `
};

Vue.createApp({
  components: { PetCard },
  data() {
    return {
      selectedSpecies: 'all',
      apiStatus: '',
      storageError: '',
      isLoading: false,
      isAnimating: true,
      animationFrameId: null,
      fishes: [],
      canvas: null,
      currentView: 'home',
      routeParams: {},
      ctx: null,
      nextId: 3,
      newPet: {
        name: '',
        species: '',
        ageYears: '',
        photoUrl: '',
        notes: ''
      },
      animals: [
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
        }
      ]
    };
  },
  computed: {
    filteredPets() {
      const speciesFilter = this.currentView === 'species'
        ? this.routeParams.species
        : this.selectedSpecies;

      if (!speciesFilter || speciesFilter === 'all') {
        return this.animals;
      }
      return this.animals.filter(pet => pet.species === speciesFilter);
    },
    selectedPet() {
      const id = Number(this.routeParams.id);
      return this.animals.find(pet => Number(pet.id) === id) || null;
    }
  },

  methods: {

    navigate(path) {
      const targetHash = '#' + path;
      if (location.hash === targetHash) {
        this.updateRoute();
      } else {
        location.hash = targetHash;
      }
    },

    handleLinkClick(event) {
      const link = event.target.closest('a[data-link]');
      if (!link) return;
      event.preventDefault();
      const href = link.getAttribute('href') || '#/';
      const path = href.startsWith('#') ? href.slice(1) : href;
      this.navigate(path);
    },

    updateRoute() {
      const path = location.hash.slice(1) || '/';
      const match = matchRoute(path);

      if (match) {
        this.currentView = match.view;
        this.routeParams = match.params;
        if (match.view === 'species') {
          this.selectedSpecies = match.params.species;
        } else if (match.view === 'home') {
          this.selectedSpecies = 'all';
        }
      } else {
        this.currentView = 'not-found';
        this.routeParams = {};
      }
    },

    async refreshPets() {
      const items = await getAllItems();
      this.animals = items;
      const maxId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
      this.nextId = Math.max(maxId + 1, 3);
      this.syncFishesWithCatalog();
    },

    async addPet() {
      const fallbackPhoto = this.newPet.species === 'Морські свинки'
        ? 'assets/img/guinea-pig.jpg'
        : 'assets/img/cat.jpg';

      const rawPhotoUrl = (this.newPet.photoUrl || '').trim();
      if (rawPhotoUrl && !isSafeImageUrl(rawPhotoUrl)) {
        this.storageError = 'Некоректна адреса фото: дозволено лише http://, https:// або локальний шлях assets/img/...';
        return;
      }

      const safePhotoUrl = rawPhotoUrl || fallbackPhoto;

    const newEntry = {
      id: this.nextId++,
      name: this.newPet.name,
      species: this.newPet.species,
      ageYears: Number(this.newPet.ageYears),
      photoUrl: safePhotoUrl,
      notes: this.newPet.notes || ''
    };

      try {
        this.storageError = '';
        await addItem(newEntry);
        await this.refreshPets();
        this.newPet = { name: '', species: '', ageYears: '', photoUrl: '', notes: '' };
      } catch (error) {
        this.storageError = 'Не вдалося зберегти запис у локальну базу даних IndexedDB.';
        console.error('Помилка addPet:', error);
      }
    },

    async editPetNotes(id) {
      const pet = this.animals.find(item => item.id === id);
      if (!pet) return;

      const updatedNotes = prompt(`Редагувати нотатку для "${pet.name}":`, pet.notes || '');
      if (updatedNotes !== null) {
        try {
          this.storageError = '';
          const updatedPet = { ...pet, notes: updatedNotes.trim() };
          await updateItem(updatedPet);
          await this.refreshPets();
        } catch (error) {
          this.storageError = 'Не вдалося оновити нотатку в базі даних IndexedDB.';
          console.error('Помилка editPetNotes:', error);
        }
      }
    },

    async deletePet(id) {
      try {
        this.storageError = '';
        await deleteItem(id);
        await this.refreshPets();
      } catch (error) {
        this.storageError = 'Не вдалося видалити запис із бази даних IndexedDB.';
        console.error('Помилка deletePet:', error);
      }
    },

   // Асинхронне завантаження випадкової тварини з локального сервера (/api/pets/random)
   async loadDogFromApi() {
    try {
    const response = await fetch('/api/pets/random');
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    const pet = await response.json();
    const exists = this.animals.some((item) => item.name === pet.name);
    if (!exists) {
      this.animals.push({
        id: Date.now(),
        name: pet.name,
        species: pet.species,
        ageYears: pet.ageYears,
        photoUrl: pet.photoUrl,
        notes: pet.notes,
        isFavorite: false
      });
    }
    } catch (error) {
    console.error('Помилка завантаження даних із локального сервера:', error);
    }
    },

   // Синхронізує кількість рибок на Canvas із поточною кількістю записів у каталозі
    syncFishesWithCatalog() {
      const targetCount = this.animals.length;
      const colors = ['#ff7043', '#ffa726', '#26a69a', '#42a5f5', '#ab47bc'];

      while (this.fishes.length < targetCount) {
        const index = this.fishes.length;
        this.fishes.push({
          x: Math.random() * (this.canvas ? this.canvas.width : 520),
          baseY: 35 + ((index * 32) % 110),
          amplitude: 12 + (index % 3) * 6,
          frequency: 0.02 + (index % 4) * 0.005,
          speed: 1.2 + (index % 3) * 0.4,
          phase: index * 1.1,
          color: colors[index % colors.length]
        });
      }

      if (this.fishes.length > targetCount) {
        this.fishes.length = targetCount;
      }
    },

  // Малює одну рибку в локальній системі координат (тіло, хвіст, око)
    drawFish(ctx, fish, y) {
      ctx.save();
      ctx.translate(fish.x, y);

      // Хвіст
      ctx.fillStyle = fish.color;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-24, -8);
      ctx.lineTo(-24, 8);
      ctx.closePath();
      ctx.fill();

      // Тіло
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Око
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(8, -2, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    // Запускає покадровий цикл анімації через requestAnimationFrame (очищення кадру та рух по синусоїді)
    animateFishes() {
      if (!this.ctx || !this.canvas || !this.isAnimating) {
        return;
      }

      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (const fish of this.fishes) {
        fish.x += fish.speed;
        if (fish.x > this.canvas.width + 25) {
          fish.x = -25;
        }
        const y = fish.baseY + Math.sin(fish.x * fish.frequency + fish.phase) * fish.amplitude;
        this.drawFish(this.ctx, fish, y);
      }

      this.animationFrameId = requestAnimationFrame(this.animateFishes);
    },

    // Перемикає стан анімації (Старт / Пауза) та зупиняє цикл через cancelAnimationFrame
    toggleAnimation() {
      this.isAnimating = !this.isAnimating;

      if (this.isAnimating) {
        this.animateFishes();
      } else if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
    }
  },

  async mounted() {
    this.canvas = document.querySelector('#pets-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    try {
      this.storageError = '';
      await openDB();
      await migrateFromLocalStorageIfNeeded();
      await this.refreshPets();
    } catch (error) {
      this.storageError = 'Локальна база даних IndexedDB недоступна у цьому режимі браузера. Дані тимчасово відображаються без збереження в IndexedDB.';
      console.error('Помилка ініціалізації IndexedDB:', error);
    }

    await this.loadDogFromApi();
    this.syncFishesWithCatalog();
    this.animateFishes();
    this.updateRoute();
    window.addEventListener('hashchange', this.updateRoute);
    document.addEventListener('click', this.handleLinkClick);
  },

  // Коректно зупиняє цикл анімації перед розмонтуванням застосунку
  beforeUnmount() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      window.removeEventListener('hashchange', this.updateRoute);
      document.removeEventListener('click', this.handleLinkClick);
      this.animationFrameId = null;
    }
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