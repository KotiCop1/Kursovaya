// catalog.js
// Логика каталога: загрузка всех игр, поиск, фильтрация, модальное окно

import { db } from './firebase-config.js';
import {
    collection, getDocs, addDoc, query, where
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getCurrentUser } from './auth.js';

const catalogGamesGrid = document.getElementById('catalogGamesGrid');
const searchInput = document.getElementById('searchInput');
const genreFilter = document.getElementById('genreFilter');
const priceFilter = document.getElementById('priceFilter');
const sortFilter = document.getElementById('sortFilter');
const gameModal = document.getElementById('gameModal');
const modalBody = document.getElementById('modalBody');
const closeModal = document.querySelector('.close-modal');

let allGames = [];

// ===== ЗАГРУЗКА ВСЕХ ИГР =====
async function loadAllGames() {
    try {
        const querySnapshot = await getDocs(collection(db, 'games'));

        if (querySnapshot.empty) {
            catalogGamesGrid.innerHTML = '<div class="empty-state">Каталог пока пуст</div>';
            return;
        }

        querySnapshot.forEach(doc => {
            allGames.push({ id: doc.id, ...doc.data() });
        });

        renderGames(allGames);

        // Если перешли по ?game=ID — открываем модалку
        const gameId = new URLSearchParams(window.location.search).get('game');
        if (gameId) {
            const game = allGames.find(g => g.id === gameId);
            if (game) openGameModal(game);
        }
    } catch (error) {
        console.error('Ошибка загрузки каталога:', error);
        catalogGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки каталога</div>';
    }
}

// ===== ОТРИСОВКА =====
function renderGames(games) {
    catalogGamesGrid.innerHTML = '';
    if (games.length === 0) {
        catalogGamesGrid.innerHTML = '<div class="empty-state">Ничего не найдено</div>';
        return;
    }
    games.forEach(game => {
        catalogGamesGrid.appendChild(createGameCard(game));
    });
}

function createGameCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card';
    card.innerHTML = `
        <img src="${game.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image'}"
             alt="${game.title}"
             class="game-card-image"
             onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
        <div class="game-card-body">
            <h3 class="game-card-title">${game.title}</h3>
            <span class="game-card-genre">${game.genre || 'Без жанра'}</span>
            <span class="game-card-rating">⭐ ${game.rating || 'N/A'}/10</span>
            <button class="btn btn-primary btn-small" data-game-id="${game.id}">Подробнее</button>
        </div>
    `;
    card.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        openGameModal(game);
    });
    return card;
}

// ===== ФИЛЬТРАЦИЯ / СОРТИРОВКА =====
function filterGames() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedGenre = genreFilter.value;
    const selectedPrice = priceFilter.value;
    const selectedSort = sortFilter.value;

    let filtered = allGames.filter(game => {
        const matchesSearch = game.title.toLowerCase().includes(searchText);
        const matchesGenre = selectedGenre === 'all' || game.genre === selectedGenre;

        let matchesPrice = true;
        const price = game.price || 0;
        if (selectedPrice === 'low') matchesPrice = price <= 500;
        else if (selectedPrice === 'medium') matchesPrice = price > 500 && price <= 1500;
        else if (selectedPrice === 'high') matchesPrice = price > 1500;

        return matchesSearch && matchesGenre && matchesPrice;
    });

    if (selectedSort === 'price_asc') filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
    else if (selectedSort === 'price_desc') filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
    else if (selectedSort === 'rating_desc') filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));

    renderGames(filtered);
}

// Один блок слушателей (без дублей)
searchInput.addEventListener('input', filterGames);
genreFilter.addEventListener('change', filterGames);
priceFilter.addEventListener('change', filterGames);
sortFilter.addEventListener('change', filterGames);

