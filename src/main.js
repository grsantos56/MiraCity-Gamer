import './styles.css';
import { loadData } from './data/load.js';

loadData()
  .then(async () => {
    const { boot } = await import('./game/index.js');
    boot();
  })
  .catch((err) => {
    console.error(err);
    const box = document.querySelector('#title .box');
    if (box) {
      box.innerHTML = '<h1>MIRA<br>DOR</h1><div class="sub">Não foi possível carregar os dados do jogo. Recarregue a página.</div>';
    }
  });
