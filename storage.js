'use strict';
(function(){
  const { DEFAULT_QUESTIONS, PLAYER_COLORS, THEMES } = window.CTQuiz.data;

  const KEYS = {
    questions: 'ct4_qs',
    players: 'ct4_pl',
    sessions: 'ct4_ss',
    currentPlayerId: 'ct4_current_player_id',
    pendingPlayerId: 'ct4_pending_player_id',
    adminHash: 'ct4_admin_hash',
    authState: 'ct5_auth_state',
    mode: 'ct5_mode',
    version: 'ct5_version'
  };

  const MODE = localStorage.getItem(KEYS.mode) || 'DEMO';
  const VERSION = '5.0.0-pro';

  function read(key, fallback){
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value){
    localStorage.setItem(key, JSON.stringify(value));
    return value;
  }

  function uid(prefix){
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function clone(value){
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeQuestion(question){
    return {
      id: String(question.id || uid('q')),
      theme: THEMES.some(theme => theme.id === question.theme) ? question.theme : THEMES[0].id,
      q: String(question.q || '').trim(),
      opts: Array.isArray(question.opts) ? question.opts.slice(0, 4).map(option => String(option || '').trim()) : ['', '', '', ''],
      correct: Math.max(0, Math.min(3, Number(question.correct || 0))),
      diff: [1, 2, 3].includes(Number(question.diff)) ? Number(question.diff) : 1,
      active: question.active !== false,
      explain: String(question.explain || '').trim()
    };
  }

  function normalizePlayer(player, index){
    const nick = String(player.nick || player.name || `Jogador ${index + 1}`).trim() || `Jogador ${index + 1}`;
    const name = String(player.name || nick).trim() || nick;
    const turma = String(player.turma || player.className || '').trim();
    return {
      id: String(player.id || uid('p')),
      name,
      nick,
      turma,
      color: player.color || PLAYER_COLORS[index % PLAYER_COLORS.length],
      games: Number(player.games || 0),
      best: Number(player.best || 0),
      correct: Number(player.correct || 0),
      wrong: Number(player.wrong || 0),
      answered: Number(player.answered || 0),
      since: player.since || new Date().toLocaleDateString('pt-BR')
    };
  }

  function normalizeSession(session){
    return {
      id: session.id || uid('s'),
      winner: String(session.winner || 'Convidado'),
      score: Number(session.score || 0),
      date: session.date || new Date().toLocaleDateString('pt-BR'),
      dateISO: session.dateISO || new Date().toISOString(),
      players: Array.isArray(session.players) ? session.players : [],
      rounds: Array.isArray(session.rounds) ? session.rounds : [],
      totalQuestions: Number(session.totalQuestions || 0)
    };
  }

  function ensureDefaults(){
    const savedQuestions = read(KEYS.questions, null);
    if (!Array.isArray(savedQuestions) || !savedQuestions.length) {
      write(KEYS.questions, DEFAULT_QUESTIONS.map(normalizeQuestion));
    } else {
      write(KEYS.questions, savedQuestions.map(normalizeQuestion).filter(item => item.q && item.opts.every(Boolean)));
    }

    const savedPlayers = read(KEYS.players, []);
    write(KEYS.players, Array.isArray(savedPlayers) ? savedPlayers.map(normalizePlayer) : []);

    const savedSessions = read(KEYS.sessions, []);
    write(KEYS.sessions, Array.isArray(savedSessions) ? savedSessions.map(normalizeSession).slice(-250) : []);

    localStorage.setItem(KEYS.version, VERSION);
    if (!read(KEYS.authState, null)) write(KEYS.authState, { isAdmin: false, updatedAt: Date.now() });
  }

  function getQuestions(){
    return read(KEYS.questions, []).map(normalizeQuestion);
  }

  function saveQuestions(questions){
    return write(KEYS.questions, questions.map(normalizeQuestion));
  }

  function getPlayers(){
    return read(KEYS.players, []).map(normalizePlayer);
  }

  function savePlayers(players){
    return write(KEYS.players, players.map(normalizePlayer));
  }

  function getSessions(){
    return read(KEYS.sessions, []).map(normalizeSession);
  }

  function saveSessions(sessions){
    return write(KEYS.sessions, sessions.map(normalizeSession).slice(-250));
  }

  function createPlayer(payload){
    const players = getPlayers();
    const player = normalizePlayer({
      id: uid('p'),
      name: payload.name,
      nick: payload.nick,
      turma: payload.turma,
      color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
      games: 0,
      best: 0,
      correct: 0,
      wrong: 0,
      answered: 0,
      since: new Date().toLocaleDateString('pt-BR')
    }, players.length);
    players.push(player);
    savePlayers(players);
    setCurrentPlayerId(player.id);
    setPendingPlayerId(player.id);
    return player;
  }

  function updatePlayerStats(matchPlayers){
    const players = getPlayers();
    let changed = false;
    matchPlayers.forEach(matchPlayer => {
      if (!matchPlayer.registered || !matchPlayer.id) return;
      const index = players.findIndex(player => player.id === matchPlayer.id);
      if (index === -1) return;
      const stored = players[index];
      stored.games += 1;
      stored.best = Math.max(stored.best, matchPlayer.score);
      stored.correct += matchPlayer.correct;
      stored.wrong += matchPlayer.wrong;
      stored.answered += matchPlayer.correct + matchPlayer.wrong;
      players[index] = normalizePlayer(stored, index);
      changed = true;
    });
    if (changed) savePlayers(players);
    return players;
  }

  function appendSession(session){
    const sessions = getSessions();
    sessions.push(normalizeSession(session));
    saveSessions(sessions);
  }

  function removePlayer(playerId){
    const filtered = getPlayers().filter(player => player.id !== playerId);
    savePlayers(filtered);
    if (getCurrentPlayerId() === playerId) setCurrentPlayerId('');
    if (getPendingPlayerId() === playerId) setPendingPlayerId('');
  }

  function clearHistory(){
    const players = getPlayers().map((player, index) => normalizePlayer({ ...player, games: 0, best: 0, correct: 0, wrong: 0, answered: 0 }, index));
    savePlayers(players);
    saveSessions([]);
  }

  function setCurrentPlayerId(playerId){
    if (playerId) localStorage.setItem(KEYS.currentPlayerId, playerId);
    else localStorage.removeItem(KEYS.currentPlayerId);
  }

  function getCurrentPlayerId(){
    return localStorage.getItem(KEYS.currentPlayerId) || '';
  }

  function setPendingPlayerId(playerId){
    if (playerId) localStorage.setItem(KEYS.pendingPlayerId, playerId);
    else localStorage.removeItem(KEYS.pendingPlayerId);
  }

  function getPendingPlayerId(){
    return localStorage.getItem(KEYS.pendingPlayerId) || '';
  }

  function setAuthState(isAdmin){
    write(KEYS.authState, { isAdmin: !!isAdmin, updatedAt: Date.now() });
  }

  function getAuthState(){
    return read(KEYS.authState, { isAdmin: false }).isAdmin === true;
  }

  function getAdminHash(){
    return localStorage.getItem(KEYS.adminHash) || '';
  }

  function setAdminHash(hash){
    localStorage.setItem(KEYS.adminHash, hash);
  }

  function exportPlayersCsv(){
    const rows = getPlayers().map(player => {
      const accuracy = player.answered ? Math.round((player.correct / player.answered) * 100) : 0;
      return [player.nick, player.name, player.turma, player.games, player.best, player.correct, player.wrong, `${accuracy}%`]
        .map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',');
    });
    return ['Apelido,Nome,Turma,Partidas,Recorde,Acertos,Erros,Taxa', ...rows].join('\n');
  }

  function getPreferredPlayerId(explicitId){
    const players = getPlayers();
    const ids = [explicitId, getCurrentPlayerId(), getPendingPlayerId()].filter(Boolean);
    for (const id of ids) {
      if (players.some(player => player.id === id)) return id;
    }
    if (players.length === 1) return players[0].id;
    return '';
  }

  ensureDefaults();

  window.CTQuiz = window.CTQuiz || {};
  window.CTQuiz.storage = {
    MODE,
    VERSION,
    KEYS,
    clone,
    uid,
    read,
    write,
    getQuestions,
    saveQuestions,
    getPlayers,
    savePlayers,
    getSessions,
    saveSessions,
    createPlayer,
    updatePlayerStats,
    appendSession,
    removePlayer,
    clearHistory,
    getCurrentPlayerId,
    setCurrentPlayerId,
    getPendingPlayerId,
    setPendingPlayerId,
    getPreferredPlayerId,
    getAdminHash,
    setAdminHash,
    setAuthState,
    getAuthState,
    exportPlayersCsv,
    normalizeQuestion,
    normalizePlayer,
    normalizeSession
  };
})();