// ===== МОДАЛЬНОЕ ОКНО =====
function openGameModal(game) {
    const user = getCurrentUser();

    let actionButtons = '';
    if (user) {
        actionButtons = `
            <div class="game-card-actions" style="margin-top: 1rem;">
                <button class="btn btn-primary btn-small" id="addToLibraryBtn">В библиотеку</button>
                <button class="btn btn-secondary btn-small" id="addToWishlistBtn">В вишлист</button>
            </div>
        `;
    } else {
        actionButtons = `
            <p style="color: var(--text-secondary); margin-top: 1rem; text-align: center;">
                <a href="auth.html" style="color: var(--accent);">Войдите</a>, чтобы добавить игру в библиотеку
            </p>
        `;
    }

    let marketplaceLinks = '';
    if (game.ggsellLink || game.playerokLink || game.funpayLink) {
        marketplaceLinks = `
            <div class="marketplace-links">
                <h4>Где купить дешевле:</h4>
                ${game.ggsellLink ? `<a href="${game.ggsellLink}" target="_blank" rel="noopener" class="btn btn-secondary btn-small">GGSell</a>` : ''}
                ${game.playerokLink ? `<a href="${game.playerokLink}" target="_blank" rel="noopener" class="btn btn-secondary btn-small">Playerok</a>` : ''}
                ${game.funpayLink ? `<a href="${game.funpayLink}" target="_blank" rel="noopener" class="btn btn-secondary btn-small">FunPay</a>` : ''}
            </div>
        `;
    }

    modalBody.innerHTML = `
        <img src="${game.imageUrl || 'https://via.placeholder.com/700x300?text=No+Image'}"
             alt="${game.title}"
             class="modal-game-image">
        <h2 class="modal-game-title">${game.title}</h2>
        <div class="modal-game-info">
            <span>Жанр: <strong>${game.genre || 'Не указан'}</strong></span>
            <span>Рейтинг: <strong>⭐ ${game.rating || 'N/A'}/10</strong></span>
            <span>Год: <strong>${game.releaseYear || 'Не указан'}</strong></span>
            <span>Цена: <strong>${game.price || 0} ₽</strong></span>
        </div>
        <p class="modal-game-description">${game.description || 'Описание отсутствует'}</p>
        ${marketplaceLinks}
        ${actionButtons}
    `;

    gameModal.classList.add('active');

    const addToLibraryBtn = document.getElementById('addToLibraryBtn');
    const addToWishlistBtn = document.getElementById('addToWishlistBtn');

    if (addToLibraryBtn) {
        addToLibraryBtn.addEventListener('click', async () => {
            const ok = await addGameToUser(game.id, 'library');
            if (ok) {
                addToLibraryBtn.textContent = '✓ В библиотеке';
                addToLibraryBtn.disabled = true;
            }
        });
    }
    if (addToWishlistBtn) {
        addToWishlistBtn.addEventListener('click', async () => {
            const ok = await addGameToUser(game.id, 'wishlist');
            if (ok) {
                addToWishlistBtn.textContent = '✓ В вишлисте';
                addToWishlistBtn.disabled = true;
            }
        });
    }
}

// ===== ДОБАВЛЕНИЕ В БИБЛИОТЕКУ / ВИШЛИСТ =====
async function addGameToUser(gameId, status) {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'auth.html';
        return false;
    }

    try {
        const existingQuery = query(
            collection(db, 'user_libraries'),
            where('userId', '==', user.uid),
            where('gameId', '==', gameId)
        );
        const existing = await getDocs(existingQuery);

        if (!existing.empty) {
            showToast('Эта игра уже добавлена', 'info');
            return false;
        }

        await addDoc(collection(db, 'user_libraries'), {
            userId: user.uid,
            gameId,
            status,
            addedAt: new Date()
        });

        showToast(status === 'library' ? 'Добавлено в библиотеку' : 'Добавлено в вишлист', 'success');
        return true;
    } catch (error) {
        console.error('Ошибка добавления:', error);
        showToast('Ошибка при добавлении игры', 'error');
        return false;
    }
}

// ===== ЗАКРЫТИЕ =====
closeModal.addEventListener('click', () => gameModal.classList.remove('active'));
gameModal.addEventListener('click', (e) => {
    if (e.target === gameModal) gameModal.classList.remove('active');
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

loadAllGames();