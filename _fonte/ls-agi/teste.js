const { chromium } = require('playwright');
const path = require('path');
const raiz = process.argv[2], S = process.argv[3];
const slugs = ['ls-licitante','fiscalize','contratagov','cestagov','jurisbusca','gerador-14133'];
const pags = ['index.html','en/index.html', ...slugs.map(s=>`produtos/${s}.html`), ...slugs.map(s=>`en/products/${s}.html`)];
(async () => {
  const b = await chromium.launch();
  let falhas = 0;
  for (const [w,h] of [[375,800],[1280,900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    for (const pg of pags) {
      const p = await ctx.newPage(); const erros = [];
      p.on('console', m => { if (m.type()==='error' || m.type()==='warning') erros.push(m.text()); });
      p.on('pageerror', e => erros.push('PAGEERROR '+e.message));
      p.on('requestfailed', r => erros.push('REQFAIL '+r.url()));
      await p.goto('http://127.0.0.1:8765/'+pg, { waitUntil: 'load' });
      await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){window.scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,30));}window.scrollTo({top:0,behavior:'instant'});});
      await p.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0),null,{timeout:5000}).catch(()=>erros.push('IMG nao carregou'));
      await p.waitForTimeout(250);
      const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        largos: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !e.closest('.nav') && !e.closest('.sr') && !e.closest('.pular')).slice(0,3).map(e => e.tagName+'.'+e.className) }));
      const ruim = erros.length || m.sw > m.cw || m.largos.length;
      if (ruim) { falhas++; console.log('FALHA', w, pg, JSON.stringify(m), erros); }
      if (pg === 'index.html' || pg === 'en/index.html') {
        const v = await p.textContent('[data-veredito]');
        console.log(w, pg, 'veredito:', v);
        if (pg === 'index.html') {
          await p.screenshot({ path: path.join(S, `hub-${w}.png`), fullPage: true });
          await p.fill('#campo-cadeia', 'R$ 97.000,00'); await p.waitForTimeout(200);
          console.log('  apos editar:', await p.textContent('[data-veredito]'), '| quebrados:', await p.locator('.elo.quebrado').count());
          await p.click('[data-restaurar]'); await p.waitForTimeout(200);
          console.log('  apos restaurar:', await p.textContent('[data-veredito]'));
          await p.click('[data-filtro="fornecedor"]');
          console.log('  filtro fornecedor, linhas visiveis:', await p.locator('.cat-linha:visible').count());
        }
      }
      if (pg === 'produtos/fiscalize.html') await p.screenshot({ path: path.join(S, `prod-${w}.png`), fullPage: true });
      if (pg === 'en/products/jurisbusca.html' && w===1280) await p.screenshot({ path: path.join(S, `prod-en-${w}.png`), fullPage: true });
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(pags.length, 'paginas x 2 larguras, falhas:', falhas);
})();
