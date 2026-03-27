'use strict';
(function(){
  const { THEMES } = window.CTQuiz.data;
  const storage = window.CTQuiz.storage;
  const ui = window.CTQuiz.ui;

  const DIFFICULTY_POINTS = { 1: 10, 2: 15, 3: 20 };

  const audio = {
    context: null,
    unlocked: false,
    unlock(){
      try {
        if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)();
        if (this.context.state === 'suspended') this.context.resume();
        this.unlocked = true;
      } catch (error) {
        this.unlocked = false;
      }
    },
    tone(freq, duration, type='sine', volume=0.08, delay=0){
      if (!this.unlocked) return;
      const context = this.context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.type = type;
      oscillator.frequency.value = freq;
      gain.gain.setValueAtTime(volume, context.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + delay + duration);
      oscillator.start(context.currentTime + delay);
      oscillator.stop(context.currentTime + delay + duration);
    },
    play(kind){
      if (!this.unlocked) return;
      if (kind === 'spin') [180, 220, 260, 320, 380].forEach((freq, index) => this.tone(freq, 0.06, 'square', 0.05, index * 0.08));
      if (kind === 'theme') [523, 587, 659, 784].forEach((freq, index) => this.tone(freq, 0.12, 'sine', 0.08, index * 0.08));
      if (kind === 'correct') [523, 659, 784].forEach((freq, index) => this.tone(freq, 0.12, 'sine', 0.09, index * 0.09));
      if (kind === 'wrong') [220, 170].forEach((freq, index) => this.tone(freq, index === 0 ? 0.14 : 0.24, 'sawtooth', 0.06, index * 0.12));
      if (kind === 'timeout') this.tone(130, 0.4, 'sawtooth', 0.08, 0);
      if (kind === 'tick') this.tone(440, 0.03, 'square', 0.03, 0);
    }
  };

  const game = {
    init(){
      window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
    },
    resetMatchState(){
      const state = window.CTQuiz.state;
      state.matchPlayers = [];
      state.currentPlayerIndex = 0;
      state.turnIndex = 0;
      state.totalTurns = 0;
      state.currentTheme = null;
      state.currentQuestion = null;
      state.currentQuestionStart = 0;
      state.usedQuestionIds = [];
      state.lastThemeId = '';
      state.combo = 0;
      state.timer.left = state.timer.total;
      clearInterval(state.timer.intervalId);
      state.currentSessionRounds = [];
      state.wheelAngle = 0;
    },
    start(){
      const state = window.CTQuiz.state;
      const players = storage.getPlayers();
      this.resetMatchState();
      let matchPlayers = [];

      if (state.mode === 'solo') {
        const explicitId = state.selectedSoloId || storage.getPreferredPlayerId(state.selectedSoloId);
        const registeredPlayer = players.find(player => player.id === explicitId);
        const guestName = state.guestName.trim();

        if (registeredPlayer) {
          matchPlayers = [this.asMatchPlayer(registeredPlayer, true)];
          state.selectedSoloId = registeredPlayer.id;
          storage.setCurrentPlayerId(registeredPlayer.id);
          storage.setPendingPlayerId(registeredPlayer.id);
          state.guestName = '';
          ui.$('#guest-name').value = '';
        } else if (guestName) {
          matchPlayers = [this.asMatchPlayer({ id: '', nick: guestName, name: guestName, turma: '', color: '#94a3b8' }, false)];
          storage.setPendingPlayerId('');
          storage.setCurrentPlayerId('');
        } else {
          ui.showToast('Selecione um perfil ou digite um nome de convidado.', 'error');
          return;
        }
      } else {
        if (state.selectedMultiIds.length < 2) {
          ui.showToast('Selecione entre 2 e 4 jogadores.', 'error');
          return;
        }
        matchPlayers = state.selectedMultiIds
          .map(playerId => players.find(player => player.id === playerId))
          .filter(Boolean)
          .map(player => this.asMatchPlayer(player, true));
        if (matchPlayers.length < 2) {
          ui.showToast('Seleção de jogadores inválida.', 'error');
          return;
        }
        storage.setCurrentPlayerId(matchPlayers[0].id || '');
      }

      state.matchPlayers = matchPlayers;
      state.totalTurns = state.roundsPerPlayer * state.matchPlayers.length;
      state.currentPlayerIndex = 0;
      ui.renderProgress();
      window.CTQuiz.wheel.draw(0);
      ui.hideThemeResult();
      ui.showScreen('screen-roulette');
      ui.announce('Quiz iniciado.');
    },
    asMatchPlayer(player, registered){
      return {
        id: player.id || '',
        name: player.name || player.nick,
        nick: player.nick,
        turma: player.turma || '',
        color: player.color || '#94a3b8',
        registered: !!registered,
        score: 0,
        correct: 0,
        wrong: 0,
        rounds: 0
      };
    },
    chooseThemeIndex(){
      const state = window.CTQuiz.state;
      const questions = storage.getQuestions().filter(question => question.active !== false);
      const availableThemeIds = [...new Set(questions.map(question => question.theme))];
      const pool = THEMES.filter(theme => availableThemeIds.includes(theme.id));
      let choices = pool;
      if (pool.length > 1 && state.lastThemeId) {
        const withoutLast = pool.filter(theme => theme.id !== state.lastThemeId);
        if (withoutLast.length) choices = withoutLast;
      }
      const theme = choices[Math.floor(Math.random() * choices.length)] || THEMES[0];
      return THEMES.findIndex(item => item.id === theme.id);
    },
    spin(){
      if (!window.CTQuiz.state.matchPlayers.length || window.CTQuiz.wheel.spinning) return;
      const themeIndex = this.chooseThemeIndex();
      audio.play('spin');
      ui.hideThemeResult();
      ui.$('#spin-btn').disabled = true;
      window.CTQuiz.wheel.spin(themeIndex, theme => {
        const state = window.CTQuiz.state;
        state.currentTheme = theme;
        state.lastThemeId = theme.id;
        ui.renderThemeResult(theme);
        ui.showPreQuestion(theme);
        audio.play('theme');
        setTimeout(() => {
          ui.$('#spin-btn').disabled = false;
          this.openQuestion();
        }, 1000);
      });
    },
    pickQuestion(themeId){
      const state = window.CTQuiz.state;
      const activeQuestions = storage.getQuestions().filter(question => question.active !== false && question.theme === themeId);
      if (!activeQuestions.length) return null;

      const desiredDiff = [1, 2, 3][state.turnIndex % 3];
      let pool = activeQuestions.filter(question => !state.usedQuestionIds.includes(question.id) && question.diff === desiredDiff);
      if (!pool.length) pool = activeQuestions.filter(question => !state.usedQuestionIds.includes(question.id));
      if (!pool.length) {
        const usedInTheme = new Set(activeQuestions.map(question => question.id));
        state.usedQuestionIds = state.usedQuestionIds.filter(questionId => !usedInTheme.has(questionId));
        pool = activeQuestions.filter(question => question.diff === desiredDiff) || activeQuestions;
      }
      if (!pool.length) pool = activeQuestions;
      const question = pool[Math.floor(Math.random() * pool.length)];
      state.usedQuestionIds.push(question.id);
      return question;
    },
    openQuestion(){
      const state = window.CTQuiz.state;
      const question = this.pickQuestion(state.currentTheme.id);
      if (!question) {
        ui.showToast('Não há perguntas ativas para este tema.', 'error');
        return;
      }
      state.currentQuestion = question;
      state.currentQuestionStart = performance.now();
      state.matchPlayers[state.currentPlayerIndex].rounds += 1;
      ui.renderProgress();
      ui.renderQuestion(question, state.currentTheme, state.turnIndex + 1, state.totalTurns);
      ui.showScreen('screen-question');
      this.startTimer();
    },
    startTimer(){
      const state = window.CTQuiz.state;
      clearInterval(state.timer.intervalId);
      state.timer.left = state.timer.total;
      ui.renderTimer(state.timer.left, state.timer.total);
      state.timer.intervalId = setInterval(() => {
        state.timer.left -= 1;
        ui.renderTimer(state.timer.left, state.timer.total);
        if (state.timer.left <= 5 && state.timer.left > 0) audio.play('tick');
        if (state.timer.left <= 0) {
          clearInterval(state.timer.intervalId);
          this.timeout();
        }
      }, 1000);
    },
    stopTimer(){
      clearInterval(window.CTQuiz.state.timer.intervalId);
    },
    answer(answerIndex){
      const state = window.CTQuiz.state;
      const question = state.currentQuestion;
      if (!question) return;
      this.stopTimer();
      const currentPlayer = state.matchPlayers[state.currentPlayerIndex];
      const correct = answerIndex === question.correct;
      const responseMs = Math.round(performance.now() - state.currentQuestionStart);
      let delta = 0;
      if (correct) {
        state.combo += 1;
        const comboBonus = state.combo > 1 ? Math.min(15, (state.combo - 1) * 3) : 0;
        delta = DIFFICULTY_POINTS[question.diff] + comboBonus;
        currentPlayer.score += delta;
        currentPlayer.correct += 1;
        ui.lockAnswers(question.correct, answerIndex);
        ui.showFeedback({
          correct: true,
          message: `<strong>Correto! +${delta} pts.</strong> ${comboBonus ? `Bônus de combo: +${comboBonus}. ` : ''}${ui.safeHtml(question.explain || '')}`
        });
        ui.showFloatingScore(delta);
        ui.showConfetti('correct');
        audio.play('correct');
      } else {
        state.combo = 0;
        delta = -2;
        currentPlayer.score = Math.max(0, currentPlayer.score + delta);
        currentPlayer.wrong += 1;
        ui.lockAnswers(question.correct, answerIndex);
        ui.showFeedback({
          correct: false,
          message: `<strong>Resposta incorreta.</strong> Correta: <strong>${ui.safeHtml(question.opts[question.correct])}</strong>. ${ui.safeHtml(question.explain || '')}`
        });
        ui.showFloatingScore(delta);
        ui.shakeQuestionCard();
        ui.showConfetti('wrong');
        audio.play('wrong');
      }
      this.recordRound({
        qid: question.id,
        theme: state.currentTheme.id,
        correct,
        responseMs,
        diff: question.diff,
        playerId: currentPlayer.id,
        playerNick: currentPlayer.nick
      });
      ui.renderProgress();
      const finished = state.turnIndex + 1 >= state.totalTurns;
      ui.$('#next-turn-btn').hidden = finished;
      ui.$('#finish-btn').hidden = !finished;
      ui.announce(correct ? 'Resposta correta.' : 'Resposta incorreta.');
    },
    timeout(){
      const state = window.CTQuiz.state;
      const question = state.currentQuestion;
      if (!question) return;
      const currentPlayer = state.matchPlayers[state.currentPlayerIndex];
      currentPlayer.wrong += 1;
      state.combo = 0;
      ui.lockAnswers(question.correct, -1);
      ui.showFeedback({
        correct: false,
        message: `<strong>Tempo esgotado.</strong> Correta: <strong>${ui.safeHtml(question.opts[question.correct])}</strong>. ${ui.safeHtml(question.explain || '')}`
      });
      this.recordRound({
        qid: question.id,
        theme: state.currentTheme.id,
        correct: false,
        responseMs: state.timer.total * 1000,
        diff: question.diff,
        playerId: currentPlayer.id,
        playerNick: currentPlayer.nick
      });
      ui.shakeQuestionCard();
      audio.play('timeout');
      const finished = state.turnIndex + 1 >= state.totalTurns;
      ui.$('#next-turn-btn').hidden = finished;
      ui.$('#finish-btn').hidden = !finished;
      ui.announce('Tempo esgotado.');
    },
    recordRound(round){
      window.CTQuiz.state.currentSessionRounds.push(round);
    },
    nextTurn(){
      const state = window.CTQuiz.state;
      state.turnIndex += 1;
      if (state.turnIndex >= state.totalTurns) return this.finish();
      if (state.matchPlayers.length > 1) {
        state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.matchPlayers.length;
        storage.setCurrentPlayerId(state.matchPlayers[state.currentPlayerIndex].id || '');
      }
      state.currentQuestion = null;
      ui.renderProgress();
      ui.hideThemeResult();
      ui.showScreen('screen-roulette');
    },
    finish(){
      const state = window.CTQuiz.state;
      this.stopTimer();
      const sorted = [...state.matchPlayers].sort((a, b) => b.score - a.score || b.correct - a.correct);
      const winner = sorted[0];
      storage.appendSession({
        id: storage.uid('s'),
        winner: winner.nick,
        score: winner.score,
        date: new Date().toLocaleDateString('pt-BR'),
        dateISO: new Date().toISOString(),
        players: sorted.map(player => ({
          id: player.id,
          nick: player.nick,
          score: player.score,
          correct: player.correct,
          wrong: player.wrong,
          registered: player.registered
        })),
        rounds: state.currentSessionRounds,
        totalQuestions: state.totalTurns
      });
      storage.updatePlayerStats(state.matchPlayers);
      ui.renderFinal();
      if (window.CTQuiz.admin) window.CTQuiz.admin.renderAll();
      ui.showScreen('screen-final');
    }
  };

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.game = game;
})();
