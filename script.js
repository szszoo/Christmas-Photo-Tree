
const MAX_PHOTOS = 15;

const photoInput = document.getElementById('photoInput');
const treeStage = document.getElementById('treeStage');
const thumbList = document.getElementById('thumbList');
const photoCount = document.getElementById('photoCount');
const poster = document.getElementById('poster');

let photos = [];
let activeTheme = 'blue';

// 사진 슬롯 위치
// [가로 중심 위치, 세로 위치, 사진 너비]
const slots = [
  [50, 0, 21],
  [40, 17, 20],
  [60, 17, 20],
  [30, 34, 19.5],
  [50, 34, 19.5],
  [70, 34, 19.5],
  [21, 51, 19],
  [40.3, 51, 19],
  [59.7, 51, 19],
  [79, 51, 19],
  [11.5, 68, 18.5],
  [30.75, 68, 18.5],
  [50, 68, 18.5],
  [69.25, 68, 18.5],
  [88.5, 68, 18.5]
];

const rotations = [
  -3, 3, -3, -4, 2, 4, 3, -2, 2, -3, -4, 2, -2, 3, -3
];


// ========================================
// 사진 추가
// ========================================

photoInput.addEventListener('change', async (event) => {
  const files = [...event.target.files].filter(file =>
    file.type.startsWith('image/')
  );

  const room = MAX_PHOTOS - photos.length;

  if (room <= 0) {
    alert('사진은 최대 15장까지 추가할 수 있어요.');
    photoInput.value = '';
    return;
  }

  if (files.length > room) {
    alert(`사진은 최대 15장까지 추가할 수 있어요. ${room}장만 추가됩니다.`);
  }

  const selectedFiles = files.slice(0, room);

  try {
    const loadedPhotos = await Promise.all(
      selectedFiles.map(file => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () => {
            resolve({
              src: reader.result,
              name: file.name
            });
          };

          reader.onerror = () => {
            reject(new Error(`${file.name} 파일을 읽지 못했어요.`));
          };

          reader.readAsDataURL(file);
        });
      })
    );

    photos.push(...loadedPhotos);
    render();

  } catch (error) {
    console.error(error);
    alert(error.message);

  } finally {
    photoInput.value = '';
  }
});


// ========================================
// 트리 렌더링
// ========================================

function render() {
  treeStage.innerHTML = '';

  for (let i = 0; i < MAX_PHOTOS; i++) {
    const [x, y, width] = slots[i];

    const card = document.createElement('div');

    card.className = `photo-card${photos[i] ? '' : ' empty'}`;

    card.style.setProperty('--x', `${x - width / 2}%`);
    card.style.setProperty('--y', `${y}%`);
    card.style.setProperty('--w', `${width}%`);
    card.style.setProperty('--r', `${rotations[i]}deg`);

    card.dataset.index = i;

    if (photos[i]) {
      const imageFrame = document.createElement('div');

      imageFrame.className = 'photo-image';
      imageFrame.dataset.index = i;

      const img = document.createElement('img');

      img.src = photos[i].src;
      img.alt = photos[i].name || `추억 사진 ${i + 1}`;

      imageFrame.appendChild(img);

      const number = document.createElement('span');

      number.className = 'card-number';
      number.textContent =
        `MEMORY · ${String(i + 1).padStart(2, '0')}`;

      card.append(imageFrame, number);

      enableDrag(card);
    }

    treeStage.append(card);
  }

  photoCount.textContent = photos.length;

  renderThumbs();
}


// ========================================
// 사진 썸네일
// ========================================

function renderThumbs() {
  thumbList.innerHTML = '';

  if (!photos.length) {
    thumbList.innerHTML =
      '<p class="empty-thumb">아직 추가된 사진이 없어요.</p>';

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

    remove.setAttribute(
      'aria-label',
      `${index + 1}번 사진 삭제`
    );

    remove.addEventListener('click', () => {
      photos.splice(index, 1);
      render();
    });

    item.append(img, remove);

    thumbList.append(item);
  });
}


// ========================================
// 사진 드래그 이동
// ========================================

