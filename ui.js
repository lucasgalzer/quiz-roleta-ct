'use strict';
(function(){
  const { THEMES } = window.CTQuiz.data;
  const storage = window.CTQuiz.storage;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  function safeHtml(value){
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function announce(message){
    const node = $('#live-region');
    if (node) node.textContent = message;
  }

  function showToast(message, variant='info'){
    const node = $('#toast');
    if (!node) return;
    node.textContent = message;
    node.className = `toast show ${variant}`;
    announce(message);
    clearTimeout(showToast._timeout);
    showToast._timeout = setTimeout(() => node.className = 'toast', 3200);
  }

  function showScreen(screenId){
    $$('.screen').forEach(screen => screen.classList.toggle('active', screen.id === screenId));
    announce(`Tela ${screenId.replace('screen-', '')} aberta.`);
    if (screenId === 'screen-roulette' && window.CTQuiz.wheel) {
      setTimeout(() => window.CTQuiz.wheel.draw(window.CTQuiz.state.wheelAngle || 0), 50);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setAdminVisibility(isAdmin){
    document.body.classList.toggle('admin-auth', !!isAdmin);
    $$('.admin-only').forEach(element => element.hidden = !isAdmin);
    $$('.guest-only').forEach(element => element.hidden = !!isAdmin);
    $('#header-role').textContent = isAdmin ? 'Admin' : storage.MODE;
  }

  function themeById(themeId){
    return THEMES.find(theme => theme.id === themeId) || THEMES[0];
  }

  function renderSetup(){
    const state = window.CTQuiz.state;
    const players = storage.getPlayers();
    const preferredId = storage.getPreferredPlayerId(state.selectedSoloId);
    if (!players.some(player => player.id === state.selectedSoloId)) state.selectedSoloId = preferredId || '';
    else if (!state.selectedSoloId && preferredId) state.selectedSoloId = preferredId;

    $('#setup-mode-solo').classList.toggle('active', state.mode === 'solo');
    $('#setup-mode-multi').classList.toggle('active', state.mode === 'multi');
    $('#solo-setup').hidden = state.mode !== 'solo';
    $('#multi-setup').hidden = state.mode !== 'multi';

    const soloList = $('#solo-player-list');
    const multiList = $('#multi-player-list');
    const guestInput = $('#guest-name');
    if (guestInput && state.guestName !== guestInput.value) guestInput.value = state.guestName || '';

    if (!players.length) {
      soloList.innerHTML = '<div class="empty-state"><span>👤</span><p>Nenhuma conta cadastrada ainda.</p></div>';
      multiList.innerHTML = '<div class="empty-state"><span>👥</span><p>Cadastre pelo menos dois jogadores para o modo multiplayer.</p></div>';
    } else {
      soloList.innerHTML = players.map(player => `
        <button type="button" class="player-card ${state.selectedSoloId === player.id ? 'selected' : ''}" data-solo-player="${safeHtml(player.id)}">
          <span class="player-avatar" style="background:${safeHtml(player.color)}">${safeHtml(player.nick.slice(0,1).toUpperCase())}</span>
          <span class="player-content">
            <strong>${safeHtml(player.nick)}</strong>
            <small>${safeHtml(player.turma || 'Sem turma')} • ${player.games} partida${player.games === 1 ? '' : 's'} • recorde ${player.best} pts</small>
          </span>
          <span class="player-check">${state.selectedSoloId === player.id ? '✓' : ''}</span>
        </button>
      `).join('');

      multiList.innerHTML = players.map(player => `
        <button type="button" class="player-card ${state.selectedMultiIds.includes(player.id) ? 'selected' : ''}" data-multi-player="${safeHtml(player.id)}">
          <span class="player-avatar" style="background:${safeHtml(player.color)}">${safeHtml(player.nick.slice(0,1).toUpperCase())}</span>
          <span class="player-content">
            <strong>${safeHtml(player.nick)}</strong>
            <small>${safeHtml(player.turma || 'Sem turma')} • recorde ${player.best} pts</small>
          </span>
          <span class="player-check">${state.selectedMultiIds.includes(player.id) ? '✓' : ''}</span>
        </button>
      `).join('');
    }

    $$('.round-btn').forEach(button => button.classList.toggle('active', Number(button.dataset.rounds) === state.roundsPerPlayer));

    const hint = $('#setup-hint');
    if (state.mode === 'solo') {
      const selected = players.find(player => player.id === state.selectedSoloId);
      if (selected) {
        hint.innerHTML = `Perfil pronto para jogar: <strong>${safeHtml(selected.nick)}</strong>${selected.turma ? ` • ${safeHtml(selected.turma)}` : ''}.`;
      } else if (players.length) {
        hint.innerHTML = 'Selecione um perfil salvo ou digite um nome para jogar como convidado.';
      } else {
        hint.innerHTML = 'Sem conta? Crie um perfil para salvar pontuação e aparecer no ranking.';
      }
    } else {
      hint.innerHTML = state.selectedMultiIds.length >= 2
        ? `${state.selectedMultiIds.length} jogadores selecionados. Tudo pronto para começar.`
        : 'Selecione entre 2 e 4 jogadores para o modo multiplayer.';
    }
  }

  function renderCurrentPlayerBar(targetSelector){
    const state = window.CTQuiz.state;
    const host = $(targetSelector);
    if (!host) return;
    host.innerHTML = state.matchPlayers.map((player, index) => `
      <div class="score-chip ${index === state.currentPlayerIndex ? 'active' : ''}">
        <span class="score-avatar" style="background:${safeHtml(player.color)}">${safeHtml(player.nick.slice(0,1).toUpperCase())}</span>
        <span>${safeHtml(player.nick)}</span>
        <strong>${player.score}</strong>
      </div>
    `).join('');
  }

  function renderProgress(){
    const state = window.CTQuiz.state;
    const totalTurns = Math.max(1, state.totalTurns);
    const current = Math.min(state.turnIndex + 1, totalTurns);
    const percent = Math.max(0, Math.min(100, ((state.turnIndex) / totalTurns) * 100));
    const currentPlayer = state.matchPlayers[state.currentPlayerIndex];

    ['roulette-progress-label', 'question-progress-label'].forEach(id => {
      const node = document.getElementById(id);
      if (node) node.textContent = `Pergunta ${current} de ${totalTurns}`;
    });

    ['roulette-progress-fill', 'question-progress-fill'].forEach(id => {
      const node = document.getElementById(id);
      if (node) node.style.width = `${percent}%`;
    });

    ['roulette-points-label', 'question-points-label'].forEach(id => {
      const node = document.getElementById(id);
      if (node && currentPlayer) node.textContent = `${currentPlayer.score} pts`;
    });

    const turnBox = $('#turn-highlight');
    if (turnBox && currentPlayer && state.matchPlayers.length > 1) {
      turnBox.hidden = false;
      $('#turn-avatar').textContent = currentPlayer.nick.slice(0, 1).toUpperCase();
      $('#turn-avatar').style.background = currentPlayer.color;
      $('#turn-name').textContent = currentPlayer.nick;
      $('#turn-subtitle').textContent = 'É a vez deste jogador girar a roleta';
    } else if (turnBox) {
      turnBox.hidden = true;
    }

    renderCurrentPlayerBar('#roulette-player-bar');
    renderCurrentPlayerBar('#question-player-bar');
  }

  function renderThemeResult(theme){
    const result = $('#theme-result');
    if (!result) return;
    $('#theme-result-dot').style.background = theme.color;
    $('#theme-result-text').textContent = `${theme.icon} ${theme.label}`;
    result.classList.add('show');
  }

  function hideThemeResult(){
    $('#theme-result')?.classList.remove('show');
  }

  function renderQuestion(question, theme, index, total){
    $('#question-theme-tag').textContent = `${theme.icon} ${theme.label}`;
    $('#question-theme-tag').style.background = theme.color;
    $('#question-number').textContent = `Pergunta ${index} de ${total}`;
    const diffNode = $('#question-difficulty');
    diffNode.className = `difficulty diff-${question.diff}`;
    diffNode.textContent = question.diff === 1 ? 'Fácil' : question.diff === 2 ? 'Médio' : 'Difícil';
    $('#question-text').textContent = question.q;
    const answers = $('#question-options');
    answers.innerHTML = question.opts.map((option, optionIndex) => `
      <button type="button" class="answer-btn" data-answer="${optionIndex}">
        <span class="answer-letter">${['A', 'B', 'C', 'D'][optionIndex]}</span>
        <span>${safeHtml(option)}</span>
      </button>
    `).join('');
    $('#question-feedback').className = 'feedback';
    $('#question-feedback').innerHTML = '';
    $('#next-turn-btn').hidden = true;
    $('#finish-btn').hidden = true;
    announce(`Pergunta carregada. Tema ${theme.label}.`);
  }

  function lockAnswers(correctIndex, chosenIndex){
    $$('.answer-btn').forEach((button, index) => {
      button.disabled = true;
      if (index === correctIndex) button.classList.add('correct');
      else if (index === chosenIndex) button.classList.add('wrong');
      else button.classList.add('muted');
    });
  }

  function showFeedback({ correct, message }){
    const node = $('#question-feedback');
    node.className = `feedback show ${correct ? 'correct' : 'wrong'}`;
    node.innerHTML = message;
  }

  function showFloatingScore(value){
    const host = $('#question-card');
    if (!host) return;
    const bubble = document.createElement('div');
    bubble.className = `floating-score ${value >= 0 ? 'positive' : 'negative'}`;
    bubble.textContent = value >= 0 ? `+${value}` : `${value}`;
    host.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1100);
  }

  function renderTimer(left, total){
    const label = $('#timer-label');
    const fill = $('#timer-fill');
    if (!label || !fill) return;
    label.textContent = `${left}s`;
    fill.style.width = `${Math.max(0, (left / total) * 100)}%`;
    fill.classList.toggle('warn', left <= 10 && left > 5);
    fill.classList.toggle('danger', left <= 5);
  }

  function showConfetti(kind='correct'){
    const host = $('#fx-layer');
    if (!host) return;
    const total = kind === 'correct' ? 28 : 10;
    const palette = kind === 'correct'
      ? ['#8bc34a','#fbc02d','#42a5f5','#ec407a','#26c6da']
      : ['#ef5350','#ffa726','#f06292'];
    for (let index = 0; index < total; index += 1) {
      const piece = document.createElement('span');
      piece.className = 'fx-piece';
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.top = `${-20 - Math.random() * 40}px`;
      piece.style.background = palette[Math.floor(Math.random() * palette.length)];
      piece.style.animationDuration = `${0.9 + Math.random() * 1.1}s`;
      host.appendChild(piece);
      setTimeout(() => piece.remove(), 1800);
    }
  }

  function shakeQuestionCard(){
    const card = $('#question-card');
    if (!card) return;
    card.classList.add('shake');
    setTimeout(() => card.classList.remove('shake'), 420);
  }

  function showPreQuestion(theme){
    const host = $('#roulette-card');
    if (!host) return;
    const overlay = document.createElement('div');
    overlay.className = 'pre-question';
    overlay.innerHTML = `<div class="mini-spinner"></div><strong>${safeHtml(theme.icon)} ${safeHtml(theme.label)}</strong><small>Preparando a próxima pergunta…</small>`;
    host.appendChild(overlay);
    setTimeout(() => overlay.remove(), 950);
  }

  function renderFinal(){
    const state = window.CTQuiz.state;
    const sorted = [...state.matchPlayers].sort((a, b) => b.score - a.score || b.correct - a.correct);
    const winner = sorted[0];
    const accuracy = winner ? Math.round((winner.correct / Math.max(1, winner.correct + winner.wrong)) * 100) : 0;
    $('#final-score').textContent = winner ? winner.score : 0;
    $('#final-title').textContent = state.matchPlayers.length > 1 ? `Vencedor: ${winner.nick}` : `Parabéns, ${winner.nick}!`;
    $('#final-rank').textContent = accuracy >= 90 ? 'Mestre do Colégio Teutônia' : accuracy >= 70 ? 'Especialista CT' : accuracy >= 45 ? 'Conhecedor CT' : 'Explorador CT';
    $('#final-stats').innerHTML = sorted.map((player, index) => `
      <div class="final-row ${index === 0 ? 'winner' : ''}">
        <span>${index + 1}º</span>
        <strong>${safeHtml(player.nick)}</strong>
        <span>${player.score} pts</span>
      </div>
    `).join('');
    $('#final-summary').innerHTML = `
      <div class="mini-stat"><strong>${winner.score}</strong><span>Pontos</span></div>
      <div class="mini-stat"><strong>${winner.correct}</strong><span>Acertos</span></div>
      <div class="mini-stat"><strong>${winner.wrong}</strong><span>Erros</span></div>
      <div class="mini-stat"><strong>${accuracy}%</strong><span>Precisão</span></div>
    `;
  }

  function downloadFile(filename, content, type){
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function fillSelect(select, options, includeAllLabel='Todos'){ 
    if (!select) return;
    select.innerHTML = `<option value="">${includeAllLabel}</option>` + options.map(option => `<option value="${safeHtml(option.id)}">${safeHtml(option.label)}</option>`).join('');
  }

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.ui = {
    $, $$,
    safeHtml,
    showToast,
    showScreen,
    setAdminVisibility,
    announce,
    themeById,
    renderSetup,
    renderProgress,
    renderThemeResult,
    hideThemeResult,
    renderQuestion,
    lockAnswers,
    showFeedback,
    showFloatingScore,
    renderTimer,
    showConfetti,
    shakeQuestionCard,
    showPreQuestion,
    renderFinal,
    renderCurrentPlayerBar,
    downloadFile,
    fillSelect
  };
})();
