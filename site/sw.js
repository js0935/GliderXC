/**
 * Service worker do jogo (escopo `/mini/`): guarda o conteúdo endereçado por hash e mostra o aviso do placar.
 *
 * 1. Conteúdo (#576): `/assets/*` (módulos, fontes, imagens) e `/_data/*` (relevo, terreno, ar, modelos) têm o hash
 *    no caminho e `Cache-Control: immutable`; aqui o primeiro pedido vai à rede e a cópia fica no Cache Storage, que o
 *    navegador não joga fora como faz com o cache HTTP (compartilhado com todos os sites e limitado); depois sai de
 *    lá, mesmo sem rede. Só entra o que a resposta diz `immutable`; arquivo novo tem caminho novo, então nada fica
 *    preso em versão velha. A página (`/mini/`), `versao.json`, `/api/*` e o próprio `sw.js` nunca passam por aqui:
 *    a publicação nova e o rollback chegam como sempre. Pedido `no-store`/`reload` (a conferência de pacote do
 *    mundo regional, e a segunda tentativa de um bloco que veio com hash errado) e `Range` seguem pela rede. Teto de
 *    espaço: o menor entre `MAX_BYTES` e `QUOTA_SHARE` da cota; passou dele, sai primeiro o que não é bloco do mundo, o
 *    mais antigo antes (ordem de entrada), e depois os blocos do mundo (`regions/<id>/world/…/<ix>_<iy>.*`), o de nota maior
 *    antes (`perto`, #900: a distância à rampa e ao piloto que a página declara), até `TRIM_TO`. Nunca sai o que a página em
 *    uso declarou (`em-uso`: as pastas `_data/<hash>/` e os arquivos de `/assets/` que ela carregou) nem o arquivo com nota até
 *    o horizonte do plano dela (o que a busca adiante quer em disco). A nota é do CAMINHO PUBLICADO completo (#1006): a cópia
 *    de uma publicação anterior do mesmo bloco, em outra pasta `_data/<hash>/`, não tem nota e sai primeiro. Falha do cache (sem espaço, armazenamento negado)
 *    nunca falha o pedido: cai na rede.
 * 2. Freio (`?cache=0`): uma navegação a `/mini/?cache=0` liga a marca `mg-desligado` (um cache vazio, que a página e as
 *    duas cópias do worker enxergam) e apaga o conteúdo guardado; enquanto a marca existe, o worker nem intercepta nem
 *    grava. `?cache=1` apaga a marca. A decisão é lida na navegação, antes de qualquer arquivo da carga. O push não é tocado.
 * 3. Push: mostra a notificação que chega e, no toque, traz o jogo para a frente.
 *
 * Quem registra é `offline-cache.ts` (todo jogador) e `push-client.ts` (ao ligar o 🔔), com o mesmo endereço: o ícone vem
 * na query (`sw.js?icon=…`), porque o nome do ícone tem hash no build.
 *
 * Uma segunda cópia deste arquivo sai em `/assets/` (a mesma fonte, importada por `?url`) e `offline-cache.ts` a registra com
 * escopo `/assets/`: o pedido do script de um Worker dedicado (`/assets/*-worker-*.js`) e tudo o que o Worker pede são
 * atendidos pelo worker cujo escopo cobre a URL do SCRIPT, e o de `/mini/` nunca a cobre. Sem a cópia, o Worker que ainda não
 * subiu não sobe com a rede caída e o cache HTTP esvaziado. Mesmo cache, mesmas regras.
 *
 * A cópia de `/assets/` não é derrubada por rollback sozinha (o arquivo some do pacote velho, a atualização dá 404 e o
 * registro fica), então ela confere de tempos em tempos (`ORPHAN_CHECK_MS`) se o `/mini/sw.js` ainda tem cache (`fetch`);
 * se não tem, o pacote voltou ou o desligador subiu: ela apaga `mg-conteudo-*`, cancela o PRÓPRIO registro e passa tudo à
 * rede. A conferência corre em segundo plano, com prazo (`ORPHAN_TIMEOUT_MS`): nunca atrasa um pedido (o que está no cache
 * sai na hora); enquanto ela corre, o que chega da rede só não é gravado. Sem rede ou sem resposta no prazo ela não conclui
 * nada: segue como estava e tenta de novo no próximo intervalo. A página também cancela essa inscrição quando o `/mini/` ativo
 * não é o worker de cache (`offline-cache.ts`), e o `ping` abaixo (`tem-cache`) é como ela descobre isso.
 *
 * Desligador (`sw-desligador.js`): sem `fetch`, apaga `mg-conteudo-*` e liga a marca `mg-desligado-publicacao`; esta só o
 * `activate` da inscrição de `/mini/` apaga, quando a publicação com o cache volta (a cópia de `/assets/` nunca a apaga, senão
 * o desligador não desligaria: ela reabriria a porta que ele fechou).
 *
 * JavaScript puro de propósito: sai como está em `/mini/sw.js` (no desenvolvimento, o Vite serve de `src/mini/`; no
 * build, o plugin de `vite.config.ts` copia).
 */
