// Verifica se o Firebase está inicializado
if (!firebase.apps.length) {
    console.error("Firebase não foi inicializado!");
} else {
    console.log("Firebase está pronto para uso");
}

// Referências do Firebase
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();
const db = firebase.firestore();

// Função para salvar dados do usuário no Firestore - VERSÃO SIMPLIFICADA
async function saveUserData(user, name = null) {
    try {
        const userData = {
            email: user.email,
            lastLogin: new Date(),
            provider: user.providerData[0].providerId,
            uid: user.uid // Adicionar UID para referência
        };
        
        // Adicionar nome se fornecido (cadastro por email/senha)
        if (name) {
            userData.name = name;
            // Só adiciona createdAt se for um novo usuário
            userData.createdAt = new Date();
        }
        
        // Se for usuário do Google, usar o nome do Google
        if (user.providerData[0].providerId === 'google.com' && user.displayName) {
            userData.name = user.displayName;
        }
        
        console.log("Salvando dados:", userData);
        await db.collection('users').doc(user.uid).set(userData, { merge: true });
        console.log("Dados do usuário salvos com sucesso!");
    } catch (error) {
        console.error("Erro ao salvar dados do usuário:", error);
    }
}
// Função para verificar autenticação
function checkAuthState() {
    auth.onAuthStateChanged((user) => {
        console.log("Estado da autenticação:", user ? "Logado" : "Deslogado");
        if (user && window.location.pathname.endsWith('cadastro.html')) {
            window.location.href = "perfil.html";  // Alterado para perfil.html
        }
    });
}

// Função para salvar dados do usuário no Firestore - VERSÃO CORRIGIDA
async function saveUserData(user, name = null) {
    try {
        console.log("Salvando dados para usuário:", user.uid);
        console.log("Nome a ser salvo:", name);
        
        const userData = {
            email: user.email,
            lastLogin: new Date(),
            provider: user.providerData[0].providerId,
            uid: user.uid
        };
        
        // Adicionar nome se fornecido
        if (name && name.trim() !== "") {
            userData.name = name.trim();
            console.log("Nome adicionado aos dados:", userData.name);
        }
        
        // Para novos usuários, adicionar data de criação
        if (name) {
            userData.createdAt = new Date();
        }
        
        // Salvar no Firestore
        await db.collection('users').doc(user.uid).set(userData, { merge: true });
        console.log("Dados salvos com sucesso no Firestore!");
        
    } catch (error) {
        console.error("Erro ao salvar dados do usuário:", error);
    }
}
// CADASTRO - ATUALIZAR DISPLAYNAME
document.getElementById("registerForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const name = document.getElementById("regName").value;
    const errorElement = document.getElementById("regErrorMessage");

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // ATUALIZAR O DISPLAYNAME NO FIREBASE AUTH
            return userCredential.user.updateProfile({
                displayName: name
            }).then(() => {
                console.log("DisplayName atualizado no Auth:", name);
                return saveUserData(userCredential.user, name);
            });
        })
        .then(() => {
            window.location.href = "perfil.html";
        })
        .catch((error) => {
            console.error("Erro no cadastro:", error);
            errorElement.textContent = `Erro: ${error.message}`;
            errorElement.style.display = "block";
        });
});

// LOGIN COM GOOGLE
["googleLogin", "googleLoginAlt"].forEach(id => {
    document.getElementById(id)?.addEventListener("click", (e) => {
        e.preventDefault();
        auth.signInWithPopup(provider)
            .then((result) => {
                // Salvar dados do usuário do Google
                return saveUserData(result.user);
            })
            .then(() => {
                window.location.href = "perfil.html";  // Alterado para perfil.html
            })
            .catch(console.error);
    });
});

// RECUPERAÇÃO DE SENHA
document.getElementById("passwordResetForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("resetEmail").value;
    
    auth.sendPasswordResetEmail(email)
        .then(() => {
            alert("E-mail enviado com sucesso!");
            document.getElementById("passwordResetModal").style.display = "none";
        })
        .catch((error) => {
            document.getElementById("resetErrorMessage").textContent = error.message;
        });
});

// Gerenciamento do Modal de Recuperação
const passwordResetModal = document.getElementById("passwordResetModal");
const resetForm = document.getElementById("passwordResetForm");
const resetErrorElement = document.getElementById("resetErrorMessage");

// Abrir modal quando clicar em "Esqueceu sua senha"
document.getElementById("forgotPassword")?.addEventListener("click", (e) => {
    e.preventDefault();
    passwordResetModal.style.display = "block";
    resetErrorElement.textContent = "";
});

// Fechar modal
document.querySelector(".close")?.addEventListener("click", () => {
    passwordResetModal.style.display = "none";
});

// Fechar modal ao clicar fora
window.addEventListener("click", (e) => {
    if (e.target === passwordResetModal) {
        passwordResetModal.style.display = "none";
    }
});

// Envio do formulário de recuperação
resetForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("resetEmail").value;
    
    try {
        // Feedback visual durante o envio
        const submitBtn = resetForm.querySelector("button[type='submit']");
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        
        await firebase.auth().sendPasswordResetEmail(email);
        
        // Sucesso
        alert(`E-mail de recuperação enviado para ${email}\nVerifique sua caixa de entrada e spam.`);
        passwordResetModal.style.display = "none";
    } catch (error) {
        console.error("Erro ao enviar e-mail:", error);
        
        // Tratamento de erros específicos
        let errorMessage;
        switch(error.code) {
            case "auth/invalid-email":
                errorMessage = "E-mail inválido";
                break;
            case "auth/user-not-found":
                errorMessage = "Nenhum usuário cadastrado com este e-mail";
                break;
            default:
                errorMessage = "Erro ao enviar e-mail. Tente novamente mais tarde.";
        }
        
        resetErrorElement.textContent = errorMessage;
        resetErrorElement.style.display = "block";
    } finally {
        const submitBtn = resetForm.querySelector("button[type='submit']");
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Link';
    }
});

// Função global de logout
window.logout = () => auth.signOut().then(() => window.location.href = "cadastro.html");

// Mostrar/Ocultar senha
function setupPasswordToggle(passwordId, toggleId) {
    const passwordInput = document.getElementById(passwordId);
    const toggleButton = document.getElementById(toggleId);
    
    if (passwordInput && toggleButton) {
        toggleButton.addEventListener('click', function(e) {
            e.preventDefault();
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // Alternar entre os ícones de olho aberto/fechado
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }
}

// Configurar para ambos os formulários
setupPasswordToggle('regPassword', 'toggleRegPassword');
setupPasswordToggle('loginPassword', 'toggleLoginPassword');
// Inicializar verificação de estado de autenticação
document.addEventListener('DOMContentLoaded', checkAuthState);