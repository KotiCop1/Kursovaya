// library.js
// Логика страницы "Моя библиотека": загрузка user_libraries + игр, вкладки, удаление

import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    collection, getDocs, query, where, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const libraryGamesGrid = document.getElementById('libraryGamesGrid');
const wishlistGamesGrid = document.getElementById('wishlistGamesGrid');
const authRequired = document.getElementById('authRequired');
const libraryTabs = document.querySelector('.library-tabs');
const libraryContent = document.getElementById('libraryContent');
const wishlistContent = document.getElementById('wishlistContent');

let allGames = [];
let userLibrary = [];

// ===== АВТОРИЗАЦИЯ =====
onAuthStateChanged(auth, async (user) => {
    if (user) {
        authRequired.style.display = 'none';
        libraryTabs.style.display = 'flex';
        // по умолчанию показываем вкладку "Библиотека"
        libraryContent.classList.add('active');
        wishlistContent.classList.remove('active');
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.tab-btn[data-tab="library"]').classList.add('active');
        await loadUserLibrary(user.uid);
    } else {
        authRequired.style.display = 'block';
        libraryTabs.style.display = 'none';
        libraryContent.classList.remove('active');
        wishlistContent.classList.remove('active');
    }
});

// ===== ЗАГРУЗКА =====
async function loadUserLibrary(uid) {
    try {
        // Все игры
        const gamesSnap = await getDocs(collection(db, 'games'));
        allGames = [];
        gamesSnap.forEach(d => allGames.push({ id: d.id, ...d.data() }));

        // Библиотека пользователя
        const libQuery = query(collection(db, 'user_libraries'), where('userId', '==', uid));
        const libSnap = await getDocs(libQuery);
        userLibrary = [];
        libSnap.forEach(d => userLibrary.push({ id: d.id, ...d.data() }));

        renderLibrary();
        renderWishlist();
    } catch (error) {
        console.error('Ошибка загрузки библиотеки:', error);
        libraryGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки</div>';
    }
}

// ===== ОТРИСОВКА =====
function renderLibrary() {
    const items = userLibrary.filter(i => i.status === 'library');
    renderGrid(libraryGamesGrid, items, 'Библиотека пуста. Добавьте игры из каталога.');
}

function renderWishlist() {
    const items = userLibrary.filter(i => i.status === 'wishlist');
    renderGrid(wishlistGamesGrid, items, 'Вишлист пуст. Добавьте игры, которые хотите купить.');
}

function renderGrid(container, items, emptyText) {
    container.innerHTML = '';
    if (items.length === 0) {
        container.innerHTML = `<div class="empty-state">${emptyText}</div>`;
        return;
    }
    items.forEach(item => {
        const game = allGames.find(g => g.id === item.gameId);
        if (!game) return; // игра удалена из каталога — пропускаем
        const card = document.createElement('div');
        card.className = 'game-card';
        card.innerHTML = `
            <img src="${game.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image'}"
                 alt="${game.title}" class="game-card-image"
                 onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            <div class="game-card-body">
                <h3 class="game-card-title">${game.title}</h3>
                <span class="game-card-genre">${game.genre || 'Без жанра'}</span>
                <span class="game-card-rating">⭐ ${game.rating || 'N/A'}/10</span>
                <button class="btn btn-danger btn-small remove-btn" data-id="${item.id}">Удалить</button>
            </div>
        `;
        container.appendChild(card);
    });

    container.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => removeFromLibrary(btn.dataset.id));
    });
}

// ===== УДАЛЕНИЕ ИЗ БИБЛИОТЕКИ =====
async function removeFromLibrary(recordId) {
    if (!confirm('Удалить эту игру из библиотеки?')) return;
    try {
        await deleteDoc(doc(db, 'user_libraries', recordId));
        userLibrary = userLibrary.filter(i => i.id !== recordId);
        renderLibrary();
        renderWishlist();
        showToast('Удалено', 'success');
    } catch (error) {
        console.error('Ошибка удаления:', error);
        showToast('Ошибка удаления', 'error');
    }
}

// ===== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК =====
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab + 'Content').classList.add('active');
    });
});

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