const ICON = new URL(self.location.href).searchParams.get('icon') || undefined;

// versão nova (ícone novo, conserto) vale já, sem esperar as abas fecharem: o cache é por caminho com hash, não há o que migrar
self.addEventListener('install', () => self.skipWaiting());

const CACHE = 'mg-conteudo-v1';
const PREFIX = 'mg-conteudo-';
/** marca do freio: existe o cache com este nome = desligado. `?cache=0` liga, `?cache=1` apaga */
const OFF_BY_USER = 'mg-desligado';
/** marca posta pelo `sw-desligador.js`; o `activate` desta versão a apaga */
const OFF_BY_RELEASE = 'mg-desligado-publicacao';
/** o que a página em uso declarou (`em-uso`): pastas `_data/<hash>/` e arquivos de `/assets/` */
const IN_USE = 'mg-em-uso';
const IN_USE_KEY = 'https://em-uso.invalid/';
const IN_USE_LIMIT = 2000;
/** a nota (m) de cada arquivo do mundo, pelo caminho publicado, e o horizonte do plano que a página declarou (`perto`, #900, #1006) */
const NEAR_KEY = 'https://perto.invalid/';
const NEAR_LIMIT = 5000;
/**
 * bloco do mundo de uma região: `/_data/<pasta>/regions/<id>/world/…/<ix>_<iy>.<ext>`, o mesmo do mapa regional de pesquisa
 * (`/_data/<pasta>/research/<ns>/regions/<id>/world/…`) e o bloco do ar do dia regional (`/_data/<pasta>/research/<ns>/days/<dia>/air/<ix>_<iy>.json.gz`, #966)
 */
const WORLD_TILE = /^\/_data\/[0-9a-f]+\/(?:(?:research\/[a-z0-9-]+\/)?regions\/[^/]+\/world\/(?:[^/]+\/)*-?\d+_-?\d+\.[a-z0-9]+|research\/[a-z0-9-]+\/days\/\d{4}-\d{2}-\d{2}\/air\/-?\d+_-?\d+\.json\.gz)$/;
/**
 * os arquivos únicos do voo regional, que entram no disco acima de `MAX_ENTRY`: a coluna do dia (uma por dia, ~28 MB, #966) e,
 * do mapa de pesquisa, o relevo (`height.bin`, ~25 MB), a cobertura (`landcover.bin`) e o suplemento visual (`world/visual/
 * supplement/**.json`, ~28 MB decodificados). Sem eles o voo regional não abre; fora do Cache Storage, o aparelho que esvazia o
 * cache HTTP os baixava de novo a cada visita (~78 MB na Canelinha, #2712)
 */
