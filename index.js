// index.js
// Логика главной страницы: загрузка популярных игр из Firestore

import { db } from './firebase-config.js';
import { collection, getDocs, limit, query } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const popularGamesGrid = document.getElementById('popularGamesGrid');

async function loadPopularGames() {
    try {
        const gamesQuery = query(collection(db, 'games'), limit(6));
        const querySnapshot = await getDocs(gamesQuery);

        if (querySnapshot.empty) {
            popularGamesGrid.innerHTML = '<div class="empty-state">Пока нет игр в каталоге. Загляните позже!</div>';
            return;
        }

        const games = [];
        querySnapshot.forEach(doc => {
            games.push({ id: doc.id, ...doc.data() });
        });

        renderGames(games);
    } catch (error) {
        console.error('Ошибка загрузки игр:', error);
        popularGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки. Попробуйте обновить страницу.</div>';
    }
}

function renderGames(games) {
    popularGamesGrid.innerHTML = '';
    games.forEach(game => {
        popularGamesGrid.appendChild(createGameCard(game));
    });
}

function createGameCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card';
    // Ведём в каталог и сразу открываем нужную игру по id
    card.onclick = () => {
        window.location.href = `catalog.html?game=${encodeURIComponent(game.id)}`;
    };

    card.innerHTML = `
        <img src="${game.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image'}"
             alt="${game.title}"
             class="game-card-image"
             onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
        <div class="game-card-body">
            <h3 class="game-card-title">${game.title}</h3>
            <span class="game-card-genre">${game.genre || 'Без жанра'}</span>
            <span class="game-card-rating">⭐ ${game.rating || 'N/A'}/10</span>
        </div>
    `;
    return card;
}

loadPopularGames();