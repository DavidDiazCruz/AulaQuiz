// Prueba de humo de punta a punta contra la API de AulaQuiz en ejecución.
// Uso:  node backend/scripts/e2e-smoke.mjs [http://localhost:8080]
// Requiere Node 22+ (fetch y WebSocket nativos) y SEED_DEMO_DATA=true.
const BASE = process.argv[2] || 'http://localhost:8080';
const WS = BASE.replace(/^http/, 'ws') + '/ws';
const PASS = 'AulaQuiz2026';
let failures = 0;

function check(cond, label) {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}`);
  if (!cond) failures++;
}

async function api(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

const login = async (email) => (await api('POST', '/api/auth/login', null, { email, password: PASS })).data.token;

function stomp(token, sessionId) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS);
    const events = [];
    ws.onopen = () => ws.send(`CONNECT\naccept-version:1.2\nhost:localhost\nAuthorization:Bearer ${token}\n\n\0`);
    ws.onmessage = (m) => {
      const frame = String(m.data);
      if (frame.startsWith('CONNECTED')) {
        ws.send(`SUBSCRIBE\nid:sub-0\ndestination:/topic/sessions/${sessionId}\n\n\0`);
        setTimeout(() => resolve({ ws, events }), 300);
      } else if (frame.startsWith('MESSAGE')) {
        const body = frame.slice(frame.indexOf('\n\n') + 2).replace(/\0$/, '');
        events.push(JSON.parse(body));
      } else if (frame.startsWith('ERROR')) {
        events.push({ error: frame });
      }
    };
    ws.onerror = reject;
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- auth
const health = await api('GET', '/api/health');
check(health.status === 200 && health.data.database === 'UP', 'health con base de datos');

const email = `nuevo${Date.now()}@test.com`;
const reg = await api('POST', '/api/auth/register', null, { fullName: 'Docente Prueba', email, password: 'Clave1234', role: 'TEACHER' });
check(reg.status === 201 && reg.data.user.role === 'TEACHER', 'registro de docente');
const regAdmin = await api('POST', '/api/auth/register', null, { fullName: 'Hacker', email: `x${Date.now()}@t.com`, password: 'Clave1234', role: 'ADMIN' });
check(regAdmin.status === 400, 'registro no permite rol ADMIN');
const dup = await api('POST', '/api/auth/register', null, { fullName: 'Docente Prueba', email, password: 'Clave1234', role: 'TEACHER' });
check(dup.status === 409, 'correo duplicado rechazado');
const weak = await api('POST', '/api/auth/register', null, { fullName: 'Ab', email: 'bad', password: '123', role: 'STUDENT' });
check(weak.status === 400 && weak.data.fieldErrors?.password, 'validación de formulario');
const badLogin = await api('POST', '/api/auth/login', null, { email, password: 'incorrecta1' });
check(badLogin.status === 401, 'login con clave incorrecta -> 401');

const teacher = reg.data.token;
const student = await login('estudiante@aulaquiz.demo');
const student2 = await login('estudiante2@aulaquiz.demo');
const admin = await login('admin@aulaquiz.demo');
check(!!student && !!admin, 'login de cuentas demo');

check((await api('GET', '/api/trivias/mine', student)).status === 403, 'estudiante no accede a gestión de trivias');
check((await api('GET', '/api/admin/stats', teacher)).status === 403, 'docente no accede a administración');
check((await api('GET', '/api/trivias/mine')).status === 401, 'sin token -> 401');

// ---------------------------------------------------------------- trivia CRUD
const cats = (await api('GET', '/api/categories')).data;
const t = await api('POST', '/api/trivias', teacher, { title: 'Prueba automática', description: 'desc', categoryId: cats[0].id, allowRetries: false });
check(t.status === 201 && t.data.status === 'DRAFT', 'crear trivia en borrador');
const tid = t.data.id;
check((await api('POST', `/api/trivias/${tid}/publish`, teacher)).status === 400, 'no publica sin preguntas');

const noCorrect = await api('POST', `/api/trivias/${tid}/questions`, teacher, {
  type: 'MULTIPLE_CHOICE', text: '¿2+2?', timeLimitSeconds: 20, points: 1000,
  options: [{ text: '3', correct: false }, { text: '4', correct: false }],
});
check(noCorrect.status === 400, 'pregunta sin respuesta correcta rechazada');

const q1 = await api('POST', `/api/trivias/${tid}/questions`, teacher, {
  type: 'MULTIPLE_CHOICE', text: '¿2+2?', timeLimitSeconds: 20, points: 1000,
  options: [{ text: '3', correct: false }, { text: '4', correct: true }, { text: '5', correct: false }],
});
check(q1.status === 201 && q1.data.options.length === 3, 'agregar pregunta de selección múltiple');
const q2 = await api('POST', `/api/trivias/${tid}/questions`, teacher, {
  type: 'TRUE_FALSE', text: 'El agua hierve a 100 °C al nivel del mar', timeLimitSeconds: 10, points: 500,
  videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  options: [{ text: 'x', correct: true }, { text: 'y', correct: false }],
});
check(q2.status === 201 && q2.data.options[0].text === 'Verdadero', 'agregar pregunta verdadero/falso');
const badUrl = await api('POST', `/api/trivias/${tid}/questions`, teacher, {
  type: 'TRUE_FALSE', text: 'x', timeLimitSeconds: 10, videoUrl: 'javascript:alert(1)',
  options: [{ text: 'x', correct: true }, { text: 'y', correct: false }],
});
check(badUrl.status === 400, 'enlace multimedia inválido rechazado');

// editar: cambiar la correcta conservando ids (restricción diferida)
const ops = q1.data.options;
const edit = await api('PUT', `/api/trivias/${tid}/questions/${q1.data.id}`, teacher, {
  type: 'MULTIPLE_CHOICE', text: '¿Cuánto es 2+2?', timeLimitSeconds: 20, points: 1000,
  options: [{ id: ops[0].id, text: '3', correct: true }, { id: ops[1].id, text: '4', correct: false }, { id: ops[2].id, text: '5', correct: false }],
});
check(edit.status === 200 && edit.data.options[0].correct && edit.data.options[0].id === ops[0].id, 'editar pregunta y cambiar respuesta correcta');
const edit2 = await api('PUT', `/api/trivias/${tid}/questions/${q1.data.id}`, teacher, {
  type: 'MULTIPLE_CHOICE', text: '¿Cuánto es 2+2?', timeLimitSeconds: 20, points: 1000,
  options: [{ id: ops[0].id, text: '3', correct: false }, { id: ops[1].id, text: '4', correct: true }, { text: '22', correct: false }],
});
check(edit2.status === 200 && edit2.data.options.length === 3 && edit2.data.options[2].text === '22', 'editar opciones (agregar/quitar)');

const other = await login('docente@aulaquiz.demo');
check((await api('GET', `/api/trivias/${tid}`, other)).status === 403, 'otro docente no puede ver/editar la trivia');

const pub = await api('POST', `/api/trivias/${tid}/publish`, teacher);
check(pub.status === 200 && pub.data.status === 'PUBLISHED' && pub.data.accessCode?.length === 6, 'publicar trivia con código');
const code = pub.data.accessCode;

// ---------------------------------------------------------------- individual
const available = (await api('GET', '/api/play/trivias', student)).data;
check(available.some((a) => a.id === tid), 'estudiante ve la actividad publicada');
const resolved = await api('POST', '/api/play/resolve-code', student, { code: code.toLowerCase() });
check(resolved.status === 200 && resolved.data.type === 'INDIVIDUAL' && resolved.data.triviaId === tid, 'ingreso por código');

let st = await api('POST', `/api/play/trivias/${tid}/attempts`, student);
check(st.status === 201 && st.data.question && st.data.question.options.every((o) => !('correct' in o)), 'iniciar intento sin exponer respuestas');
const attempt = st.data.attemptId;
const resumed = await api('POST', `/api/play/trivias/${tid}/attempts`, student);
check(resumed.data.attemptId === attempt, 'reanuda el intento en curso en vez de duplicar');

const correctId = edit2.data.options[1].id;
const wrongQ = await api('POST', `/api/play/attempts/${attempt}/answers`, student, { questionId: q2.data.id, optionId: null });
check(wrongQ.status === 409, 'no se puede responder una pregunta que no está activa');
const foreign = await api('POST', `/api/play/attempts/${attempt}/answers`, student, { questionId: st.data.question.id, optionId: q2.data.options[0].id });
check(foreign.status === 400, 'opción de otra pregunta rechazada');
const a1 = await api('POST', `/api/play/attempts/${attempt}/answers`, student, { questionId: st.data.question.id, optionId: correctId });
check(a1.status === 200 && a1.data.correct && a1.data.pointsAwarded >= 500 && a1.data.pointsAwarded <= 1000, `respuesta correcta puntuada por servidor (${a1.data.pointsAwarded})`);
const again = await api('POST', `/api/play/attempts/${attempt}/answers`, student, { questionId: st.data.question.id, optionId: correctId });
check(again.status === 409, 'respuesta duplicada rechazada');
st = await api('GET', `/api/play/attempts/${attempt}`, student);
const a2 = await api('POST', `/api/play/attempts/${attempt}/answers`, student, { questionId: st.data.question.id, optionId: q2.data.options[1].id });
check(a2.status === 200 && !a2.data.correct && a2.data.pointsAwarded === 0 && a2.data.finished && a2.data.resultId, 'respuesta incorrecta y fin automático');

const detail = await api('GET', `/api/results/${a2.data.resultId}`, student);
const s = detail.data.summary;
check(detail.status === 200 && s.correctCount === 1 && s.incorrectCount === 1 && s.unansweredCount === 0 && Number(s.percentage) === 50, 'resultado almacenado (1 correcta, 1 incorrecta, 50%)');
check(s.score === a1.data.pointsAwarded, 'puntaje consistente con respuestas');
check((await api('GET', `/api/results/${a2.data.resultId}`, student2)).status === 403, 'otro estudiante no ve el resultado');
check((await api('GET', `/api/results/${a2.data.resultId}`, teacher)).status === 200, 'el docente dueño ve el resultado');
const retry = await api('POST', `/api/play/trivias/${tid}/attempts`, student);
check(retry.status === 409, 'sin reintentos cuando la trivia no los permite');
check((await api('GET', '/api/results/mine', student)).data.length >= 1, 'historial del estudiante');
check((await api('DELETE', `/api/trivias/${tid}`, teacher)).status === 409, 'no elimina trivia con resultados (se sugiere archivar)');

// ---------------------------------------------------------------- grupal
const g = await api('POST', '/api/sessions', teacher, { triviaId: tid });
check(g.status === 201 && g.data.status === 'WAITING' && g.data.joinCode, 'crear partida grupal con código');
const sid = g.data.sessionId;
const hostWs = await stomp(teacher, sid);
check((await api('POST', `/api/sessions/${sid}/start`, teacher)).status === 409, 'no inicia sin participantes');

const resolvedG = await api('POST', '/api/play/resolve-code', student, { code: g.data.joinCode });
check(resolvedG.data.type === 'GROUP', 'código grupal resuelto');
const j1 = await api('POST', '/api/sessions/join', student, { code: g.data.joinCode });
const j2 = await api('POST', '/api/sessions/join', student2, { code: g.data.joinCode });
const j1b = await api('POST', '/api/sessions/join', student, { code: g.data.joinCode });
check(j1.status === 200 && j2.status === 200 && j1b.data.participants.length === 2, 'dos estudiantes en sala sin duplicados');
const intruder = await stomp(other, sid);
await sleep(300);
check(intruder.events.some((e) => e.error), 'WebSocket rechaza suscripción de usuarios ajenos');
const s1Ws = await stomp(student, sid);
await sleep(300);
check(hostWs.events.some((e) => e.event === 'PARTICIPANT_JOINED'), 'docente recibe por WebSocket la llegada de participantes');

const started = await api('POST', `/api/sessions/${sid}/start`, teacher);
check(started.status === 200 && started.data.questionOpen && !started.data.reveal, 'inicio sincronizado sin revelar respuesta');
await sleep(300);
const qStart = s1Ws.events.find((e) => e.event === 'QUESTION_STARTED');
check(qStart && qStart.currentQuestion && !qStart.reveal, 'estudiante recibe la pregunta por WebSocket');
const gq = started.data.currentQuestion;
const correctOpt = edit2.data.options.find((o) => o.correct).id;
const ga1 = await api('POST', `/api/sessions/${sid}/answers`, student, { questionId: gq.id, optionId: correctOpt });
const ga2 = await api('POST', `/api/sessions/${sid}/answers`, student2, { questionId: gq.id, optionId: edit2.data.options[0].id });
check(ga1.status === 200 && ga2.status === 200, 'respuestas grupales registradas');
await sleep(400);
const closed = hostWs.events.find((e) => e.event === 'QUESTION_CLOSED');
check(closed && closed.reveal && closed.reveal.correctOptionId === correctOpt, 'cierre automático al responder todos + revelación');
const next = await api('POST', `/api/sessions/${sid}/next`, teacher);
check(next.data.currentQuestionIndex === 1 && next.data.questionOpen, 'siguiente pregunta');
await api('POST', `/api/sessions/${sid}/answers`, student2, { questionId: next.data.currentQuestion.id, optionId: q2.data.options[0].id });
const fin = await api('POST', `/api/sessions/${sid}/next`, teacher);
check(fin.data.status === 'FINISHED', 'partida finalizada tras la última pregunta');
await sleep(300);
check(s1Ws.events.some((e) => e.event === 'SESSION_FINISHED'), 'fin difundido por WebSocket');
const ranking = await api('GET', `/api/results/sessions/${sid}`, student2);
check(ranking.status === 200 && ranking.data.ranking.length === 2 && ranking.data.ranking[0].rank === 1, 'clasificación grupal');
console.log('   ranking:', ranking.data.ranking.map((r) => `${r.rank}. ${r.participantName} ${r.score}pts ${r.percentage}%`).join(' | '));
const me = await api('GET', `/api/sessions/${sid}`, student);
check(me.data.me && me.data.me.resultId, 'estudiante obtiene su resultado grupal');

const dash = await api('GET', '/api/teacher/dashboard', teacher);
check(dash.status === 200 && dash.data.stats.totalParticipations === 3, `dashboard docente (participaciones=${dash.data.stats.totalParticipations})`);
check((await api('GET', '/api/student/dashboard', student)).status === 200, 'dashboard estudiante');
check((await api('GET', '/api/admin/users?search=demo', admin)).data.totalElements >= 4, 'admin lista usuarios');

[hostWs, s1Ws, intruder].forEach((c) => c.ws.close());
console.log(failures === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${failures} PRUEBA(S) FALLARON`);
process.exit(failures === 0 ? 0 : 1);