const REGIONAL_MONOLITH = /^\/_data\/[0-9a-f]+\/research\/[a-z0-9-]+\/(?:days\/\d{4}-\d{2}-\d{2}\/weather\.json\.gz|regions\/[^/]+\/(?:height\.bin|landcover\.bin|world\/visual\/supplement\/(?:[^/]+\/)*[^/]+\.json))$/;
const MAX_REGIONAL_MONOLITH = 40 * 1024 * 1024;
/** a marca é lida de novo a cada tantos ms: a outra cópia do worker e a página também a mudam */
const OFF_RECHECK_MS = 2000;
/** o mesmo teto de `contentCap` (`world-ahead-core.ts`): 1 GiB cabe a região inteira do Queimado (~670 MB) */
const MAX_BYTES = 1024 * 1024 * 1024;
const QUOTA_SHARE = 0.2;
const TRIM_TO = 0.8;
/** arquivo maior que isto fica só no cache HTTP */
const MAX_ENTRY = 12 * 1024 * 1024;
/** a conferência do teto (uma chamada de `estimate`, barata) no máximo a cada tantos ms */
const TRIM_EVERY_MS = 15_000;
let lastTrim = -TRIM_EVERY_MS;
let trimming = null;
let off = false;
let offAt = -OFF_RECHECK_MS;
/** só a cópia de `/assets/` (os Workers dedicados) confere se o worker de `/mini/` ainda tem cache */
const IS_ASSETS_COPY = new URL(self.location.href).pathname.startsWith('/assets/');
/** a conferência é a cada tantos ms no máximo (1 pedido de ~6 KB), em segundo plano: é a janela em que um rollback ainda é gravado */
const ORPHAN_CHECK_MS = 60_000;
/** sem resposta neste prazo a conferência não conclui nada (rede ruim); nunca segura um pedido de Worker */
const ORPHAN_TIMEOUT_MS = 2_000;
let orphanAt = -ORPHAN_CHECK_MS;
let orphan = false;
let orphanCheck = null;

const SERVED = (url) => url.pathname.startsWith('/assets/') || url.pathname.startsWith('/_data/');
const isContent = (url) => url.origin === self.location.origin && SERVED(url);

/** O freio está ligado? Lê as marcas (cache vazio com o nome) no máximo a cada `OFF_RECHECK_MS`. */
async function isOff() {
  if (Date.now() - offAt < OFF_RECHECK_MS) return off;
  try {
    off = (await caches.has(OFF_BY_USER)) || (await caches.has(OFF_BY_RELEASE));
  } catch {
    off = false;
  }
  offAt = Date.now();
  return off;
}

/**
 * A cópia de `/assets/` ficou sem o worker de cache de `/mini/` (rollback, desligador)? Então limpa, cancela o próprio registro
 * e vira passagem. Corre em segundo plano (quem chama não espera, só entrega a promessa ao `waitUntil`): devolve a conferência
 * em andamento, ou a que acabou de começar, ou `null` quando não é hora.
 */
