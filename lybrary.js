// library.js
// Логика личной библиотеки и вишлиста пользователя

import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    collection, query, where, getDocs, deleteDoc, doc, documentId 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const libraryGamesGrid = document.getElementById('libraryGamesGrid');
const wishlistGamesGrid = document.getElementById('wishlistGamesGrid');
const libraryContent = document.getElementById('libraryContent');
const wishlistContent = document.getElementById('wishlistContent');
const authRequired = document.getElementById('authRequired');
const tabButtons = document.querySelectorAll('.tab-btn');

// ===== ПЕРЕКЛЮЧЕНИЕ ТАБОВ =====
tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        
        // Убираем активный класс со всех кнопок и контента
        tabButtons.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Добавляем активный класс на выбранную вкладку
        btn.classList.add('active');
        if (tab === 'library') {
            libraryContent.classList.add('active');
        } else {
            wishlistContent.classList.add('active');
        }
    });
});

// ===== ОТСЛЕЖИВАНИЕ АВТОРИЗАЦИИ =====
onAuthStateChanged(auth, async (user) => {
    if (user) {
        // Пользователь авторизован
        authRequired.style.display = 'none';
        
        // ВАЖНО: НЕ трогаем style.display у табов!
        // Только сбрасываем инлайн-стили (если они были) и управляем классами
        libraryContent.style.display = '';
        wishlistContent.style.display = '';
        
        // По умолчанию активен таб "Библиотека"
        libraryContent.classList.add('active');
        wishlistContent.classList.remove('active');
        
        // Загружаем данные
        await loadUserLibrary(user.uid);
        await loadUserWishlist(user.uid);
    } else {
        // Пользователь не авторизован
        authRequired.style.display = 'block';
        
        // Сбрасываем инлайн-стили
        libraryContent.style.display = '';
        wishlistContent.style.display = '';
        
        // Убираем классы активности
        libraryContent.classList.remove('active');
        wishlistContent.classList.remove('active');
    }
});

// ===== ЗАГРУЗКА БИБЛИОТЕКИ =====
async function loadUserLibrary(userId) {
    try {
        const q = query(
            collection(db, 'user_libraries'),
            where('userId', '==', userId)
        );
        const querySnapshot = await getDocs(q);
        
        const libraryDocs = querySnapshot.docs.filter(doc => doc.data().status === 'library');
        
        if (libraryDocs.length === 0) {
            libraryGamesGrid.innerHTML = '<div class="empty-state">Ваша библиотека пуста. Добавьте игры из каталога!</div>';
            return;
        }
        
        const games = [];
        for (const docSnap of libraryDocs) {
            const data = docSnap.data();
            const gameQuery = query(
                collection(db, 'games'),
                where(documentId(), '==', data.gameId)
            );
            const gameDoc = await getDocs(gameQuery);
            
            if (!gameDoc.empty) {
                const gameData = gameDoc.docs[0].data();
                games.push({
                    libraryId: docSnap.id,
                    gameId: data.gameId,
                    ...gameData
                });
            }
        }
        
        renderGames(games, libraryGamesGrid, 'library');
        
    } catch (error) {
        console.error('Ошибка загрузки библиотеки:', error);
        libraryGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки. Проверьте консоль (F12).</div>';
    }
}

// ===== ЗАГРУЗКА ВИШЛИСТА =====
async function loadUserWishlist(userId) {
    try {
        const q = query(
            collection(db, 'user_libraries'),
            where('userId', '==', userId)
        );
        const querySnapshot = await getDocs(q);
        
        const wishlistDocs = querySnapshot.docs.filter(doc => doc.data().status === 'wishlist');
        
        if (wishlistDocs.length === 0) {
            wishlistGamesGrid.innerHTML = '<div class="empty-state">Ваш вишлист пуст. Добавьте игры, которые хотите купить!</div>';
            return;
        }
        
        const games = [];
        for (const docSnap of wishlistDocs) {
            const data = docSnap.data();
            const gameQuery = query(
                collection(db, 'games'),
                where(documentId(), '==', data.gameId)
            );
            const gameDoc = await getDocs(gameQuery);
            
            if (!gameDoc.empty) {
                const gameData = gameDoc.docs[0].data();
                games.push({
                    libraryId: docSnap.id,
                    gameId: data.gameId,
                    ...gameData
                });
            }
        }
        
        renderGames(games, wishlistGamesGrid, 'wishlist');
        
    } catch (error) {
        console.error('Ошибка загрузки вишлиста:', error);
        wishlistGamesGrid.innerHTML = '<div class="empty-state">Ошибка загрузки. Проверьте консоль (F12).</div>';
    }
}

// ===== ОТРИСОВКА ИГР =====
function renderGames(games, container, type) {
    container.innerHTML = '';
    
    games.forEach(game => {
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
                <div class="game-card-actions">
                    <button class="btn btn-danger btn-small remove-btn" data-library-id="${game.libraryId}">Удалить</button>
                </div>
            </div>
        `;
        
        const removeBtn = card.querySelector('.remove-btn');
        removeBtn.addEventListener('click', async () => {
            if (confirm('Удалить игру из ' + (type === 'library' ? 'библиотеки?' : 'вишлиста?'))) {
                await removeGameFromUser(game.libraryId, type);
            }
        });
        
        container.appendChild(card);
    });
}

// ===== УДАЛЕНИЕ ИГРЫ =====
async function removeGameFromUser(libraryId, type) {
    try {
        await deleteDoc(doc(db, 'user_libraries', libraryId));
        
        const user = auth.currentUser;
        if (type === 'library') {
            await loadUserLibrary(user.uid);
        } else {
            await loadUserWishlist(user.uid);
        }
    } catch (error) {
        console.error('Ошибка удаления:', error);
        alert('Ошибка при удалении');
    }
}
