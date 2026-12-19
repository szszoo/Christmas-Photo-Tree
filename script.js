const MAX_PHOTOS = 20;
const photoInput = document.getElementById('photoInput');
const treeStage = document.getElementById('treeStage');
const thumbList = document.getElementById('thumbList');
const photoCount = document.getElementById('photoCount');
const poster = document.getElementById('poster');
let photos = [];
let activeTheme = 'blue';

// A triangular arrangement: each lower row gets wider, creating a tree silhouette.
const slots = [
  [50, 1, 15],
  [39, 13, 16], [61, 13, 16],
  [29, 25, 16], [49, 25, 16], [69, 25, 16],
  [22, 37, 15], [41, 37, 16], [60, 37, 16], [79, 37, 15],
  [17, 49, 15], [34, 49, 16], [51, 49, 16], [68, 49, 16], [85, 49, 15],
  [22, 61, 15], [41, 61, 16], [60, 61, 16], [79, 61, 15],
  [50, 73, 16]
];
const rotations = [-5, 3, -2, 4, -4, 2, -3, 5, -1, 3, -4, 2, -2, 4, -3, 2, -4, 3, -2, 1];

photoInput.addEventListener('change', (event) => {
  const files = [...event.target.files].filter(file => file.type.startsWith('image/'));
  const room = MAX_PHOTOS - photos.length;
  files.slice(0, room).forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      photos.push({ src: reader.result, name: file.name });
      render();
    };
    reader.readAsDataURL(file);
  });
  if (files.length > room) alert(`사진은 최대 ${MAX_PHOTOS}장까지 추가할 수 있어요.`);
  photoInput.value = '';
});

function render() {
  treeStage.innerHTML = '';
  const count = Math.max(photos.length, 12);
  // Empty frames are shown as subtle paper placeholders until photos are added.
  for (let i = 0; i < count; i++) {
    const [x, y, width] = slots[i];
    const card = document.createElement('div');
    card.className = `photo-card${photos[i] ? '' : ' empty'}`;
    card.style.setProperty('--x', `${x - width / 2}%`);
    card.style.setProperty('--y', `${y}%`);
    card.style.setProperty('--w', `${width}%`);
    card.style.setProperty('--r', `${rotations[i]}deg`);
    card.dataset.index = i;
    if (photos[i]) {
      const img = document.createElement('img');
      img.src = photos[i].src;
      img.alt = photos[i].name || `추억 사진 ${i + 1}`;
      const number = document.createElement('span');
      number.className = 'card-number';
      number.textContent = `MEMORY · ${String(i + 1).padStart(2, '0')}`;
      card.append(img, number);
      enableDrag(card);
    }
    treeStage.append(card);
  }
  photoCount.textContent = photos.length;
  renderThumbs();
}

function renderThumbs() {
  thumbList.innerHTML = '';
  if (!photos.length) {
    thumbList.innerHTML = '<p class="empty-thumb">아직 추가된 사진이 없어요.</p>';
    return;
  }
  photos.forEach((photo, index) => {
    const item = document.createElement('div');
    item.className = 'thumb';
    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = `사진 ${index + 1}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `${index + 1}번 사진 삭제`);
    remove.addEventListener('click', () => { photos.splice(index, 1); render(); });
    item.append(img, remove);
    thumbList.append(item);
  });
}

function enableDrag(card) {
  let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;
  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const stageRect = treeStage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    startX = event.clientX; startY = event.clientY;
    initialLeft = cardRect.left - stageRect.left;
    initialTop = cardRect.top - stageRect.top;
    card.classList.add('dragging');
    card.setPointerCapture(event.pointerId);
    const move = (e) => {
      const left = Math.max(-cardRect.width * .2, Math.min(stageRect.width - cardRect.width * .8, initialLeft + e.clientX - startX));
      const top = Math.max(0, Math.min(stageRect.height - cardRect.height * .45, initialTop + e.clientY - startY));
      card.style.left = `${left / stageRect.width * 100}%`;
      card.style.top = `${top / stageRect.height * 100}%`;
    };
    const up = () => {
      card.classList.remove('dragging');
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', up);
      card.removeEventListener('pointercancel', up);
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
  });
}

function splitTitle(value) {
  // Keep the poster title to two balanced lines.
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return value;
  if (words.length === 2) return `${words[0]}<br>${words[1]}`;
  const midpoint = Math.ceil(words.length / 2);
  return `${words.slice(0, midpoint).join(' ')}<br>${words.slice(midpoint).join(' ')}`;
}

document.getElementById('titleInput').addEventListener('input', e => {
  document.getElementById('posterTitle').innerHTML = splitTitle(escapeHtml(e.target.value || 'Christmas Memories'));
});
document.getElementById('subInput').addEventListener('input', e => {
  document.getElementById('posterSub').textContent = e.target.value;
});
document.getElementById('dateInput').addEventListener('input', e => {
  document.getElementById('posterDate').textContent = e.target.value;
});
function escapeHtml(value) { return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

document.querySelectorAll('.theme-dot').forEach(button => {
  button.addEventListener('click', () => {
    activeTheme = button.dataset.theme;
    poster.className = `poster theme-${activeTheme}`;
    document.querySelectorAll('.theme-dot').forEach(dot => dot.classList.toggle('active', dot === button));
  });
});

document.getElementById('resetButton').addEventListener('click', () => {
  if (!confirm('추가한 사진과 문구를 모두 초기화할까요?')) return;
  photos = [];
  document.getElementById('titleInput').value = 'Christmas Memories';
  document.getElementById('subInput').value = 'little moments, big memories';
  document.getElementById('dateInput').value = 'DECEMBER · 2026';
  document.getElementById('posterTitle').innerHTML = 'Christmas<br>Memories';
  document.getElementById('posterSub').textContent = 'little moments, big memories';
  document.getElementById('posterDate').textContent = 'DECEMBER · 2026';
  render();
});

document.getElementById('saveButton').addEventListener('click', async () => {
  const button = document.getElementById('saveButton');
  const original = button.innerHTML;
  button.textContent = '이미지 만드는 중…';
  try {
    if (!window.html2canvas) throw new Error('저장 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인해주세요.');
    const canvas = await html2canvas(poster, { scale: 2, useCORS: true, backgroundColor: null, logging: false });
    const link = document.createElement('a');
    link.download = 'our-christmas-memories.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (error) {
    alert(error.message || '이미지 저장에 실패했어요.');
  } finally {
    button.innerHTML = original;
  }
});

render();