function enableDrag(card) {
  let startX = 0;
  let startY = 0;

  let initialLeft = 0;
  let initialTop = 0;

  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    const stageRect = treeStage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();

    startX = event.clientX;
    startY = event.clientY;

    initialLeft = cardRect.left - stageRect.left;
    initialTop = cardRect.top - stageRect.top;

    card.classList.add('dragging');

    card.setPointerCapture(event.pointerId);

    const move = (e) => {
      const left = Math.max(
        -cardRect.width * 0.2,
        Math.min(
          stageRect.width - cardRect.width * 0.8,
          initialLeft + e.clientX - startX
        )
      );

      const top = Math.max(
        0,
        Math.min(
          stageRect.height - cardRect.height * 0.45,
          initialTop + e.clientY - startY
        )
      );

      card.style.left =
        `${left / stageRect.width * 100}%`;

      card.style.top =
        `${top / stageRect.height * 100}%`;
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


// ========================================
// HTML 특수문자 처리
// ========================================

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}


// ========================================
// 제목 줄바꿈
// ========================================

function splitTitle(value) {
  const words = value.trim().split(/\s+/).filter(Boolean);

  if (words.length < 2) {
    return escapeHtml(value);
  }

  if (words.length === 2) {
    return `${escapeHtml(words[0])}<br>${escapeHtml(words[1])}`;
  }

  const midpoint = Math.ceil(words.length / 2);

  return `${escapeHtml(words.slice(0, midpoint).join(' '))}<br>${escapeHtml(words.slice(midpoint).join(' '))}`;
}


// ========================================
// 텍스트 편집
// ========================================

document.getElementById('titleInput').addEventListener('input', e => {
  document.getElementById('posterTitle').innerHTML =
    splitTitle(e.target.value || 'Christmas Memories');
});

document.getElementById('subInput').addEventListener('input', e => {
  document.getElementById('posterSub').textContent = e.target.value;
});

document.getElementById('dateInput').addEventListener('input', e => {
  document.getElementById('posterDate').textContent = e.target.value;
});


// ========================================
// 배경 테마 변경
// ========================================

document.querySelectorAll('.theme-dot').forEach(button => {
  button.addEventListener('click', () => {
    activeTheme = button.dataset.theme;

    poster.className = `poster theme-${activeTheme}`;

    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.classList.toggle('active', dot === button);
    });
  });
});


// ========================================
// 초기화
// ========================================

const resetButton = document.getElementById('resetButton');

if (resetButton) {
  resetButton.addEventListener('click', () => {
    if (!confirm('추가한 사진과 문구를 모두 초기화할까요?')) {
      return;
    }

    photos = [];

    document.getElementById('titleInput').value =
      'Christmas Memories';

    document.getElementById('subInput').value =
      'little moments, big memories';

    document.getElementById('dateInput').value =
      'DECEMBER · 2026';

    document.getElementById('posterTitle').innerHTML =
      'Christmas<br>Memories';

    document.getElementById('posterSub').textContent =
      'little moments, big memories';

    document.getElementById('posterDate').textContent =
      'DECEMBER · 2026';

    activeTheme = 'blue';
    poster.className = 'poster theme-blue';

    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.classList.toggle(
        'active',
        dot.dataset.theme === 'blue'
      );
    });

    render();
  });
}


// ========================================
// 이미지 로딩 대기
// ========================================

async function waitForImages(container) {
  const images = [...container.querySelectorAll('img')];

  await Promise.all(
    images.map(async img => {
      if (img.complete && img.naturalWidth > 0) {
        return;
      }

      try {
        await img.decode();
      } catch (error) {
        if (!img.complete || img.naturalWidth === 0) {
          throw new Error('일부 사진을 불러오지 못했어요.');
        }
      }
    })
  );
}


// ========================================
// 사진 크롭 및 저장용 데이터 생성
// ========================================

function createCroppedPhotoData(img, targetRatio = 1) {
  if (!img.complete || !img.naturalWidth || !img.naturalHeight) {
    throw new Error('사진을 불러오지 못했어요. 다시 시도해주세요.');
  }

  const sourceWidth = img.naturalWidth;
  const sourceHeight = img.naturalHeight;
  const sourceRatio = sourceWidth / sourceHeight;

  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else if (sourceRatio < targetRatio) {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }

  const outputWidth = 1200;
  const outputHeight = Math.round(outputWidth / targetRatio);

  const cropCanvas = document.createElement('canvas');

  cropCanvas.width = outputWidth;
  cropCanvas.height = outputHeight;

  const context = cropCanvas.getContext('2d');

  if (!context) {
    throw new Error('사진 저장용 캔버스를 만들지 못했어요.');
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  context.drawImage(
    img,
    sx, sy, sw, sh,
    0, 0, outputWidth, outputHeight
  );

  return cropCanvas.toDataURL('image/png');
}


// ========================================
// 포스터 이미지 생성 및 저장
// ========================================

const saveButton = document.getElementById('saveButton');
const saveModal = document.getElementById('saveModal');
const savePreview = document.getElementById('savePreview');
const iosPosterPreview = document.getElementById('iosPosterPreview');
const closeSaveModal = document.getElementById('closeSaveModal');
const downloadImageButton = document.getElementById('downloadImageButton');
const shareImageButton = document.getElementById('shareImageButton');
const saveHelp = document.getElementById('saveHelp');

let currentImageBlob = null;
let currentImageUrl = null;

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}


