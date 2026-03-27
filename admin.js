'use strict';
(function(){
  const { THEMES } = window.CTQuiz.data;
  const storage = window.CTQuiz.storage;
  const ui = window.CTQuiz.ui;

  const admin = {
    editingQuestionId: '',
    currentTab: 'dashboard',
    ensure(){
      if (!window.CTQuiz.state.isAdmin) {
        ui.showToast('Acesso restrito ao painel administrativo.', 'error');
        ui.showScreen('screen-login');
        return false;
      }
      return true;
    },
    open(){
      if (!this.ensure()) return;
      this.renderAll();
      ui.showScreen('screen-admin');
    },
    setTab(tab){
      if (!this.ensure()) return;
      this.currentTab = tab;
      ui.$$('.admin-nav-btn').forEach(button => button.classList.toggle('active', button.dataset.adminTab === tab));
      ui.$$('.admin-panel').forEach(panel => panel.hidden = panel.id !== `admin-panel-${tab}`);
      if (tab === 'dashboard') this.renderDashboard();
      if (tab === 'questions') this.renderQuestions();
      if (tab === 'players') this.renderPlayers();
      if (tab === 'stats') this.renderStats();
    },
    renderAll(){
      this.renderDashboard();
      this.renderQuestions();
      this.renderPlayers();
      this.renderStats();
      this.setTab(this.currentTab || 'dashboard');
    },
    renderDashboard(){
      const questions = storage.getQuestions();
      const players = storage.getPlayers();
      const sessions = storage.getSessions();
      const activeQuestions = questions.filter(question => question.active !== false).length;
      const cards = [
        { label: 'Total perguntas', value: questions.length, tone: 'green' },
        { label: 'Ativas', value: activeQuestions, tone: 'blue' },
        { label: 'Jogadores', value: players.length, tone: 'amber' },
        { label: 'Partidas', value: sessions.length, tone: 'red' }
      ];
      ui.$('#dashboard-cards').innerHTML = cards.map(card => `
        <article class="metric-card ${card.tone}">
          <strong>${card.value}</strong>
          <span>${card.label}</span>
        </article>
      `).join('');

      ui.$('#dashboard-themes').innerHTML = THEMES.map(theme => {
        const count = questions.filter(question => question.theme === theme.id).length;
        const percent = questions.length ? Math.round((count / questions.length) * 100) : 0;
        return `
          <div class="theme-row">
            <div class="theme-row-top"><span>${theme.icon} ${theme.label}</span><span>${count}</span></div>
            <div class="theme-bar"><span style="width:${percent}%;background:${theme.color}"></span></div>
          </div>
        `;
      }).join('');

      const lastSessions = [...sessions].sort((a, b) => new Date(b.dateISO || 0) - new Date(a.dateISO || 0)).slice(0, 8);
      ui.$('#dashboard-recent').innerHTML = lastSessions.length ? lastSessions.map(session => `
        <div class="list-row">
          <strong>${ui.safeHtml(session.winner)}</strong>
          <span class="pill">${session.score} pts</span>
          <small>${ui.safeHtml(session.date)}</small>
        </div>
      `).join('') : '<div class="empty-state"><span>📈</span><p>Nenhuma partida registrada ainda.</p></div>';
    },
    renderQuestions(){
      const search = ui.$('#question-search').value.trim().toLowerCase();
      const themeFilter = ui.$('#question-theme-filter').value;
      const diffFilter = ui.$('#question-diff-filter').value;
      const questions = storage.getQuestions();
      const filtered = questions.filter(question => {
        const matchesSearch = !search || question.q.toLowerCase().includes(search) || question.opts.some(option => option.toLowerCase().includes(search));
        const matchesTheme = !themeFilter || question.theme === themeFilter;
        const matchesDiff = !diffFilter || String(question.diff) === diffFilter;
        return matchesSearch && matchesTheme && matchesDiff;
      });

      ui.$('#question-count').textContent = `${filtered.length} de ${questions.length} perguntas`;
      ui.$('#question-stats').innerHTML = `
        <span class="pill">${questions.length} perguntas</span>
        <span class="pill">${questions.filter(question => question.active !== false).length} ativas</span>
        <span class="pill">${new Set(questions.map(question => question.theme)).size} temas</span>
      `;

      ui.$('#questions-table-body').innerHTML = filtered.length ? filtered.map((question, index) => {
        const theme = THEMES.find(item => item.id === question.theme);
        const diffLabel = question.diff === 1 ? 'Fácil' : question.diff === 2 ? 'Médio' : 'Difícil';
        return `
          <tr>
            <td>${index + 1}</td>
            <td>
              <div class="table-primary">${ui.safeHtml(question.q)}</div>
              <div class="table-secondary">${ui.safeHtml(question.explain || 'Sem explicação')}</div>
            </td>
            <td><span class="tag" style="background:${theme.color}22;color:${theme.color}">${theme.icon} ${theme.label}</span></td>
            <td><span class="tag neutral">${diffLabel}</span></td>
            <td><span class="tag ${question.active !== false ? 'success' : 'neutral'}">${question.active !== false ? 'Ativa' : 'Inativa'}</span></td>
            <td class="actions-cell">
              <button type="button" class="mini-btn" data-preview-question="${question.id}">Preview</button>
              <button type="button" class="mini-btn" data-duplicate-question="${question.id}">Duplicar</button>
              <button type="button" class="mini-btn primary" data-edit-question="${question.id}">Editar</button>
              <button type="button" class="mini-btn danger" data-delete-question="${question.id}">Excluir</button>
            </td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="6"><div class="empty-state"><span>📝</span><p>Nenhuma pergunta encontrada.</p></div></td></tr>';
    },
    openQuestionModal(questionId='', previewHtml=''){
      if (!this.ensure()) return;
      this.editingQuestionId = questionId;
      const themeSelect = ui.$('#modal-question-theme');
      const diffSelect = ui.$('#modal-question-diff');
      themeSelect.innerHTML = THEMES.map(theme => `<option value="${theme.id}">${theme.label}</option>`).join('');
      diffSelect.innerHTML = '<option value="1">Fácil</option><option value="2">Médio</option><option value="3">Difícil</option>';
      ui.$('#modal-question-preview').innerHTML = previewHtml || '';
      if (!questionId) {
        ui.$('#question-modal-title').textContent = 'Nova pergunta';
        ui.$('#modal-question-text').value = '';
        ui.$('#modal-question-explain').value = '';
        ui.$('#modal-question-active').checked = true;
        themeSelect.value = THEMES[0].id;
        diffSelect.value = '1';
        ['0','1','2','3'].forEach(index => ui.$(`#modal-option-${index}`).value = '');
        ui.$('#modal-question-correct').value = '0';
      } else {
        const question = storage.getQuestions().find(item => item.id === questionId);
        if (!question) return;
        ui.$('#question-modal-title').textContent = 'Editar pergunta';
        ui.$('#modal-question-text').value = question.q;
        ui.$('#modal-question-explain').value = question.explain || '';
        ui.$('#modal-question-active').checked = question.active !== false;
        themeSelect.value = question.theme;
        diffSelect.value = String(question.diff);
        question.opts.forEach((option, index) => ui.$(`#modal-option-${index}`).value = option);
        ui.$('#modal-question-correct').value = String(question.correct);
      }
      const modal = ui.$('#question-modal');
      if (typeof modal.showModal === 'function') modal.showModal();
      else modal.setAttribute('open', 'open');
    },
    saveQuestion(){
      if (!this.ensure()) return;
      const text = ui.$('#modal-question-text').value.trim();
      const theme = ui.$('#modal-question-theme').value;
      const diff = Number(ui.$('#modal-question-diff').value);
      const explain = ui.$('#modal-question-explain').value.trim();
      const active = ui.$('#modal-question-active').checked;
      const correct = Number(ui.$('#modal-question-correct').value);
      const opts = [0,1,2,3].map(index => ui.$(`#modal-option-${index}`).value.trim());
      if (!text || opts.some(option => !option)) {
        ui.showToast('Preencha a pergunta e todas as alternativas.', 'error');
        return;
      }
      const questions = storage.getQuestions();
      const payload = storage.normalizeQuestion({
        id: this.editingQuestionId || storage.uid('q'),
        q: text,
        theme,
        diff,
        explain,
        active,
        opts,
        correct
      });
      const existingIndex = questions.findIndex(question => question.id === payload.id);
      if (existingIndex >= 0) questions[existingIndex] = payload;
      else questions.push(payload);
      storage.saveQuestions(questions);
      ui.$('#question-modal').close();
      this.renderQuestions();
      this.renderDashboard();
      ui.showToast(existingIndex >= 0 ? 'Pergunta atualizada.' : 'Pergunta criada.', 'success');
    },
    duplicateQuestion(questionId){
      if (!this.ensure()) return;
      const questions = storage.getQuestions();
      const question = questions.find(item => item.id === questionId);
      if (!question) return;
      questions.push(storage.normalizeQuestion({ ...question, id: storage.uid('q'), q: `${question.q} (cópia)` }));
      storage.saveQuestions(questions);
      this.renderQuestions();
      this.renderDashboard();
      ui.showToast('Pergunta duplicada.', 'success');
    },
    deleteQuestion(questionId){
      if (!this.ensure()) return;
      if (!window.confirm('Excluir esta pergunta?')) return;
      storage.saveQuestions(storage.getQuestions().filter(question => question.id !== questionId));
      this.renderQuestions();
      this.renderDashboard();
      ui.showToast('Pergunta excluída.', 'success');
    },
    previewQuestion(questionId){
      const question = storage.getQuestions().find(item => item.id === questionId);
      if (!question) return;
      const theme = THEMES.find(item => item.id === question.theme);
      const previewHtml = `
        <div class="preview-box">
          <div class="preview-tags">
            <span class="tag" style="background:${theme.color}22;color:${theme.color}">${theme.icon} ${theme.label}</span>
            <span class="tag neutral">${question.diff === 1 ? 'Fácil' : question.diff === 2 ? 'Médio' : 'Difícil'}</span>
            <span class="tag ${question.active !== false ? 'success' : 'neutral'}">${question.active !== false ? 'Ativa' : 'Inativa'}</span>
          </div>
          <strong>${ui.safeHtml(question.q)}</strong>
          <ol>${question.opts.map((option, index) => `<li ${index === question.correct ? 'class="is-correct"' : ''}>${ui.safeHtml(option)}</li>`).join('')}</ol>
          <p><strong>Explicação:</strong> ${ui.safeHtml(question.explain || 'Sem explicação.')}</p>
        </div>
      `;
      this.openQuestionModal(questionId, previewHtml);
    },
    exportQuestions(){
      ui.downloadFile('perguntas_ct.json', JSON.stringify(storage.getQuestions(), null, 2), 'application/json');
      ui.showToast('Arquivo JSON exportado.', 'success');
    },
    importQuestions(raw){
      if (!this.ensure()) return;
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error('O arquivo deve conter um array.');
        const questions = storage.getQuestions();
        let imported = 0;
        parsed.forEach(item => {
          const question = storage.normalizeQuestion(item);
          if (!question.q || question.opts.some(option => !option)) return;
          if (questions.some(existing => existing.id === question.id)) question.id = storage.uid('q');
          questions.push(question);
          imported += 1;
        });
        storage.saveQuestions(questions);
        this.renderQuestions();
        this.renderDashboard();
        ui.showToast(`${imported} pergunta(s) importada(s).`, 'success');
      } catch (error) {
        ui.showToast(`Erro ao importar: ${error.message}`, 'error');
      }
    },
    renderPlayers(){
      const search = ui.$('#player-search').value.trim().toLowerCase();
      const players = storage.getPlayers().filter(player => !search || player.nick.toLowerCase().includes(search) || player.name.toLowerCase().includes(search));
      const sorted = [...players].sort((a, b) => b.best - a.best || b.games - a.games);
      ui.$('#players-table-body').innerHTML = sorted.length ? sorted.map((player, index) => {
        const accuracy = player.answered ? Math.round((player.correct / player.answered) * 100) : 0;
        return `
          <tr>
            <td>${index + 1}</td>
            <td>
              <div class="table-primary">${ui.safeHtml(player.nick)}</div>
              <div class="table-secondary">${ui.safeHtml(player.name)}</div>
            </td>
            <td>${ui.safeHtml(player.turma || '—')}</td>
            <td>${player.games}</td>
            <td>${player.best} pts</td>
            <td>${accuracy}%</td>
            <td class="actions-cell">
              <button type="button" class="mini-btn danger" data-delete-player="${player.id}">Remover</button>
            </td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="7"><div class="empty-state"><span>👥</span><p>Nenhum jogador encontrado.</p></div></td></tr>';
    },
    removePlayer(playerId){
      if (!this.ensure()) return;
      if (!window.confirm('Remover este jogador?')) return;
      storage.removePlayer(playerId);
      this.renderPlayers();
      this.renderDashboard();
      ui.renderSetup();
      ui.showToast('Jogador removido.', 'success');
    },
    exportPlayers(){
      ui.downloadFile('jogadores_ct.csv', storage.exportPlayersCsv(), 'text/csv');
      ui.showToast('CSV exportado.', 'success');
    },
    clearHistory(){
      if (!this.ensure()) return;
      if (!window.confirm('Limpar todo o histórico de partidas?')) return;
      storage.clearHistory();
      this.renderAll();
      ui.renderSetup();
      ui.showToast('Histórico limpo.', 'success');
    },
    renderStats(){
      const sessions = storage.getSessions();
      const rounds = sessions.flatMap(session => session.rounds || []);
      const themeStats = THEMES.map(theme => {
        const themeRounds = rounds.filter(round => round.theme === theme.id);
        const correct = themeRounds.filter(round => round.correct).length;
        const accuracy = themeRounds.length ? Math.round((correct / themeRounds.length) * 100) : 0;
        return { ...theme, plays: themeRounds.length, accuracy };
      });
      ui.$('#stats-theme').innerHTML = themeStats.map(item => `
        <div class="theme-row">
          <div class="theme-row-top"><span>${item.icon} ${item.label}</span><span>${item.plays} jogadas • ${item.accuracy}%</span></div>
          <div class="theme-bar"><span style="width:${item.accuracy}%;background:${item.color}"></span></div>
        </div>
      `).join('');

      const questionMap = new Map();
      storage.getQuestions().forEach(question => questionMap.set(question.id, question));
      const grouped = {};
      rounds.forEach(round => {
        if (!round.qid) return;
        grouped[round.qid] = grouped[round.qid] || { total: 0, correct: 0, time: 0 };
        grouped[round.qid].total += 1;
        if (round.correct) grouped[round.qid].correct += 1;
        if (round.responseMs) grouped[round.qid].time += round.responseMs;
      });

      const rankedQuestions = Object.entries(grouped).map(([questionId, stat]) => {
        const question = questionMap.get(questionId);
        const wrong = stat.total - stat.correct;
        const accuracy = Math.round((stat.correct / stat.total) * 100);
        return {
          questionId,
          label: question ? question.q : questionId,
          wrong,
          accuracy,
          avgSeconds: Math.round((stat.time / Math.max(1, stat.total)) / 1000)
        };
      });

      ui.$('#stats-hard').innerHTML = rankedQuestions.length ? [...rankedQuestions].sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy).slice(0, 8).map((item, index) => `
        <div class="list-row stacked">
          <strong>${index + 1}. ${ui.safeHtml(item.label)}</strong>
          <small>${item.wrong} erro(s) • ${item.accuracy}% de acerto • ${item.avgSeconds}s médio</small>
        </div>
      `).join('') : '<div class="empty-state"><span>📉</span><p>Sem dados suficientes ainda.</p></div>';

      const ranking = storage.getPlayers().sort((a, b) => b.best - a.best || b.correct - a.correct).slice(0, 8);
      ui.$('#stats-ranking').innerHTML = ranking.length ? ranking.map((player, index) => `
        <div class="list-row">
          <strong>${index + 1}º ${ui.safeHtml(player.nick)}</strong>
          <span class="pill">${player.best} pts</span>
          <small>${player.games} partida${player.games === 1 ? '' : 's'}</small>
        </div>
      `).join('') : '<div class="empty-state"><span>🏅</span><p>Nenhum ranking disponível ainda.</p></div>';

      const avgSeconds = rounds.filter(round => round.responseMs).reduce((sum, round) => sum + round.responseMs, 0) / Math.max(1, rounds.filter(round => round.responseMs).length) / 1000;
      ui.$('#stats-overview').innerHTML = `
        <article class="metric-card green"><strong>${rounds.length}</strong><span>Respostas registradas</span></article>
        <article class="metric-card blue"><strong>${Math.round(avgSeconds || 0)}s</strong><span>Tempo médio</span></article>
        <article class="metric-card amber"><strong>${sessions.length}</strong><span>Partidas salvas</span></article>
        <article class="metric-card red"><strong>${storage.getPlayers().length}</strong><span>Jogadores ativos</span></article>
      `;
    },
    bindDelegatedActions(){
      document.addEventListener('click', event => {
        const previewButton = event.target.closest('[data-preview-question]');
        if (previewButton) return this.previewQuestion(previewButton.dataset.previewQuestion);
        const duplicateButton = event.target.closest('[data-duplicate-question]');
        if (duplicateButton) return this.duplicateQuestion(duplicateButton.dataset.duplicateQuestion);
        const editButton = event.target.closest('[data-edit-question]');
        if (editButton) return this.openQuestionModal(editButton.dataset.editQuestion);
        const deleteButton = event.target.closest('[data-delete-question]');
        if (deleteButton) return this.deleteQuestion(deleteButton.dataset.deleteQuestion);
        const deletePlayerButton = event.target.closest('[data-delete-player]');
        if (deletePlayerButton) return this.removePlayer(deletePlayerButton.dataset.deletePlayer);
      });
    }
  };

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.admin = admin;
})();
