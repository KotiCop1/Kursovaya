// admin.js
// Админ-панель: добавление, редактирование и удаление игр

import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    collection, addDoc, getDocs, deleteDoc, doc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const ADMIN_EMAIL = "yura.kostin.24@bk.ru";

// DOM
const accessDenied = document.getElementById('accessDenied');
const adminContent = document.getElementById('adminContent');
const gameForm = document.getElementById('gameForm');
const adminGamesGrid = document.getElementById('adminGamesGrid');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const editGameIdInput = document.getElementById('editGameId');

let allGames = [];

// ===== ПРОВЕРКА ПРАВ =====
onAuthStateChanged(auth, async (user) => {
    if (user && user.email === ADMIN_EMAIL) {
        accessDenied.style.display = 'none';
        adminContent.style.display = 'block';
        await loadGamesForAdmin();
    } else {
        adminContent.style.display = 'none';
        accessDenied.style.display = 'block';

        // Разные сообщения для гостя и не-админа
        if (user) {
            accessDenied.innerHTML = `
                <h3>Доступ запрещён</h3>
                <p>У вас нет прав администратора для управления каталогом.</p>
                <a href="index.html" class="btn btn-primary">На главную</a>
            `;
        } else {
            accessDenied.innerHTML = `
                <h3>Требуется вход</h3>
                <p>Войдите в аккаунт администратора, чтобы управлять каталогом.</p>
                <a href="auth.html" class="btn btn-primary">Войти</a>
            `;
        }
    }
});

// ===== ЗАГРУЗКА ИГР =====
async function loadGamesForAdmin() {
    adminGamesGrid.innerHTML = '<div class="loading">Загрузка списка игр...</div>';
    try {
        const querySnapshot = await getDocs(collection(db, 'games'));
        allGames = [];
        querySnapshot.forEach(docSnap => {
            allGames.push({ id: docSnap.id, ...docSnap.data() });
        });
        renderAdminGames();
    } catch (error) {
        console.error('Ошибка загрузки игр:', error);
        adminGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки</div>';
    }
}

// ===== ОТРИСОВКА =====
function renderAdminGames() {
    adminGamesGrid.innerHTML = '';
    if (allGames.length === 0) {
        adminGamesGrid.innerHTML = '<div class="empty-state">Каталог пуст. Добавьте первую игру!</div>';
        return;
    }
    allGames.forEach(game => {
        const card = document.createElement('div');
        card.className = 'game-card admin-game-card';
        card.innerHTML = `
            <img src="${game.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image'}"
                 alt="${game.title}" class="game-card-image"
                 onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            <div class="game-card-body">
                <h3 class="game-card-title">${game.title}</h3>
                <span class="game-card-genre">${game.genre} | ${game.price} ₽</span>
                <span class="game-card-rating">⭐ ${game.rating}/10</span>
                <div class="admin-game-actions">
                    <button class="btn btn-primary btn-small edit-btn" data-id="${game.id}">✎ Ред.</button>
                    <button class="btn btn-danger btn-small delete-btn" data-id="${game.id}">🗑 Удалить</button>
                </div>
            </div>
        `;
        adminGamesGrid.appendChild(card);
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => editGame(btn.dataset.id));
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteGame(btn.dataset.id));
    });
}

// ===== СОХРАНЕНИЕ (add / update) =====
gameForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;

    const gameId = editGameIdInput.value;
    const gameData = {
        title: document.getElementById('gameTitle').value.trim(),
        genre: document.getElementById('gameGenre').value,
        rating: parseFloat(document.getElementById('gameRating').value),
        releaseYear: parseInt(document.getElementById('gameYear').value),
        price: parseInt(document.getElementById('gamePrice').value),
        imageUrl: document.getElementById('gameImage').value.trim(),
        description: document.getElementById('gameDesc').value.trim(),
        ggsellLink: document.getElementById('linkGgsell').value.trim(),
        playerokLink: document.getElementById('linkPlayerok').value.trim(),
        funpayLink: document.getElementById('linkFunpay').value.trim(),
        updatedAt: serverTimestamp()
    };

    submitBtn.disabled = true;
    const oldText = submitBtn.textContent;
    submitBtn.textContent = gameId ? 'Сохранение...' : 'Добавление...';

    try {
        if (gameId) {
            await updateDoc(doc(db, 'games', gameId), gameData);
            showToast('Игра обновлена', 'success');
        } else {
            gameData.createdAt = serverTimestamp();
            await addDoc(collection(db, 'games'), gameData);
            showToast('Игра добавлена', 'success');
        }
        resetForm();
        await loadGamesForAdmin();
    } catch (error) {
        console.error('Ошибка сохранения:', error);
        showToast('Ошибка: ' + (error.message || 'не удалось сохранить'), 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editGameIdInput.value ? 'Сохранить изменения' : 'Добавить игру';
    }
});

// ===== РЕДАКТИРОВАНИЕ =====
function editGame(id) {
    const game = allGames.find(g => g.id === id);
    if (!game) return;

    editGameIdInput.value = game.id;
    document.getElementById('gameTitle').value = game.title || '';
    document.getElementById('gameGenre').value = game.genre || 'action';
    document.getElementById('gameRating').value = game.rating ?? '';
    document.getElementById('gameYear').value = game.releaseYear ?? '';
    document.getElementById('gamePrice').value = game.price ?? '';
    document.getElementById('gameImage').value = game.imageUrl || '';
    document.getElementById('gameDesc').value = game.description || '';
    document.getElementById('linkGgsell').value = game.ggsellLink || '';
    document.getElementById('linkPlayerok').value = game.playerokLink || '';
    document.getElementById('linkFunpay').value = game.funpayLink || '';

    formTitle.textContent = `Редактирование: ${game.title}`;
    submitBtn.textContent = 'Сохранить изменения';
    cancelBtn.style.display = 'inline-block';

    document.querySelector('.admin-form-container')
        .scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== ОТМЕНА =====
cancelBtn.addEventListener('click', resetForm);

function resetForm() {
    gameForm.reset();
    editGameIdInput.value = '';
    formTitle.textContent = 'Добавить новую игру';
    submitBtn.textContent = 'Добавить игру';
    cancelBtn.style.display = 'none';
}

// ===== УДАЛЕНИЕ =====
async function deleteGame(id) {
    const game = allGames.find(g => g.id === id);
    if (!game) return;
    if (!confirm(`Удалить игру "${game.title}"?`)) return;

    try {
        await deleteDoc(doc(db, 'games', id));
        showToast('Игра удалена', 'success');
        await loadGamesForAdmin();
    } catch (error) {
        console.error('Ошибка удаления:', error);
        showToast('Ошибка при удалении', 'error');
    }
}

// ===== ТОСТ =====
function showToast(message, type = 'success') {
    let toast = document.getElementById('globalToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'globalToast';
        document.body.appendChild(toast);
    }
    toast.className = `toast ${type}`;
    toast.textContent = message;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 3000);
}