function checkOrphan() {
  if (!IS_ASSETS_COPY || orphan || orphanCheck || Date.now() - orphanAt < ORPHAN_CHECK_MS) return orphanCheck;
  orphanAt = Date.now();
  return (orphanCheck = (async () => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), ORPHAN_TIMEOUT_MS);
    try {
      const response = await fetch(new URL('/mini/sw.js', self.location.origin), { cache: 'no-store', signal: abort.signal });
      if (!response.ok || /addEventListener\(\s*['"]fetch['"]/.test(await response.text())) return;
      orphan = true;
      for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
      await self.registration.unregister();
    } catch {
      /* sem rede, sem resposta no prazo ou sem permissão: não conclui nada */
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => { orphanCheck = null; }));
}

/** `?cache=0`/`?cache=1` numa navegação: decide já (sem esperar o cache), antes do primeiro arquivo da carga. */
function brake(on) {
  off = on;
  offAt = Date.now();
  return (async () => {
    if (on) {
      await caches.open(OFF_BY_USER);
      for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
    } else {
      await caches.delete(OFF_BY_USER);
    }
  })().catch(() => undefined);
}

/** Só o que o servidor jura que nunca muda, e que é arquivo (a página de erro do Cloudflare é HTML). */
function keepable(response) {
  return response.status === 200 && response.type === 'basic'
    && /\bimmutable\b/i.test(response.headers.get('cache-control') || '')
    && !/text\/html/i.test(response.headers.get('content-type') || '');
}

async function store(cache, request, response) {
  if (orphan) return;
  const max = REGIONAL_MONOLITH.test(new URL(request.url).pathname) ? MAX_REGIONAL_MONOLITH : MAX_ENTRY;
  // arquivo grande demais nem é lido para a memória (o `content-length` é o comprimido: o decodificado passa dele)
  if (Number(response.headers.get('content-length')) > max) return;
  const blob = await response.blob();
  if (blob.size > max) return;
  // o corpo guardado já vem decodificado (br/gzip): sem `content-encoding` nem `content-length` de antes
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.set('x-mg-bytes', String(blob.size));
  await cache.put(request, new Response(blob, { status: 200, headers }));
  if (Date.now() - lastTrim >= TRIM_EVERY_MS) { lastTrim = Date.now(); await trim(cache); }
}

/** O que a página em uso declarou; vazio se nunca declarou ou se o cache falha. */
async function readInUse() {
  try {
    const hit = await (await caches.open(IN_USE)).match(IN_USE_KEY);
    const data = hit ? await hit.json() : {};
    return { folders: Array.isArray(data.folders) ? data.folders : [], urls: new Set(Array.isArray(data.urls) ? data.urls : []) };
  } catch {
    return { folders: [], urls: new Set() };
  }
}

/** `em-uso`: guarda (só caminhos de conteúdo, no máximo `IN_USE_LIMIT`) o que a versão aberta carrega. */
async function saveInUse(data) {
  const clean = (list) => (Array.isArray(list) ? list : []).filter((p) => typeof p === 'string' && (p.startsWith('/assets/') || p.startsWith('/_data/'))).slice(0, IN_USE_LIMIT);
  const body = JSON.stringify({ folders: clean(data.folders), urls: clean(data.urls) });
  await (await caches.open(IN_USE)).put(IN_USE_KEY, new Response(body, { headers: { 'content-type': 'application/json' } }));
}

/**
 * A nota dos arquivos do mundo que a página declarou (`perto`), pelo caminho publicado completo (`/_data/<pasta>/regions/…`);
 * vazia se nunca declarou ou se o cache falha. Nota por bloco (`celulas`, de página anterior ao #1006) não vale: não diz de qual
 * publicação é a cópia, e era ela que prendia a cópia velha do mesmo bloco acima do teto.
 */
async function readNear() {
  try {
    const hit = await (await caches.open(IN_USE)).match(NEAR_KEY);
    const data = hit ? await hit.json() : {};
    const files = new Map(Object.entries(data.arquivos && typeof data.arquivos === 'object' ? data.arquivos : {}));
    return { files, horizon: Number.isFinite(data.horizonteM) ? data.horizonteM : -1 };
  } catch {
    return { files: new Map(), horizon: -1 };
  }
}

/** `perto`: guarda a nota (m) de cada arquivo (caminho de bloco do mundo, no máximo `NEAR_LIMIT`) e o horizonte do plano. */
async function saveNear(data) {
  const arquivos = {};
  let n = 0;
  for (const [key, value] of Object.entries(data && typeof data.arquivos === 'object' && data.arquivos ? data.arquivos : {})) {
    if (n >= NEAR_LIMIT) break;
    if (!WORLD_TILE.test(key) || !Number.isFinite(value) || value < 0) continue;
    arquivos[key] = value;
    n++;
  }
  const horizonteM = Number.isFinite(data && data.horizonteM) && data.horizonteM >= 0 ? data.horizonteM : -1;
  const body = JSON.stringify({ arquivos, horizonteM });
  await (await caches.open(IN_USE)).put(NEAR_KEY, new Response(body, { headers: { 'content-type': 'application/json' } }));
}

/**
 * Passou do teto: até chegar a `TRIM_TO` do teto, tira primeiro o que não é bloco do mundo, o mais antigo antes (a ordem de
 * `keys()` é a de entrada: módulos e dados de versões passadas), e depois os blocos do mundo, o de nota maior antes (o mais
 * longe da rampa e do piloto; sem nota, primeiro). Nunca tira o que a página em uso declarou (`readInUse`) nem o bloco com
 * nota até o horizonte do plano (`readNear`): se só sobra isso, o cache fica acima do teto, dentro da cota. A conta é dos
 * bytes deste cache (`x-mg-bytes`), não da origem toda: o resto do armazenamento (voos guardados) não faz o cache se apagar.
 * O `estimate` da origem só evita a leitura dos cabeçalhos enquanto está tudo folgado.
 */
function trim(cache) {
  return (trimming ||= (async () => {
    const { usage = 0, quota = 0 } = (await self.navigator.storage?.estimate?.()) || {};
    const cap = Math.min(MAX_BYTES, quota ? quota * QUOTA_SHARE : MAX_BYTES);
    if (usage <= cap) return;
    const entries = [];
    let total = 0;
    for (const key of await cache.keys()) {
      const hit = await cache.match(key);
      const size = Number(hit && hit.headers.get('x-mg-bytes')) || 0;
      entries.push([key, size]);
      total += size;
    }
    if (total <= cap) return;
    const use = await readInUse();
    const near = await readNear();
    const loose = [];
    const tiles = [];
    for (const entry of entries) {
      const path = new URL(entry[0].url).pathname;
      if (use.urls.has(path) || use.folders.some((folder) => path.startsWith(folder))) continue;
      if (!WORLD_TILE.test(path)) { loose.push(entry); continue; }
      // a nota é do caminho publicado: a cópia de uma publicação anterior do mesmo bloco não tem nota e sai primeiro
      const score = near.files.get(path);
      const rank = Number.isFinite(score) ? score : Infinity;
      if (rank > near.horizon) tiles.push([entry, rank]);
    }
    // `sort` é estável: na mesma nota, o mais antigo sai antes
    const order = [...loose, ...tiles.sort((a, b) => b[1] - a[1]).map(([entry]) => entry)];
    let free = total - cap * TRIM_TO;
    for (const [key, size] of order) {
      if (free <= 0) break;
      await cache.delete(key);
      free -= size || 1024;
    }
  })().catch(() => undefined).finally(() => { trimming = null; }));
}

async function fromCache(event, request) {
  // o freio foi ligado depois de o worker decidir interceptar (ou ele acabou de acordar): vai direto à rede, sem ler nem gravar
  if ((await isOff()) || orphan) return fetch(request);
  let cache = null;
  try {
    cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
  } catch {
    cache = null;
  }
  const response = await fetch(request);
  // a conferência de órfão em andamento não segura o pedido, mas o que chega enquanto ela corre não é gravado
  if (cache && !orphan && !orphanCheck && keepable(response)) event.waitUntil(store(cache, request, response.clone()).catch(() => undefined));
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.mode === 'navigate') {
    // a decisão do freio sai da própria navegação, antes de qualquer arquivo da carga; a navegação em si nunca é interceptada
    const asked = new URL(request.url).searchParams.get('cache');
    if (asked === '0' || asked === '1') event.waitUntil(brake(asked === '0'));
    return;
  }
  if (request.method !== 'GET' || request.headers.has('range') || request.cache === 'no-store' || request.cache === 'reload') return;
  if (!isContent(new URL(request.url))) return;
  // freio ligado e conferido há pouco: nem intercepta (o navegador segue como se o worker não tivesse `fetch`)
  if (orphan || (off && Date.now() - offAt < OFF_RECHECK_MS)) return;
  const check = checkOrphan();
  if (check) event.waitUntil(check);
  event.respondWith(fromCache(event, request));
});