// ========================================
// Canvas → Blob 변환
// ========================================

async function convertCanvasToBlob(canvas) {
  if (isIOSDevice()) {
    const testCanvas = document.createElement('canvas');

    testCanvas.width = 10;
    testCanvas.height = 10;

    const testContext = testCanvas.getContext('2d');

    if (!testContext) {
      throw new Error('테스트 캔버스를 생성하지 못했어요.');
    }

    testContext.fillStyle = '#ff0000';
    testContext.fillRect(0, 0, 10, 10);

    try {
      testCanvas.toDataURL('image/png');

      console.log('테스트 캔버스 변환 성공');

    } catch (error) {
      console.error('테스트 캔버스 변환 실패:', error);
      throw error;
    }

    try {
      const dataUrl = canvas.toDataURL('image/png');

      const response = await fetch(dataUrl);

      return await response.blob();

    } catch (error) {
      console.error('포스터 캔버스 변환 실패:', error);
      throw error;
    }
  }

  return await new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => {
        if (!blob) {
          reject(new Error('PNG 변환에 실패했어요.'));
          return;
        }

        resolve(blob);
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}


// ========================================
// 저장 미리보기 모달
// ========================================

function openSaveModal(blob) {
  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
  }

  currentImageBlob = blob;
  currentImageUrl = URL.createObjectURL(blob);
  savePreview.src = currentImageUrl;
  saveModal.hidden = false;
  document.body.classList.add('save-modal-open');

  const isIOS = isIOSDevice();

  if (isIOS) {
    shareImageButton.hidden = false;
    downloadImageButton.hidden = true;
    saveHelp.textContent =
      '아래 공유 버튼을 눌러 ‘이미지 저장’을 선택해주세요. 공유가 지원되지 않으면 이미지를 길게 눌러 저장할 수 있어요.';
  } else {
    shareImageButton.hidden = true;
    downloadImageButton.hidden = false;
    saveHelp.textContent = '아래 버튼을 눌러 PNG 이미지를 기기에 저장해주세요.';
  }
}

function openIOSCaptureModal() {
  // 이전 미리보기와 URL을 정리합니다.
  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
    currentImageUrl = null;
  }

  currentImageBlob = null;
  savePreview.removeAttribute('src');
  savePreview.hidden = true;
  iosPosterPreview.hidden = false;
  iosPosterPreview.innerHTML = '';

  // 현재 편집된 포스터 DOM을 그대로 복제하므로 사진 위치와 테마를 유지합니다.
  const posterClone = poster.cloneNode(true);
  posterClone.id = 'iosPosterClone';
  posterClone.querySelectorAll('.photo-card.dragging').forEach(card => {
    card.classList.remove('dragging');
  });
  iosPosterPreview.appendChild(posterClone);

  saveModal.classList.add('ios-capture-mode');
  saveModal.hidden = false;
  document.body.classList.add('save-modal-open');

  saveHelp.textContent =
    '포스터가 크게 보이도록 표시했어요. 아이폰 스크린샷을 찍은 뒤 사진 앱에서 포스터 영역만 잘라 저장해주세요.';
}

function closeModal() {
  saveModal.hidden = true;
  saveModal.classList.remove('ios-capture-mode');
  iosPosterPreview.innerHTML = '';
  iosPosterPreview.hidden = true;
  savePreview.hidden = false;
  document.body.classList.remove('save-modal-open');
  savePreview.removeAttribute('src');

  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
    currentImageUrl = null;
  }

  currentImageBlob = null;
}

function downloadCurrentImage() {
  if (!currentImageBlob || !currentImageUrl) return;

  const link = document.createElement('a');
  link.href = currentImageUrl;
  link.download = 'our-christmas-memories.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
}


// ========================================
// 저장 버튼
// ========================================

