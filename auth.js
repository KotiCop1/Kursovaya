// auth.js
// Модуль аутентификации: регистрация, вход, выход, отслеживание состояния пользователя

import { auth, db } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Email администратора (замени на свой)
const ADMIN_EMAIL = "yura.kostin.24@bk.ru";

// ===== ЭЛЕМЕНТЫ СТРАНИЦЫ АВТОРИЗАЦИИ =====
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginFormElement = document.getElementById('loginFormElement');
const registerFormElement = document.getElementById('registerFormElement');
const showRegisterBtn = document.getElementById('showRegister');
const showLoginBtn = document.getElementById('showLogin');
const authMessage = document.getElementById('authMessage');

// ===== ПЕРЕКЛЮЧЕНИЕ МЕЖДУ ФОРМАМИ =====
if (showRegisterBtn) {
    showRegisterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
        hideMessage();
    });
}

if (showLoginBtn) {
    showLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.classList.remove('active');
        loginForm.classList.add('active');
        hideMessage();
    });
}

// ===== РЕГИСТРАЦИЯ =====
if (registerFormElement) {
    registerFormElement.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;
        
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            await updateProfile(user, { displayName: name });
            
            const userRole = email === ADMIN_EMAIL ? 'admin' : 'user';
            await setDoc(doc(db, 'users', user.uid), {
                email: email,
                displayName: name,
                role: userRole,
                createdAt: new Date()
            });
            
            showMessage('Регистрация успешна! Перенаправляем...', 'success');
            
            setTimeout(() => {
                window.location.href = email === ADMIN_EMAIL ? 'admin.html' : 'index.html';
            }, 1500);
            
        } catch (error) {
            console.error('Ошибка регистрации:', error);
            showMessage(getAuthError(error.code), 'error');
        }
    });
}

// ===== ВХОД =====
if (loginFormElement) {
    loginFormElement.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            showMessage('Вход выполнен! Перенаправляем...', 'success');
            
        setTimeout(() => {
            window.location.href = email === ADMIN_EMAIL ? 'admin.html' : 'index.html';
        }, 1000);
            
        } catch (error) {
            console.error('Ошибка входа:', error);
            showMessage(getAuthError(error.code), 'error');
        }
    });
}

// ===== ОТСЛЕЖИВАНИЕ СОСТОЯНИЯ АВТОРИЗАЦИИ =====
// Эта функция работает на ВСЕХ страницах и обновляет только ссылку в навигации
onAuthStateChanged(auth, (user) => {
    const authLink = document.getElementById('authLink');
    
    if (user) {
        if (authLink) {
            authLink.textContent = `Выйти (${user.displayName || user.email})`;
            authLink.href = '#';
            authLink.onclick = async (e) => {
                e.preventDefault();
                await signOut(auth);
                window.location.href = 'index.html';
            };
        }
    } else {
        if (authLink) {
            authLink.textContent = 'Войти';
            authLink.href = 'auth.html';
            authLink.onclick = null;
        }
    }
});

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
function showMessage(text, type) {
    if (!authMessage) return;
    authMessage.textContent = text;
    authMessage.className = `auth-message ${type}`;
}

function hideMessage() {
    if (!authMessage) return;
    authMessage.className = 'auth-message';
}

function getAuthError(code) {
    const errors = {
        'auth/email-already-in-use': 'Этот email уже зарегистрирован',
        'auth/invalid-email': 'Некорректный email',
        'auth/weak-password': 'Пароль должен быть не менее 6 символов',
        'auth/user-not-found': 'Пользователь не найден',
        'auth/wrong-password': 'Неверный пароль',
        'auth/invalid-credential': 'Неверный email или пароль'
    };
    return errors[code] || 'Произошла ошибка. Попробуйте ещё раз.';
}

// Экспорт функции проверки авторизации для других модулей
export function getCurrentUser() {
    return auth.currentUser;
}

export function isAdmin() {
    return auth.currentUser && auth.currentUser.email === ADMIN_EMAIL;
}