/**
 * `aquecer`: busca e guarda o que ainda não está no cache: os scripts dos Workers (que a página não pede por `fetch`) e, na 1ª visita,
 * o que a carga já tinha baixado antes de o worker entrar. Com `rede: false` só consulta o cache HTTP do navegador
 * (`cache: 'only-if-cached'`, mesma origem): o que ele tem entra no Cache Storage sem gastar rede, e o que não tem volta em `semCache`
 * para a página decidir se vale a rede (teto de bytes, economia de dados, aba visível); com `rede: true` (ou sem o campo: os scripts
 * dos Workers) busca como um `fetch` comum. Devolve o que fez, para a página medir e pedir o pedaço seguinte. `rede` conta só o `fetch` rejeitado, e `falhas` também a recusa do cache:
 * o aviso de "sem rede" lê `rede` (worker antigo não manda o campo).
 * Lê a marca do freio/desligador a CADA arquivo (sem o intervalo de `isOff`) e não recria o cache depois dela: o desligador apaga
 * `mg-conteudo-*` e uma gravação em curso não pode trazê-lo de volta.
 */
/**
 * O aquecimento em curso por página e escopo (`cancelar`, #966): a busca adiante (`escopo: 'adiante'`) que perde a vez para o voo,
 * esconde a aba ou troca de seleção interrompe o SEU pedido; o aquecimento da 1ª visita (sem escopo) não é tocado.
 */
