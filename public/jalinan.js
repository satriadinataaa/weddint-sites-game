// A single continuous thread connects both portraits on a five-by-five loom.
(() => {
  const size = 5;
  const routes = [
    [24, 4, 0, 21, 8, 12],
    [0, 9, 5, 14, 15, 24],
    [20, 0, 16, 7, 18, 4]
  ];
  let stops, finish, path;
  const remainingRoutes = new Set();
  const board = $('#pathBoard');
  const cells = $('#pathCells');
  const groom = board.querySelector('.groom');
  const thread = $('#thread');
  let activePointer = null;
  let stride;
  let awardTimer;
  const awardDialog = $('#pathAward');
  const col = id => id % size;
  const row = id => Math.floor(id / size);

  function render(message) {
    const head = path.at(-1);
    const complete = head === finish;
    board.classList.toggle('reunited', complete);
    groom.style.left = (col(head) * 20 + (complete ? 5 : 10)) + '%';
    groom.style.top = (row(head) * 20 + 10) + '%';
    thread.replaceChildren();
    path.slice(1).forEach((id, step) => {
      const prev = path[step];
      const segment = document.createElement('i');
      segment.style.left = (Math.min(col(id), col(prev)) * 20 + 10) + '%';
      segment.style.top = (Math.min(row(id), row(prev)) * 20 + 10) + '%';
      segment.className = row(prev) === row(id) ? 'horizontal' : 'vertical';
      thread.append(segment);
    });
    Array.from(cells.children).forEach((cell, id) => {
      cell.classList.toggle('used', path.includes(id));
      cell.classList.toggle('head', id === head);
      cell.setAttribute('aria-pressed', String(path.includes(id)));
    });
    $('#undoPath').disabled = path.length === 1 || complete;
    const nextNumber = stops.findIndex(id => !path.includes(id)) + 1;
    $('#pathStatus').textContent = message || (complete
      ? 'Satria bertemu Annisa! Stempel Jalinan Hati sudah terkumpul.'
      : path.length + '/25 petak · Tujuan berikutnya: angka ' + nextNumber);
  }

  function step(id) {
    const head = path.at(-1);
    if (head === finish || id === head || id < 0 || id >= size * size) return;
    if (Math.abs(row(id) - row(head)) + Math.abs(col(id) - col(head)) !== 1) {
      render('Pilih petak di atas, bawah, kiri, atau kanan Satria.');
      return;
    }
    if (id === path.at(-2)) path.pop();
    else {
      if (path.includes(id)) return render('Jalur ini sudah dilalui. Mundur satu langkah untuk mengubahnya.');
      if (stops.includes(id) && id !== stops.find(stop => !path.includes(stop))) {
        return render('Lewati angka yang lebih kecil terlebih dahulu.');
      }
      if (id === finish && path.length !== 24) return render('Isi semua petak sebelum bertemu Annisa di angka 6.');
      path.push(id);
    }
    render();
    if (!reducedMotion.matches) {
      stride?.cancel();
      stride = groom.firstElementChild.animate([
        {transform:'rotate(-5deg)'}, {transform:'translateY(-12%) rotate(4deg)'}, {transform:'none'}
      ], {duration:260, easing:'ease-in-out'});
    }
    if (id === finish) {
      award('jalinan');
      awardTimer = setTimeout(() => {
        if (!awardDialog.open) {
          awardDialog.showModal();
        }
      }, reducedMotion.matches ? 0 : 300);
    }
  }

  function dealRoute() {
    clearTimeout(awardTimer);
    if (!remainingRoutes.size) routes.forEach(route => remainingRoutes.add(route));
    const choices = [...remainingRoutes].filter(route => route !== stops);
    stops = choices[Math.floor(Math.random() * choices.length)];
    remainingRoutes.delete(stops);
    finish = stops.at(-1);
    path = [stops[0]];
    const bride = board.querySelector('.bride');
    bride.style.setProperty('--finish-x', (col(finish) * 20 + 10) + '%');
    bride.style.top = (row(finish) * 20 + 10) + '%';
    cells.replaceChildren();
    for (let id = 0; id < size * size; id++) {
      const checkpoint = stops.indexOf(id) + 1;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.dataset.cell = id;
      cell.setAttribute('aria-label', 'Baris ' + (row(id)+1) + ', kolom ' + (col(id)+1) + (checkpoint ? ', angka ' + checkpoint : ''));
      if (checkpoint) cell.append(element('b', checkpoint));
      cell.onclick = event => { if (event.detail === 0) step(id); };
      cells.append(cell);
    }
    render();
  }
  function pointerStep(event) {
    const cell = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-cell]');
    if (cell && cells.contains(cell)) step(Number(cell.dataset.cell));
  }
  // On touch screens only a drag that starts on Satria draws the path; a swipe anywhere
  // else scrolls the page, and a tap takes one step.
  let tapped = null;
  board.onpointerup = event => {
    if (tapped?.pointer === event.pointerId && document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-cell]') === tapped.cell) pointerStep(event);
    tapped = null;
  };
  board.onpointercancel = () => { tapped = null; };
  board.onpointerdown = event => {
    if (activePointer !== null || event.button !== 0) return;
    const cell = event.target.closest('[data-cell]');
    if (event.pointerType === 'touch' && !cell?.classList.contains('head')) {
      tapped = cell && {pointer:event.pointerId, cell};
      return;
    }
    activePointer = event.pointerId;
    board.setPointerCapture(activePointer);
    pointerStep(event);
  };
  board.onpointermove = event => { if (event.pointerId === activePointer) pointerStep(event); };
  board.onlostpointercapture = () => { activePointer = null; };
  board.onkeydown = event => {
    const offsets = {ArrowUp:-size, ArrowRight:1, ArrowDown:size, ArrowLeft:-1};
    if (!(event.key in offsets)) return;
    event.preventDefault();
    step(path.at(-1) + offsets[event.key]);
    cells.children[path.at(-1)].focus({preventScroll:true});
  };
  $('#undoPath').onclick = () => { if (path.length > 1) path.pop(); render(); };
  $('#resetPath').onclick = dealRoute;
  dealRoute();
})();
