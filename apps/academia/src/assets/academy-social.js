/* Social areas of CONTREM Academia. The existing session and academy_social authorize every request. */
(() => {
  'use strict';

  const config = window.CONTREM_ACADEMY_CONFIG;
  if (config?.mode !== 'connected' || config.preview !== false) return;

  const byId = id => document.getElementById(id);
  const studentView = byId('studentView');
  const adminView = byId('adminView');
  const adminNav = byId('adminNav');
  const panel = document.createElement('div');
  panel.className = 'social-workspace';
  const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
  const categories = ['Motores diesel', 'Hidráulica', 'Elétrica', 'Manutenção e segurança', 'Assuntos gerais'];
  const options = categories.map(category => `<option>${esc(category)}</option>`).join('');
  const refreshButton = '<button type="button" class="outline" data-social-action="refresh">Atualizar</button>';
  let session = null;
  let view = null;
  let removalTarget = null;

  function section(parent, key, label) {
    const host = document.createElement('section');
    host.className = 'student-nav-area';
    host.hidden = true;
    if (key) {
      host.dataset.studentSection = key;
      host.dataset.label = label;
    }
    parent.append(host);
    if (key) window.CONTREM_STUDENT_NAV.registerArea(host);
    return host;
  }

  function button(label, icon) {
    const control = document.createElement('button');
    control.type = 'button';
    control.hidden = true;
    control.innerHTML = `<span aria-hidden="true">${icon}</span> ${label}`;
    return control;
  }

  const communityHost = section(studentView, 'community', 'Comunidade');
  const forumHost = section(studentView, 'forum', 'Fórum geral');
  const moderationHost = section(adminView);
  moderationHost.id = 'academyModeration';
  const courseDialog = document.createElement('dialog');
  courseDialog.className = 'social-course-dialog';
  courseDialog.setAttribute('aria-labelledby', 'academySocialTitle');
  byId('classView').append(courseDialog);
  const removalDialog = document.createElement('dialog');
  removalDialog.className = 'social-dialog';
  removalDialog.setAttribute('aria-labelledby', 'academySocialRemoveTitle');
  removalDialog.innerHTML = `
    <h2 id="academySocialRemoveTitle"></h2>
    <p>O conteúdo será removido para todos os alunos.</p>
    <div class="social-actions social-compose-actions">
      <button type="button" class="outline" data-social-cancel autofocus>Cancelar</button>
      <button type="button" class="social-danger" data-social-confirm>Excluir</button>
    </div>`;
  moderationHost.append(removalDialog);

  const communityTab = button('Comunidade', '◉');
  const forumTab = button('Fórum geral', '▤');
  const moderationTab = button('Moderação', '▤');
  communityTab.dataset.studentArea = 'community';
  forumTab.dataset.studentArea = 'forum';
  byId('studentNav').querySelector('[data-jump="my-courses"]').after(communityTab, forumTab);
  adminNav.append(moderationTab);

  const lessonForumButton = button('Fórum do curso', '▤');
  lessonForumButton.className = 'outline social-lesson-forum';
  byId('back').after(lessonForumButton);
  const scormForumButton = button('Fórum do curso', '▤');
  scormForumButton.className = 'outline';
  document.querySelector('.scorm-focus-actions')?.prepend(scormForumButton);

  function active(state) {
    if (view !== state || session !== state.session) return false;
    if (state.area === 'course') return courseDialog.open;
    if (state.area === 'moderation') return !moderationHost.hidden && !adminView.classList.contains('hidden');
    return window.CONTREM_STUDENT_NAV.getCurrent() === state.area && !studentView.classList.contains('hidden');
  }

  async function request(action, payload) {
    const client = window.AcademyCloudMediaClient;
    if (!session || !client) throw Error('Entre na sua conta da CONTREM Academia.');
    const { data, error } = await client.rpc('academy_social', { p_action: action, p_payload: payload });
    if (!error) return data;
    if (['PGRST202', '42883'].includes(error.code)) throw Error('A Comunidade e os fóruns ainda precisam ser ativados neste ambiente.');
    if (['42501', '22023', 'P0002'].includes(error.code)) throw Error(error.message);
    throw Error('Não foi possível concluir a operação. Tente novamente.');
  }

  function tell(message = '', error = false) {
    const status = panel.querySelector('.social-status');
    status.textContent = message;
    status.classList.toggle('error', error);
  }

  function author(item) {
    const name = item.author.name;
    const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => Array.from(part)[0]).join('');
    return `<div class="social-author">
      <span class="social-avatar" aria-hidden="true">${esc(initials)}</span>
      <div><strong>${esc(name)}</strong><small><time datetime="${esc(item.createdAt)}">${date.format(new Date(item.createdAt))}</time></small></div>
    </div>`;
  }

  const message = item => `<p class="social-user-text">${esc(item.text)}</p>`;
  const badge = item => `<span class="social-badge${item.resolved ? ' resolved' : ''}">${item.resolved ? 'Resolvido' : 'Em aberto'}</span>`;
  const count = (value, one, many) => `${value} ${value === 1 ? one : many}`;
  const likes = item => `${item.liked ? 'Curtido' : 'Curtir'} · ${item.likes}`;
  const moderation = state => state.area === 'moderation';

  function actions(state, entry, detail = false) {
    const post = state.kind === 'post';
    const id = esc(entry.id);
    if (moderation(state)) {
      return `<div class="social-actions social-post-actions">
        ${detail ? '' : `<button type="button" class="outline" data-social-action="detail" data-id="${id}">${post ? 'Ver comentários' : 'Ver respostas'}</button>`}
        <button type="button" class="outline social-remove" data-social-action="remove" data-id="${id}">Excluir ${post ? 'publicação' : 'tópico'}</button>
      </div>`;
    }
    if (post) {
      return `<div class="social-actions social-post-actions">
        <button type="button" class="outline" data-social-action="like" data-id="${id}" aria-pressed="${entry.liked}">${likes(entry)}</button>
        ${detail ? '' : `<button type="button" class="outline" data-social-action="detail" data-id="${id}">${count(entry.replyCount, 'comentário', 'comentários')}</button>`}
      </div>`;
    }
    return detail && entry.owned ? `<button type="button" class="outline" data-social-action="resolve" data-id="${id}">${entry.resolved ? 'Reabrir tópico' : 'Marcar como resolvido'}</button>` : '';
  }

  function card(state, entry, detail = false) {
    const post = state.kind === 'post';
    const picture = entry.hasPhoto ? `<div class="social-picture" data-social-photo="${esc(entry.id)}">
      <img class="social-post-photo" alt="${esc(entry.alt || 'Foto da publicação')}" hidden>
    </div>` : '';
    const title = post ? '' : `<div class="social-topic-meta">
      <span class="social-category">${esc(moderation(state) ? entry.courseName || 'Fórum geral' : entry.category || '')}</span>${badge(entry)}</div>
      <h2 tabindex="-1">${detail ? esc(entry.title) : `<button type="button" class="social-topic-link" data-social-action="detail" data-id="${esc(entry.id)}">${esc(entry.title)}</button>`}</h2>`;
    return `<article class="social-card ${detail ? 'social-topic-detail' : post ? 'social-post' : 'social-topic'}">
      <div class="social-entry-body">${title}${author(entry)}${message(entry)}</div>
      ${picture}${actions(state, entry, detail)}
      ${post || detail ? '' : `<div class="social-topic-foot">${count(entry.replyCount, 'resposta', 'respostas')}</div>`}
    </article>`;
  }

  function composer(state) {
    if (moderation(state)) return '';
    const post = state.kind === 'post';
    return `<form class="social-card social-compose social-question" data-social-form="create" hidden>
      <h2>${post ? 'Nova publicação' : 'Novo tópico'}</h2>
      ${post ? '' : `<div class="social-filter-grid">
        <div><label for="social-title">Título</label><input id="social-title" name="title" maxlength="110" required></div>
        ${state.courseId ? '' : `<div><label for="social-category">Categoria</label><select id="social-category" name="category" required><option value="">Selecione</option>${options}</select></div>`}
      </div>`}
      <label for="social-text">${post ? 'O que você quer compartilhar?' : 'Mensagem'}</label>
      <textarea id="social-text" name="text" maxlength="${post ? 1600 : 2000}" rows="3" required></textarea>
      ${post ? `<div class="social-file">
        <label for="social-photo">Foto (opcional)</label>
        <input id="social-photo" type="file" name="photo" accept="image/jpeg,image/png,image/webp">
        <label for="social-alt">Descrição da foto (opcional)</label>
        <input id="social-alt" name="alt" maxlength="140">
      </div>` : ''}
      <div class="social-actions social-compose-actions">
        <button type="button" class="outline" data-social-action="compose">Cancelar</button>
        <button type="submit" class="primary">${post ? 'Publicar' : 'Publicar tópico'}</button>
      </div>
    </form>`;
  }

  function renderShell(state) {
    const titles = { community: 'Comunidade', forum: 'Fórum geral', course: 'Fórum do curso', moderation: 'Moderação' };
    const intros = {
      community: 'Compartilhe fotos, aprendizados e experiências de trabalho com outros alunos.',
      forum: 'Converse com os alunos da CONTREM Academia sobre qualquer assunto.',
      course: state.courseName,
      moderation: 'Consulte e exclua publicações, comentários, tópicos e respostas.',
    };
    const student = !moderation(state);
    const post = state.kind === 'post';
    panel.classList.toggle('social-course-forum', Boolean(state.courseId));
    panel.innerHTML = `
      ${state.area === 'course' ? '<button type="button" class="outline social-back-course" data-social-action="close-course">← Voltar para o curso</button>' : ''}
      <header class="social-heading">
        <div><h1 id="academySocialTitle" tabindex="-1">${titles[state.area]}</h1><p>${esc(intros[state.area])}</p></div>
        <div class="social-actions">${refreshButton}
          ${student ? `<button type="button" class="primary" data-social-action="compose" aria-expanded="false" data-compose-button disabled>${post ? 'Nova publicação' : 'Novo tópico'}</button>` : ''}
        </div>
      </header>
      ${student ? '' : `<div class="social-actions social-mod-menu" aria-label="Áreas para moderar">
        <button type="button" class="outline" data-social-action="filter" data-kind="post" aria-pressed="${post}">Comunidade</button>
        <button type="button" class="outline" data-social-action="filter" data-kind="topic" aria-pressed="${!post}">Fóruns</button>
      </div>`}
      <p class="social-status" role="status" aria-live="polite"></p>
      ${composer(state)}
      <div data-social-index>
        ${post && student ? '' : `<div class="social-card social-filter-grid social-filters">
          <div><label for="social-search">Buscar ${post ? 'publicação' : 'tópico'}</label><input id="social-search" type="search" maxlength="110"></div>
          ${state.area === 'forum' ? `<div><label for="social-topic-category">Categoria</label><select id="social-topic-category"><option value="">Todas</option>${options}</select></div>` : ''}
        </div>`}
        <div class="social-list" data-social-list></div>
        <button type="button" class="outline social-more" data-social-action="more" hidden>Carregar mais</button>
      </div>
      <div data-social-detail hidden>
        <button type="button" class="outline social-back-course" data-social-action="back">← Voltar à lista</button>
        <div data-social-parent></div>
        <section class="social-card social-detail-replies">
          <h2>${post ? 'Comentários' : 'Respostas'}</h2>
          <div class="social-responses" data-social-replies></div>
          <button type="button" class="outline social-more" data-social-action="more" hidden>Carregar mais</button>
          ${student ? `<form class="social-response-form" data-social-form="reply">
            <label for="social-reply">${post ? 'Seu comentário' : 'Sua resposta'}</label>
            <textarea id="social-reply" name="text" maxlength="1000" rows="2" required></textarea>
            <button type="submit" class="primary">${post ? 'Comentar' : 'Responder'}</button>
          </form>` : ''}
        </section>
      </div>`;
  }

  const photoObserver = new IntersectionObserver(entries => {
    for (const observation of entries) {
      if (!observation.isIntersecting) continue;
      photoObserver.unobserve(observation.target);
      if (view) void loadPhoto(view, observation.target);
    }
  }, { rootMargin: '150px' });

  async function loadPhoto(state, container) {
    if (!active(state) || !container.isConnected) return;
    try {
      const data = await request('photo', { id: container.dataset.socialPhoto, moderation: moderation(state) });
      if (!active(state) || !container.isConnected) return;
      if (!data?.photo) {
        container.remove();
        return;
      }
      const photo = container.firstElementChild;
      photo.src = 'data:image/jpeg;base64,' + data.photo;
      await photo.decode();
      if (active(state) && container.isConnected) photo.hidden = false;
    } catch {
      if (active(state) && container.isConnected) {
        container.classList.add('social-photo-unavailable');
        container.textContent = 'Foto indisponível.';
      }
    }
  }

  function renderResults(state, append) {
    const detail = Boolean(state.detailId);
    panel.querySelector('[data-social-index]').hidden = detail;
    panel.querySelector('[data-social-detail]').hidden = !detail;
    const resultArea = panel.querySelector(detail ? '[data-social-detail]' : '[data-social-index]');
    const list = resultArea.querySelector(detail ? '[data-social-replies]' : '[data-social-list]');
    const items = state.items;
    if (detail) {
      resultArea.querySelector('.social-detail-replies').hidden = false;
      if (!append) panel.querySelector('[data-social-parent]').innerHTML = card(state, state.entry, true);
      list.innerHTML = items.map(item => `<article class="social-reply">
        ${author(item)}${message(item)}
        ${moderation(state) ? `<button type="button" class="outline social-remove" data-social-action="remove" data-id="${esc(state.detailId)}" data-reply="${esc(item.id)}">Excluir ${state.kind === 'post' ? 'comentário' : 'resposta'}</button>` : ''}
      </article>`).join('') || `<p class="social-muted">${state.kind === 'post' ? 'Nenhum comentário ainda.' : 'Nenhuma resposta ainda.'}</p>`;
    } else {
      list.innerHTML = items.map(item => card(state, item)).join('') || '<p class="social-card social-empty">Nenhum conteúdo encontrado.</p>';
    }
    resultArea.querySelector('[data-social-action="more"]').hidden = !state.hasMore;
    photoObserver.disconnect();
    resultArea.querySelectorAll('[data-social-photo] img[hidden]').forEach(img => photoObserver.observe(img.parentElement));
  }

  async function load(state, { more = false, notice = '' } = {}) {
    if (!active(state)) return;
    const sequence = ++state.sequence;
    const detail = Boolean(state.detailId);
    const cursor = more ? state.items.at(-1) : null;
    if (more && !cursor) return;
    const payload = { moderation: moderation(state) };
    if (cursor) payload.cursor = { id: cursor.id, createdAt: cursor.createdAt };
    if (detail) payload.id = state.detailId;
    else Object.assign(payload, {
      kind: state.kind, courseId: state.courseId,
      query: byId('social-search')?.value ?? '', category: byId('social-topic-category')?.value ?? '',
    });
    const compose = panel.querySelector('[data-compose-button]');
    if (compose) {
      compose.hidden = detail;
      compose.disabled = true;
    }
    tell('Carregando…');
    try {
      const result = await request(detail ? 'detail' : 'list', payload);
      if (!active(state) || sequence !== state.sequence) return;
      state.entry = result.entry ?? null;
      state.items = more ? [...state.items, ...result.items] : result.items;
      state.hasMore = result.hasMore;
      renderResults(state, more);
      if (compose) compose.disabled = detail;
      tell(notice);
    } catch (error) {
      if (!active(state) || sequence !== state.sequence) return;
      if (detail && !more) {
        panel.querySelector('[data-social-index]').hidden = true;
        panel.querySelector('[data-social-detail]').hidden = false;
        panel.querySelector('section.social-detail-replies').hidden = true;
        panel.querySelector('[data-social-parent]').replaceChildren();
      } else if (!more) {
        panel.querySelector('[data-social-index]').hidden = false;
        panel.querySelector('[data-social-detail]').hidden = true;
        panel.querySelector('[data-social-list]').replaceChildren();
        const form = panel.querySelector('[data-social-form="create"]');
        if (form && !form.hidden) toggleComposer(false);
      }
      tell(error.message, true);
    }
  }

  function clearView() {
    clearTimeout(view?.searchTimer);
    photoObserver.disconnect();
    view = null;
    panel.replaceChildren();
    panel.remove();
  }

  function endModeration() {
    removalDialog.close();
    removalTarget = null;
    moderationHost.hidden = true;
    adminView.classList.remove('social-moderating');
    moderationTab.classList.remove('active');
    moderationTab.removeAttribute('aria-current');
    if (view?.area === 'moderation') clearView();
  }

  function open(area, course = null, kind = area === 'community' || area === 'moderation' ? 'post' : 'topic') {
    if (session?.role !== (area === 'moderation' ? 'admin' : 'student')) return;
    if (area === 'moderation') {
      show('adminView');
      moderationHost.hidden = false;
      adminView.classList.add('social-moderating');
      for (const control of adminNav.querySelectorAll('button')) control.classList.toggle('active', control === moderationTab);
      moderationTab.setAttribute('aria-current', 'page');
      byId('workspaceLabel').textContent = 'Moderação';
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (area !== 'course' && !window.CONTREM_STUDENT_NAV.go(area)) return;

    clearView();
    const state = { area, courseId: course?.id ?? null, courseName: course?.name ?? '', kind, session,
      detailId: '', entry: null, items: [], hasMore: false, sequence: 0, searchTimer: null };
    view = state;
    renderShell(state);
    ({ community: communityHost, forum: forumHost, course: courseDialog, moderation: moderationHost }[area]).append(panel);
    if (area === 'course') courseDialog.showModal();
    byId('academySocialTitle').focus();
    void load(state);
  }

  function openCourse() {
    const course = selectedCourse;
    if (!course?.id || !courses.some(item => item.id === course.id)) return;
    open('course', course);
  }

  lessonForumButton.onclick = openCourse;
  scormForumButton.onclick = openCourse;
  communityTab.onclick = () => open('community');
  forumTab.onclick = () => open('forum');
  moderationTab.onclick = () => {
    if (window.AcademyAdminEdits && !window.AcademyAdminEdits.canLeave()) return;
    open('moderation');
  };
  adminNav.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (target && target !== moderationTab && !moderationHost.hidden) endModeration();
  }, true);
  courseDialog.addEventListener('close', () => {
    if (!courseDialog.open && view?.area === 'course') clearView();
  });

  function updateSession(next) {
    if (courseDialog.open) courseDialog.close();
    endModeration();
    clearView();
    session = next;
    for (const control of [communityTab, forumTab, lessonForumButton, scormForumButton]) control.hidden = next?.role !== 'student';
    moderationTab.hidden = next?.role !== 'admin';
  }
  window.addEventListener('contrem:academy-session-ready', event => updateSession(event.detail));
  window.addEventListener('contrem:academy-session-ended', () => updateSession(null));
  if (window.AcademySession) updateSession(window.AcademySession);

  function toggleComposer(show = panel.querySelector('[data-social-form="create"]').hidden) {
    const form = panel.querySelector('[data-social-form="create"]');
    const opener = panel.querySelector('[data-compose-button]');
    form.hidden = !show;
    opener.setAttribute('aria-expanded', String(show));
    if (show) form.elements[form.elements.title ? 'title' : 'text'].focus();
    else opener.focus();
  }

  panel.addEventListener('click', async event => {
    const control = event.target.closest('[data-social-action]');
    const state = view;
    if (!control || !state || !active(state)) return;
    const { socialAction: action, id, reply, kind } = control.dataset;

    control.disabled = true;
    try {
      if (action === 'close-course') courseDialog.close();
      else if (action === 'compose') toggleComposer();
      else if (action === 'filter') open('moderation', null, kind);
      else if (action === 'refresh') await load(state);
      else if (action === 'more') await load(state, { more: true });
      else if (action === 'detail' || action === 'back') {
        state.detailId = id || '';
        state.items = [];
        const replies = panel.querySelector('.social-detail-replies');
        replies.hidden = false;
        const replyForm = replies.querySelector('form');
        if (replyForm) {
          replyForm.reset();
          delete replyForm.dataset.requestId;
        }
        const form = panel.querySelector('[data-social-form="create"]');
        if (form) {
          form.hidden = true;
          panel.querySelector('[data-compose-button]').setAttribute('aria-expanded', 'false');
        }
        await load(state);
        if (active(state)) panel.querySelector(state.detailId ? '[data-social-action="back"]' : 'h1').focus();
      } else if (action === 'like') {
        const result = await request('like', { id, liked: control.getAttribute('aria-pressed') !== 'true' });
        if (!active(state) || !control.isConnected) return;
        control.setAttribute('aria-pressed', String(result.liked));
        control.textContent = likes(result);
      } else if (action === 'resolve') {
        const result = await request('resolve', { id, resolved: !state.entry.resolved });
        if (!active(state) || !control.isConnected) return;
        state.entry.resolved = result.resolved;
        panel.querySelector('[data-social-parent] .social-badge').outerHTML = badge(result);
        control.textContent = result.resolved ? 'Reabrir tópico' : 'Marcar como resolvido';
      } else if (action === 'remove') {
        removalTarget = { state, id, replyId: reply };
        const label = reply ? (state.kind === 'post' ? 'comentário' : 'resposta') : (state.kind === 'post' ? 'publicação' : 'tópico');
        byId('academySocialRemoveTitle').textContent = `Excluir ${label}?`;
        removalDialog.showModal();
      }
    } catch (error) {
      if (active(state)) tell(error.message, true);
    } finally {
      const blockedComposer = !control.isConnected || control.hasAttribute('data-compose-button') && state.detailId;
      if (!blockedComposer) control.disabled = false;
    }
  });

  removalDialog.querySelector('[data-social-cancel]').onclick = () => removalDialog.close();
  removalDialog.addEventListener('close', () => { removalTarget = null; });
  const confirmRemoval = removalDialog.querySelector('[data-social-confirm]');
  confirmRemoval.onclick = async () => {
    const target = removalTarget;
    if (!target || !active(target.state)) return;
    confirmRemoval.disabled = true;
    try {
      await request('remove', { id: target.id, replyId: target.replyId });
      if (!active(target.state)) return;
      removalDialog.close();
      if (!target.replyId) target.state.detailId = '';
      await load(target.state, { notice: 'Conteúdo excluído.' });
    } catch (error) {
      if (active(target.state)) {
        removalDialog.close();
        tell(error.message, true);
      }
    } finally {
      confirmRemoval.disabled = false;
    }
  };

  panel.addEventListener('input', event => {
    const form = event.target.closest('form[data-social-form]');
    if (form) delete form.dataset.requestId;
    const state = view;
    if (!state || !active(state) || !['social-search', 'social-topic-category'].includes(event.target.id)) return;
    clearTimeout(state.searchTimer);
    state.sequence++;
    state.items = [];
    panel.querySelector('[data-social-index] [data-social-action="more"]').hidden = true;
    state.searchTimer = setTimeout(() => void load(state), 220);
  });

  async function encodePhoto(file) {
    if (!file?.size) return undefined;
    const supported = /^image\/(jpeg|png|webp)$/.test(file.type)
      || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name));
    if (!supported || file.size > 10 * 1024 * 1024) throw Error('Escolha uma foto JPG, PNG ou WebP de até 10 MB.');

    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { alpha: false });
      const size = Math.max(image.naturalWidth, image.naturalHeight);
      for (const max of [1200, 960, 720, 480]) {
        const scale = Math.min(1, max / size);
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.76).split(',')[1];
        const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
        if (base64.length * 3 / 4 - padding <= 262144) return base64;
      }
    } catch {
      throw Error('Não foi possível abrir essa foto. Escolha outro arquivo.');
    } finally {
      URL.revokeObjectURL(url);
    }
    throw Error('A foto é muito detalhada para o limite de envio. Escolha outra.');
  }

  panel.addEventListener('submit', async event => {
    const form = event.target;
    const state = view;
    const type = form.dataset.socialForm;
    if (!type) return;
    event.preventDefault();
    if (!state || !active(state) || session.role !== 'student' || form.getAttribute('aria-busy') === 'true') return;
    const fields = new FormData(form);
    const text = fields.get('text').trim();
    if (!text) {
      tell('Escreva uma mensagem antes de publicar.', true);
      form.elements.text.focus();
      return;
    }
    const send = form.querySelector('button[type="submit"]');
    const requestId = form.dataset.requestId ||= crypto.randomUUID();
    form.setAttribute('aria-busy', 'true');
    send.disabled = true;
    tell('Enviando…');
    try {
      let notice;
      if (type === 'create') {
        const photo = await encodePhoto(fields.get('photo'));
        if (!active(state)) return;
        const result = await request('create', {
          id: requestId, kind: state.kind, courseId: state.courseId, text, photo,
          title: fields.get('title')?.trim(), category: fields.get('category'), alt: fields.get('alt'),
        });
        if (!active(state)) return;
        toggleComposer(false);
        if (state.kind === 'topic') state.detailId = result.id;
        notice = state.kind === 'post' ? 'Publicação adicionada à Comunidade.' : 'Tópico publicado.';
      } else {
        const entryId = state.detailId;
        await request('reply', { id: entryId, replyId: requestId, text });
        if (!active(state) || state.detailId !== entryId) return;
        notice = state.kind === 'post' ? 'Comentário publicado.' : 'Resposta publicada.';
      }
      form.reset();
      delete form.dataset.requestId;
      await load(state, { notice });
      if (active(state) && state.detailId) panel.querySelector('[data-social-action="back"]').focus();
    } catch (error) {
      if (active(state)) tell(error.message, true);
    } finally {
      send.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
})();