saveButton.addEventListener('click', async () => {
  const original = saveButton.innerHTML;
  saveButton.textContent = '이미지 만드는 중…';
  saveButton.disabled = true;

  let saveStage = '준비';

  try {
    // iPhone Safari에서는 html2canvas 결과의 PNG 변환 과정에서
    // SecurityError가 발생하므로, 실제 포스터 화면을 그대로 보여줍니다.
    if (isIOSDevice()) {
      saveStage = '포스터 준비';
      await waitForImages(poster);

      if (document.fonts) {
        await document.fonts.ready;
      }

      await new Promise(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

      openIOSCaptureModal();
      return;
    }

    if (!window.html2canvas) {
      throw new Error('이미지 저장 라이브러리를 불러오지 못했어요.');
    }

    saveStage = '사진 로딩';

    await waitForImages(poster);

    if (document.fonts) {
      await document.fonts.ready;
    }

    await new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    saveStage = '포스터 캡처';

    const posterWidth = poster.offsetWidth;
    const posterHeight = poster.offsetHeight;

    const photoFrames = [
      ...poster.querySelectorAll('.photo-image')
    ].map(frame => ({
      index: frame.dataset.index,
      width: frame.offsetWidth,
      height: frame.offsetHeight
    }));

    const canvas = await html2canvas(poster, {
      scale: 3,
      width: posterWidth,
      height: posterHeight,
      useCORS: true,
      backgroundColor: null,
      logging: false,

      onclone: clonedDoc => {
        const clonedPoster = clonedDoc.getElementById('poster');

        if (clonedPoster) {
          clonedPoster.style.width = `${posterWidth}px`;
          clonedPoster.style.height = `${posterHeight}px`;
        }

        photoFrames.forEach(frame => {
          const clonedFrame = clonedDoc.querySelector(
            `.photo-image[data-index="${frame.index}"]`
          );

          if (!clonedFrame) return;

          clonedFrame.style.width = `${frame.width}px`;
          clonedFrame.style.height = `${frame.height}px`;
          clonedFrame.style.aspectRatio = 'auto';
          clonedFrame.style.padding = '0';
          clonedFrame.style.position = 'relative';
          clonedFrame.style.overflow = 'hidden';
          clonedFrame.style.boxSizing = 'border-box';

          const clonedImg = clonedFrame.querySelector('img');

          if (clonedImg) {
            clonedImg.style.position = 'absolute';
            clonedImg.style.top = '0';
            clonedImg.style.left = '0';
            clonedImg.style.width = '100%';
            clonedImg.style.height = '100%';
            clonedImg.style.maxWidth = 'none';
            clonedImg.style.objectFit = 'cover';
            clonedImg.style.objectPosition = 'center center';
            clonedImg.style.margin = '0';
            clonedImg.style.padding = '0';
          }
        });

        clonedDoc.querySelectorAll('.photo-card.dragging')
          .forEach(card => card.classList.remove('dragging'));
      }
    });

    saveStage = 'PNG 변환';

    const blob = await convertCanvasToBlob(canvas);

    saveStage = '미리보기 생성';

    openSaveModal(blob);

  } catch (error) {
    console.error(`${saveStage} 단계 오류:`, error);

    alert(
      `${saveStage} 단계에서 오류가 발생했어요.\n\n${error.name}: ${error.message}`
    );

  } finally {
    saveButton.innerHTML = original;
    saveButton.disabled = false;
  }
});


// ========================================
// 다운로드 및 공유
// ========================================

downloadImageButton.addEventListener('click', downloadCurrentImage);

shareImageButton.addEventListener('click', async () => {
  if (!currentImageBlob) return;

  try {
    const imageFile = new File(
      [currentImageBlob],
      'our-christmas-memories.png',
      { type: 'image/png' }
    );

    if (
      navigator.share &&
      (!navigator.canShare || navigator.canShare({ files: [imageFile] }))
    ) {
      await navigator.share({
        files: [imageFile],
        title: 'Our Christmas Archive',
        text: 'My Christmas Memories'
      });
    } else {
      saveHelp.textContent =
        '이 브라우저에서는 이미지 공유를 지원하지 않아요. 미리보기 이미지를 길게 눌러 사진 앱에 저장해주세요.';
    }

  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('이미지 공유 오류:', error);

      saveHelp.textContent =
        '공유 창을 열지 못했어요. 미리보기 이미지를 길게 눌러 사진 앱에 저장해주세요.';
    }
  }
});


// ========================================
// 모달 닫기
// ========================================

closeSaveModal.addEventListener('click', closeModal);

saveModal.addEventListener('click', event => {
  if (event.target === saveModal) closeModal();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !saveModal.hidden) {
    closeModal();
  }
});


// ========================================
// 최초 실행
// ========================================

render();