'use strict';
(function(){
  const storage = window.CTQuiz.storage;
  const ui = window.CTQuiz.ui;
  const game = window.CTQuiz.game;
  const admin = window.CTQuiz.admin;
  const wheel = window.CTQuiz.wheel;
  const { THEMES } = window.CTQuiz.data;

  const state = {
    isAdmin: storage.getAuthState(),
    mode: 'solo',
    roundsPerPlayer: 10,
    selectedSoloId: storage.getPreferredPlayerId(''),
    selectedMultiIds: [],
    guestName: '',
    matchPlayers: [],
    currentPlayerIndex: 0,
    turnIndex: 0,
    totalTurns: 0,
    currentTheme: null,
    currentQuestion: null,
    currentQuestionStart: 0,
    usedQuestionIds: [],
    currentSessionRounds: [],
    combo: 0,
    lastThemeId: '',
    timer: {
      total: 20,
      left: 20,
      intervalId: null
    },
    wheelAngle: 0
  };
  window.CTQuiz.state = state;

  async function sha256(text){
    const encoded = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return [...new Uint8Array(hashBuffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function syncAdminUi(){
    ui.setAdminVisibility(state.isAdmin);
    if (state.isAdmin) {
      ui.$('#header-admin-btn').textContent = 'Painel';
      ui.$('#header-admin-btn').dataset.action = 'admin-panel';
    } else {
      ui.$('#header-admin-btn').textContent = 'Admin';
      ui.$('#header-admin-btn').dataset.action = 'admin-login';
    }
  }

  function setMode(mode){
    state.mode = mode;
    state.selectedMultiIds = [];
    if (mode === 'solo') {
      state.selectedSoloId = storage.getPreferredPlayerId(state.selectedSoloId);
    }
    ui.renderSetup();
  }

  function chooseSoloPlayer(playerId){
    if (state.selectedSoloId === playerId) {
      state.selectedSoloId = '';
      storage.setPendingPlayerId('');
      storage.setCurrentPlayerId('');
    } else {
      state.selectedSoloId = playerId;
      state.guestName = '';
      const guest = ui.$('#guest-name');
      if (guest) guest.value = '';
      storage.setPendingPlayerId(playerId);
      storage.setCurrentPlayerId(playerId);
    }
    ui.renderSetup();
  }

  function chooseMultiPlayer(playerId){
    const index = state.selectedMultiIds.indexOf(playerId);
    if (index >= 0) {
      state.selectedMultiIds.splice(index, 1);
    } else if (state.selectedMultiIds.length < 4) {
      state.selectedMultiIds.push(playerId);
    }
    ui.renderSetup();
  }

  async function handleAdminLogin(){
    const user = ui.$('#login-user').value.trim();
    const pass = ui.$('#login-pass').value;
    if (user !== 'admin') {
      return ui.showToast('Usuário administrativo inválido.', 'error');
    }
    const savedHash = storage.getAdminHash();
    if (!savedHash) {
      if (!pass || pass.length < 4) {
        return ui.showToast('Defina uma senha com pelo menos 4 caracteres.', 'error');
      }
      storage.setAdminHash(await sha256(pass));
      ui.showToast('Senha administrativa criada neste navegador. Entre novamente.', 'success');
      ui.$('#login-pass').value = '';
      return;
    }
    const incomingHash = await sha256(pass);
    if (incomingHash !== savedHash) return ui.showToast('Senha incorreta.', 'error');
    state.isAdmin = true;
    storage.setAuthState(true);
    syncAdminUi();
    admin.open();
  }

  function logoutAdmin(){
    state.isAdmin = false;
    storage.setAuthState(false);
    syncAdminUi();
    ui.showToast('Sessão administrativa encerrada.', 'info');
    ui.showScreen('screen-setup');
  }

  function openLogin(){
    ui.showScreen('screen-login');
  }

  function openRegister(){
    ui.showScreen('screen-register');
  }

  function openSetup(){
    state.selectedSoloId = storage.getPreferredPlayerId(state.selectedSoloId);
    ui.renderSetup();
    ui.showScreen('screen-setup');
  }

  function handleRegister(){
    const name = ui.$('#register-name').value.trim();
    const nick = ui.$('#register-nick').value.trim();
    const turma = ui.$('#register-class').value.trim();
    if (!name || !nick) return ui.showToast('Preencha nome e apelido.', 'error');
    const players = storage.getPlayers();
    if (players.some(player => player.nick.toLowerCase() === nick.toLowerCase())) {
      return ui.showToast('Este apelido já está em uso.', 'error');
    }
    const player = storage.createPlayer({ name, nick, turma });
    state.selectedSoloId = player.id;
    state.guestName = '';
    ui.$('#register-name').value = '';
    ui.$('#register-nick').value = '';
    ui.$('#register-class').value = '';
    ui.renderSetup();
    ui.showToast(`Conta criada. Perfil ${player.nick} pronto para jogar.`, 'success');
    openSetup();
  }

  function bindCoreEvents(){
    ui.$('#header-play-btn').addEventListener('click', openSetup);
    ui.$('#header-register-btn').addEventListener('click', openRegister);
    ui.$('#header-logout-btn').addEventListener('click', logoutAdmin);
    ui.$('#header-admin-btn').addEventListener('click', () => {
      const action = ui.$('#header-admin-btn').dataset.action;
      if (action === 'admin-panel') admin.open();
      else openLogin();
    });
    ui.$('#admin-go-play-btn').addEventListener('click', openSetup);
    ui.$$('[data-close-question-modal]').forEach(button => button.addEventListener('click', () => { const modal = ui.$('#question-modal'); if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open'); }));

    ui.$('#login-submit').addEventListener('click', handleAdminLogin);
    ui.$('#login-pass').addEventListener('keydown', event => {
      if (event.key === 'Enter') handleAdminLogin();
    });
    ui.$('#login-go-setup').addEventListener('click', openSetup);

    ui.$('#register-submit').addEventListener('click', handleRegister);
    ui.$('#register-play-guest').addEventListener('click', openSetup);

    ui.$('#setup-mode-solo').addEventListener('click', () => setMode('solo'));
    ui.$('#setup-mode-multi').addEventListener('click', () => setMode('multi'));
    ui.$('#guest-name').addEventListener('input', event => {
      state.guestName = event.target.value.trimStart();
      if (state.guestName) {
        state.selectedSoloId = '';
        storage.setPendingPlayerId('');
        storage.setCurrentPlayerId('');
      }
      ui.renderSetup();
    });

    ui.$$('.round-btn').forEach(button => button.addEventListener('click', () => {
      state.roundsPerPlayer = Number(button.dataset.rounds);
      ui.renderSetup();
    }));

    ui.$('#start-game-btn').addEventListener('click', () => game.start());
    ui.$('#spin-btn').addEventListener('click', () => game.spin());
    ui.$('#next-turn-btn').addEventListener('click', () => game.nextTurn());
    ui.$('#finish-btn').addEventListener('click', () => game.finish());
    ui.$('#play-again-btn').addEventListener('click', () => openSetup());
    ui.$('#final-admin-btn').addEventListener('click', () => admin.open());

    document.addEventListener('click', event => {
      const soloCard = event.target.closest('[data-solo-player]');
      if (soloCard) return chooseSoloPlayer(soloCard.dataset.soloPlayer);
      const multiCard = event.target.closest('[data-multi-player]');
      if (multiCard) return chooseMultiPlayer(multiCard.dataset.multiPlayer);
      const answerButton = event.target.closest('[data-answer]');
      if (answerButton) return game.answer(Number(answerButton.dataset.answer));
      const adminNav = event.target.closest('[data-admin-tab]');
      if (adminNav) return admin.setTab(adminNav.dataset.adminTab);
    });

    document.addEventListener('keydown', event => {
      const activeScreen = document.querySelector('.screen.active')?.id;
      const targetTag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)) return;
      if (activeScreen === 'screen-roulette' && event.code === 'Space') {
        event.preventDefault();
        game.spin();
      }
      if (activeScreen === 'screen-question') {
        const map = { a: 0, b: 1, c: 2, d: 3 };
        const key = event.key.toLowerCase();
        if (key in map) {
          const button = ui.$(`[data-answer="${map[key]}"]`);
          if (button && !button.disabled) button.click();
        }
        if (event.key === 'Enter') {
          if (!ui.$('#next-turn-btn').hidden) ui.$('#next-turn-btn').click();
          else if (!ui.$('#finish-btn').hidden) ui.$('#finish-btn').click();
        }
      }
    });
  }

  function bindAdminEvents(){
    admin.bindDelegatedActions();
    ui.fillSelect(ui.$('#question-theme-filter'), THEMES, 'Todos os temas');
    ui.$('#question-search').addEventListener('input', () => admin.renderQuestions());
    ui.$('#question-theme-filter').addEventListener('change', () => admin.renderQuestions());
    ui.$('#question-diff-filter').addEventListener('change', () => admin.renderQuestions());
    ui.$('#question-new-btn').addEventListener('click', () => admin.openQuestionModal());
    ui.$('#question-export-btn').addEventListener('click', () => admin.exportQuestions());
    ui.$('#player-export-btn').addEventListener('click', () => admin.exportPlayers());
    ui.$('#player-clear-history-btn').addEventListener('click', () => admin.clearHistory());
    ui.$('#player-search').addEventListener('input', () => admin.renderPlayers());
    ui.$('#question-modal-save').addEventListener('click', () => admin.saveQuestion());
    ui.$('#question-import-file').addEventListener('change', async event => {
      const file = event.target.files[0];
      if (!file) return;
      const text = await file.text();
      admin.importQuestions(text);
      event.target.value = '';
    });
  }

  function init(){
    wheel.init();
    game.init();
    bindCoreEvents();
    bindAdminEvents();
    syncAdminUi();
    ui.renderSetup();
    admin.renderAll();
    ui.$('#final-admin-btn').hidden = !state.isAdmin;
    ui.showScreen('screen-setup');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
