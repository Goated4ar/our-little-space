const supabaseUrl = 'https://pmzbmhluuiqcmfcsatjh.supabase.co';
const supabaseKey = 'sb_publishable_4cn0mBofSOx7LN6nlEvYxA_1pwXBuGr';
const db = window.supabase.createClient(supabaseUrl, supabaseKey);

const messages = document.querySelector('#messages');
const form = document.querySelector('#composer');
const input = document.querySelector('#messageInput');
const template = document.querySelector('#messageTemplate');
const authScreen = document.querySelector('#authScreen');
const authForm = document.querySelector('#authForm');
const authStatus = document.querySelector('#authStatus');
let user = null;
let signUpMode = false;

function now(date) { return new Intl.DateTimeFormat([], { hour:'numeric', minute:'2-digit' }).format(new Date(date)); }
function clearMessages() { messages.innerHTML = '<div class="day-divider">OUR CONVERSATION</div>'; }
function addMessage(item) {
  const node = template.content.firstElementChild.cloneNode(true);
  const mine = item.sender_id === user.id;
  node.classList.toggle('mine', mine);
  node.querySelector('.message-avatar').textContent = mine ? 'Y' : '♥';
  node.querySelector('.bubble').textContent = item.content;
  node.querySelector('time').textContent = now(item.created_at);
  messages.append(node);
}
async function loadMessages() {
  const { data, error } = await db.from('messages').select('*').order('created_at', { ascending:true });
  if (error) return showChatError('Could not load messages: ' + error.message);
  clearMessages(); data.forEach(addMessage); messages.scrollTop = messages.scrollHeight;
}
function showChatError(text) { document.querySelector('#typing').textContent = text; }
function startRealtime() {
  db.channel('our-little-space-live')
    .on('postgres_changes', { event:'INSERT', schema:'public', table:'messages' }, payload => {
      addMessage(payload.new); messages.scrollTop = messages.scrollHeight;
    }).subscribe();
}
async function openChat(sessionUser) {
  user = sessionUser;
  authScreen.classList.add('hidden');
  await loadMessages();
  startRealtime();
}
authForm.addEventListener('submit', async e => {
  e.preventDefault();
  const email = document.querySelector('#emailInput').value.trim();
  const password = document.querySelector('#passwordInput').value;
  authStatus.textContent = signUpMode ? 'Creating your account...' : 'Signing in...';
  const result = signUpMode
    ? await db.auth.signUp({ email, password })
    : await db.auth.signInWithPassword({ email, password });
  if (result.error) { authStatus.textContent = result.error.message; return; }
  if (signUpMode && !result.data.session) { authStatus.textContent = 'Check your email and confirm your account, then sign in.'; return; }
  await openChat(result.data.user);
});
document.querySelector('#signUpButton').onclick = () => {
  signUpMode = !signUpMode;
  document.querySelector('.auth-button').textContent = signUpMode ? 'Create account' : 'Sign in';
  document.querySelector('#signUpButton').textContent = signUpMode ? 'Already have an account? Sign in' : 'New here? Create account';
  authStatus.textContent = '';
};
form.addEventListener('submit', async e => {
  e.preventDefault(); const content = input.value.trim(); if (!content) return;
  input.disabled = true;
  const { error } = await db.from('messages').insert({ content });
  input.disabled = false;
  if (error) showChatError('Message not sent: ' + error.message); else input.value = '';
});
document.querySelector('#emojiButton').onclick = () => { input.value += ' ♥'; input.focus(); };
document.querySelector('#copyRoom').onclick = async e => { await navigator.clipboard.writeText('our-forever-room'); e.target.textContent = 'Copied!'; setTimeout(() => e.target.textContent = 'Copy room code', 1500); };
const dialog = document.querySelector('#noteDialog');
document.querySelector('#noteButton').onclick = () => { document.querySelector('#noteText').value = localStorage.getItem('our-note') || ''; dialog.showModal(); };
document.querySelector('#closeNote').onclick = () => dialog.close();
document.querySelector('#saveNote').onclick = () => { localStorage.setItem('our-note', document.querySelector('#noteText').value); dialog.close(); };
db.auth.getSession().then(({ data:{ session } }) => { if (session) openChat(session.user); });