const warming = new Map();
const warmKey = (event, scope) => `${(event.source && event.source.id) || ''}|${typeof scope === 'string' ? scope : ''}`;

/** De quanto em quanto (bytes) o download da busca adiante avisa a página que está andando: o prazo dela conta do último aviso. */
const PROGRESS_EVERY_BYTES = 256 * 1024;

async function warm(urls, network, key = '|', progress = null) {
  const done = { guardados: 0, jaTinha: 0, falhas: 0, rede: 0, cancelados: 0, semCache: [] };
  const abort = new AbortController();
  const running = warming.get(key) || new Set();
  running.add(abort);
  warming.set(key, running);
  try {
    return await warmList(urls, network, done, abort.signal, progress);
  } finally {
    running.delete(abort);
    if (!running.size && warming.get(key) === running) warming.delete(key);
  }
}

async function warmList(urls, network, done, signal, progress) {
  // gravar só depois de a conferência de órfão (se estiver correndo) concluir: é fora do caminho de qualquer pedido
  const check = checkOrphan();
  if (check) await check;
  if (orphan) return done;
  const list = (Array.isArray(urls) ? urls : []).slice(0, 64);
  let cache = null;
  for (const path of list) {
    if (signal.aborted) { done.cancelados += list.length - list.indexOf(path); break; }
    try {
      const url = new URL(path, self.location.origin);
      if (!isContent(url)) { done.falhas++; continue; }
      offAt = -OFF_RECHECK_MS;
      if (await isOff()) { done.falhas += list.length - list.indexOf(path); break; }
      cache ||= await caches.open(CACHE);
      const request = new Request(url.href);
      if (await cache.match(request, { ignoreVary: true })) { done.jaTinha++; continue; }
      // pela rede, em segundo plano: prioridade baixa (o que o jogo pede agora passa na frente, no navegador que entende)
      let response;
      try {
        response = await (network === false ? fetch(request, { cache: 'only-if-cached', mode: 'same-origin' }) : fetch(request, { priority: 'low', signal }));
      } catch {
        // `fetch` rejeitado = rede caída (`rede`); recusa do cache (404, sem `immutable`, grande, gravação) soma só em `falhas`;
        // a página que cancelou (`cancelar`) não perdeu a rede
        if (signal.aborted) { done.cancelados++; continue; }
        if (network === false) done.semCache.push(path); else { done.falhas++; done.rede++; }
        continue;
      }
      // `only-if-cached` sem o arquivo no cache HTTP responde 504 (ou recusa): não é falha, é "ficou para a rede"
      if (network === false && (response.status === 504 || response.status === 0)) { done.semCache.push(path); continue; }
      if (!keepable(response)) { done.falhas++; continue; }
      // a busca adiante conta os bytes que chegam e avisa a página (o corpo segue o mesmo; o tipo `basic` já foi conferido)
      if (progress && response.body) response = withProgress(response, progress);
      offAt = -OFF_RECHECK_MS;
      if (await isOff()) { done.falhas += list.length - list.indexOf(path); break; }
      try {
        await store(cache, request, response);
      } catch (error) {
        // cancelado no meio do corpo: nada foi gravado, e não é falha nem rede
        if (signal.aborted) { done.cancelados++; continue; }
        throw error;
      }
      if (await cache.match(request, { ignoreVary: true })) done.guardados++; else done.falhas++;
    } catch {
      /* armazenamento negado (a rede caída já saiu acima): o Worker pede quando precisar */
      if (network === false) done.semCache.push(path); else done.falhas++;
    }
  }
  return done;
}

function withProgress(response, progress) {
  let bytes = 0;
  let told = 0;
  const counted = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes - told >= PROGRESS_EVERY_BYTES) { told = bytes; progress(bytes); }
      controller.enqueue(chunk);
    },
  }));
  return new Response(counted, { status: response.status, statusText: response.statusText, headers: response.headers });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.tipo === 'em-uso') event.waitUntil(saveInUse(data).catch(() => undefined));
  else if (data.tipo === 'perto') event.waitUntil(saveNear(data).catch(() => undefined));
  else if (data.tipo === 'aquecer') {
    const port = event.ports && event.ports[0];
    const progress = port && data.escopo === 'adiante' ? (bytes) => port.postMessage({ tipo: 'progresso', bytes }) : null;
    event.waitUntil(warm(data.urls, data.rede, warmKey(event, data.escopo), progress).then((done) => { if (port) port.postMessage(done); }, () => { if (port) port.postMessage({ guardados: 0, jaTinha: 0, falhas: 1, rede: 0, cancelados: 0, semCache: [] }); }));
  }
  // `cancelar`: interrompe o aquecimento pela rede desta página (a busca adiante que perdeu a vez, #966); o que já foi gravado fica
  else if (data.tipo === 'cancelar') for (const abort of warming.get(warmKey(event, data.escopo)) || []) abort.abort();
  // `ping`: a página só registra a cópia de `/assets/` quando o worker ativo de `/mini/` é este (o `sw-desligador.js` e o `sw.js`
  // só de push, de antes, não respondem)
  else if (data.tipo === 'tem-cache' && event.ports && event.ports[0]) event.ports[0].postMessage('sim');
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // a página aberta antes do registro passa a ser atendida já; cópias de formatos antigos saem; a marca do desligador sai
    // junto com o desligador (esta versão volta a guardar) e SÓ na inscrição de `/mini/`: a cópia de `/assets/` a apagaria de
    // novo a cada vez que a página a registrasse; a do `?cache=0` fica até o `?cache=1`
    await self.clients.claim();
    // a página aberta (Safari que retomou o HTML velho, aplicativo instalado) pergunta a versão agora, sem esperar o minuto
    try {
      const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const page of pages) page.postMessage({ tipo: 'publicado' });
    } catch { /* sem a lista de páginas, a aba pergunta no prazo de sempre */ }
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    if (!IS_ASSETS_COPY) await caches.delete(OFF_BY_RELEASE);
    offAt = -OFF_RECHECK_MS;
    const check = checkOrphan();
    if (check) await check;
  })().catch(() => undefined));
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = typeof data.title === 'string' && data.title ? data.title : 'Glider XC';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      icon: ICON,
      lang: 'pt-BR',
      // o aviso novo do mesmo nível troca o antigo em vez de empilhar
      tag: typeof data.tag === 'string' && data.tag ? data.tag : 'cambirela',
      renotify: true,
      data: { level: data.level },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scope = self.registration.scope;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of open) {
        if (client.url.startsWith(scope) && 'focus' in client) return client.focus();
      }
      return self.clients.openWindow(scope);
    })(),
  );
});

// o navegador trocou a inscrição (Firefox faz isso): inscreve de novo e o servidor passa o nome para a nova
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const old = event.oldSubscription;
      const key = old && old.options ? old.options.applicationServerKey : null;
      const fresh = event.newSubscription || (key ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null);
      if (!fresh) return;
      await fetch(new URL('../api/placar/push', self.registration.scope), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ subscription: fresh.toJSON(), previous: old ? old.endpoint : undefined }),
      });
    })(),
  );
});
