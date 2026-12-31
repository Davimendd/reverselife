# Reverse Life

Site de apoio a mesas de RPG de terror: campanhas com fichas de personagem, inventário, dano, regras opcionais e **rolagem de dados dentro de cada campanha** (D6 ou D20 + atributos), com histórico compartilhado em tempo real. Visual preto e vermelho, estilo terminal/glitch.

## Pastas

- raiz — `index.html`, `sw.js` (precisa ficar na raiz), `manifest.json`, `firestore.rules`, `README.md`
- `css/` — todos os estilos
- `js/base/` — Firebase, login, app, regras gerais, som e avisos (as credenciais ficam em `js/base/firebase-config.js`)
- `js/ui/` — ícones, dado 3D, abertura e componentes visuais
- `js/campanha/` — campanhas, combate, cenário e bestiário
- `js/percy/` — sistema Percy Jackson e guias
- `js/champ/` — competições do acampamento
- `js/hunger/` — Jogos Vorazes
- `icons/` — ícones do app
- `tools/` — geração de ícones e guia de estilo

## Arquivos

- `index.html` — estrutura da página (abas, modais, terminal, campanhas)
- `style.css` — identidade visual (preto/vermelho, terminal, glitch no título)
- `firebase-config.js` — onde você cola as credenciais do seu Firebase
- `firebase-core.js` — inicialização compartilhada do Firebase (Firestore + Storage)
- `identity.js` — login, criar conta e sessão (Firebase Authentication)
- `intro.css`, `intro.js` — abertura com som e D20 antes do formulário de login (usa `sound.js` e `dice3d.js`)
- `rules.js` — regras puras do jogo: atributos, estados do corpo, sangramento, testes de D20 e ervas
- `firestore.rules` — regras de segurança do Firestore, incluindo resgate e rotação de missões divinas
- `dice-data.js` — tabelas do D6, compartilhadas entre o dado global e o das campanhas
- `sound.js` — efeitos sonoros sintetizados (sem arquivos de áudio)
- `app.js` — lógica do dado, animação e feed em tempo real
- `campaigns.js` — lógica de campanhas, personagens, dano, ferimentos, inventário e fome/sede
- `dialogs.js` — avisos e confirmações do próprio site (use `showAlert` / `showConfirm`, nunca `alert()` / `confirm()`)
- `icons.js` — ícones SVG de traço usados na ficha
- `olympus-data.js`, `percy-engine.js`, `percy.js` — sistema Percy Jackson (dados dos deuses, regras e interface)
- `target-picker.js` — seletor de alvos (abas Ameaças / Fichas, cards com vida e escolhidos)
- `guides.js`, `guides.css` — aba de Guias com trilha do Acampamento, tutorial interativo, arena de treino, comparação, glossário, filtros por estilo e favoritos locais
- `manifest.json` — metadados do app instalável (PWA): nome, cores, ícones
- `sw.js` — service worker: cacheia os arquivos do site pra abrir mais rápido e funcionar offline
- `pwa.js` — registra o service worker
- `icons/` — ícones do app em vários tamanhos (gerados no mesmo estilo visual do dado do site)

## Ordenar e filtrar fichas

A busca e os filtros ficam presos no topo da lista de personagens. As suas fichas aparecem sempre primeiro, em qualquer ordem.

- Ordem: padrão, nome (A–Z), mais feridos ou menos feridos.
- Filtros: minhas fichas, feridos (25% de dano ou mais, sem contar mortos) e distrito (só com Jogos Vorazes ativo).
- No Jogos Vorazes o seu distrito vem primeiro.

A lógica fica em `js/campanha/char-filters.js`.

## Notificações

Um ícone de sino (🔔/🔕) no topo da página liga ou desliga notificações do navegador para quem estiver com uma campanha aberta. Quando ativadas, a pessoa é avisada automaticamente quando:

- o **dano** de uma ficha que ela criou muda (subiu ou desceu);
- a **fome** ou a **sede** de uma ficha que ela criou diminui — com um aviso especial quando chega a zero;
- um **item novo** aparece no inventário de uma ficha que ela criou;
- **qualquer personagem da campanha morre** (chega a 100% de dano) — essa notificação vale pra todo mundo com a campanha aberta, não só pra quem criou a ficha.

**Como ativar:** clique no sino no topo da página; o navegador vai pedir permissão de notificação. Depois de concedida, clicar de novo no sino liga/desliga o aviso sem precisar mexer nas configurações do navegador.

**⚠️ Limitação importante:** como o site não usa nenhum serviço pago de push (Firebase Cloud Messaging exigiria o plano Blaze), essas notificações só funcionam **enquanto o site estiver aberto em alguma aba do navegador** — mesmo que essa aba esteja em segundo plano (minimizada, em outra aba, com a tela do celular bloqueada em alguns casos) — e com a campanha em questão aberta nela. Elas **não** funcionam com o navegador/app totalmente fechado. Para notificações de verdade com o app fechado, seria necessário migrar para o plano pago do Firebase e implementar push notifications de servidor — o que fica fora do escopo atual.

## Histórico da campanha (linha do tempo)

O histórico da campanha é uma **linha do tempo**: cada evento aparece com o ícone do seu tipo, agrupado por dia (**hoje**, **ontem** e, depois, a data por extenso, com o total de eventos do dia).

- **Filtros:** Tudo · Dados · Combate · Itens · Eventos, cada um com a contagem. O filtro escolhido fica salvo no navegador.
  - **Dados:** rolagens avulsas (dado puro, teste de sanidade, fogueira e vasilha improvisada).
  - **Combate:** uso de poderes, ultimates, presentes e armas que atacam, rolagens de defesa (esquiva), dano e cura de dano, sangramento, fogo, convocados e mortes.
  - **Itens:** uso de itens fora de combate (curas, comida, ervas, objetos), transferências entre fichas, compras e vendas no Empório, munição e reivindicação de itens da Cornucópia.
  - **Eventos:** o que é administrativo ou do narrador: regras e cargos, edição de fichas, inventário ajustado pelo narrador, dracmas ajustados, energia divina recuperada, poderes recarregados, cenário, arena e presentes de patrocinadores.
  A categoria é calculada na hora pelo ícone e pelo texto do evento (função `classifyEvent` em `campaigns.js`), então eventos antigos também são classificados; para mudar a categoria de um ícone, edite `EVENT_ICON_CATEGORY`. Ao usar um item do Percy Jackson, o evento usa o ícone ⚔️ quando é um ataque e 🎒 quando não é.
- **Quantidade:** abre com os **200** eventos mais recentes; o botão **carregar eventos mais antigos** traz mais 200 por vez, até **1000**. Ajuste `EVENT_PAGE` e `EVENT_MAX` se quiser outros valores. No Firebase, cada evento carregado é uma leitura do Firestore, por isso o carregamento é por etapas. No modo local (sem Firebase) o navegador guarda até 1000 eventos por campanha.

## Instalar como app (PWA)

O site pode ser adicionado à tela inicial do celular (ou instalado no computador) e abrir como se fosse um app nativo, sem barra de endereço do navegador.

**Requisito importante:** PWAs só funcionam servidos via **HTTPS** (ou `localhost` durante testes) — não funciona pelo `file://` nem por HTTP puro. Qualquer hospedagem HTTPS normal (Firebase Hosting, Vercel, Netlify, GitHub Pages) já atende isso.

**Android (Chrome):** ao visitar o site, aparece um banner ou o menu (⋮) mostra a opção **"Instalar app"** / **"Adicionar à tela inicial"**.

**iPhone/iPad (Safari):** toque no ícone de compartilhar (□ com uma seta) → **"Adicionar à Tela de Início"**. O Safari não mostra instalação automática como o Chrome — esse é o único caminho no iOS.

**Computador (Chrome/Edge):** um ícone de instalação aparece na barra de endereço, à direita.

Depois de instalado, o site abre em janela própria, com o ícone do dado vermelho na tela inicial/menu de apps, sem mostrar a interface do navegador.

**Atualizando o site depois de instalado:** (desde a versão `v9`, o service worker busca sempre a versão mais nova na rede e só usa o cache quando está offline, o que evita misturar arquivos antigos e novos depois de uma atualização.) o service worker guarda uma cópia dos arquivos (HTML/CSS/JS) para abrir mais rápido e funcionar minimamente offline. Sempre que você publicar uma alteração no código, abra `sw.js` e aumente o número em `CACHE_NAME` (ex: de `"reverse-life-v1"` para `"reverse-life-v2"`) — isso força quem já instalou o app a baixar a versão nova, em vez de continuar vendo a versão antiga guardada em cache. Sem esse passo, atualizações podem demorar a aparecer para quem já tem o app instalado.

## Como rodar

Basta abrir `index.html` num servidor local (por exemplo, com a extensão "Live Server" do VS Code, ou `python3 -m http.server` na pasta) e acessar pelo navegador. Não pode ser aberto direto com duplo-clique (`file://`) porque o site usa módulos JavaScript (`type="module"`), que exigem `http://`.

**Sem nenhuma configuração**, o site já funciona: as rolagens aparecem no terminal entre abas abertas no mesmo navegador (usando `localStorage`), então dá pra testar tudo sozinho antes de configurar o resto.

## Deixando o terminal compartilhado de verdade (entre qualquer pessoa, de qualquer lugar)

Para que campanhas, fichas e rolagens apareçam para todo mundo — e não só entre abas do seu navegador — é preciso um banco de dados em tempo real. O site já vem pronto para usar o **Firestore do Firebase** (gratuito no plano usado aqui).

Passo a passo:

1. Acesse [console.firebase.google.com](https://console.firebase.google.com) e crie um projeto novo (qualquer nome).
2. No menu lateral, vá em **Build > Firestore Database** e clique em **Criar banco de dados**.
3. Na aba **Regras** do Firestore, cole:

   ```
   rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Relógios da arena: o intervalo e o estado do relógio não podem ser alterados por jogadores.
    function onlyTick(campaignId, field) {
      let k = request.resource.data.diff(resource.data).affectedKeys();
      let b = resource.data[field];
      let a = request.resource.data[field];
      return k.hasOnly([field])
        && a.diff(b).affectedKeys().hasOnly(['nextAt'])
        && b.on == true
        && b.nextAt <= request.time.toMillis()
        && a.nextAt >= request.time.toMillis() + b.everyMin * 60000 - 120000
        && a.nextAt <= request.time.toMillis() + b.everyMin * 60000 + 120000
        && (field != 'hgAuto'
            || existsAfter(/databases/$(database)/documents/campaigns/$(campaignId)/drops/$('auto_' + string(b.nextAt))));
    }

    function autoDropOk(campaignId, dropId) {
      let c = /databases/$(database)/documents/campaigns/$(campaignId);
      let b = get(c).data.hgAuto;
      let a = getAfter(c).data.hgAuto;
      let d = request.resource.data;
      return b.on == true
        && dropId == 'auto_' + string(b.nextAt)
        && b.nextAt <= request.time.toMillis()
        && a.nextAt >= request.time.toMillis() + b.everyMin * 60000 - 120000
        && a.nextAt <= request.time.toMillis() + b.everyMin * 60000 + 120000
        && a.everyMin == b.everyMin && a.on == b.on
        && d.get('auto', false) == true && d.get('source', '') == 'sponsor' && d.get('kind', '') == 'item'
        && d.get('hidden', false) == false && d.get('qty', 0) == 1
        && d.get('key', '') in ['erva_verde', 'erva_vermelha', 'erva_azul', 'erva_preta', 'garrafa', 'garrafa_1l', 'racao', 'barra', 'carne_seca', 'frutas', 'fruta_suculenta', 'biscoito_proteico', 'suco_energetico', 'cha_calmante', 'garrafa_purificada_1l', 'barra_purificada', 'vasilha_improvisada'];
    }

    // Uma missão nova só pode ser publicada no primeiro acesso ou após o horário previsto.
    // A frequência configurada fica preservada durante as rotações feitas por jogadores.
    function rotateDivineMission() {
      let changed = request.resource.data.diff(resource.data).affectedKeys();
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      let mission = after.get('mission', {});
      let interval = after.get('intervalMinutes', 0);
      return changed.hasOnly(['divineMission'])
        && (!before.keys().hasAny(['mission']) || before.get('nextAt', 0) <= request.time.toMillis())
        && after.keys().hasOnly(['mission', 'intervalMinutes', 'postedAt', 'nextAt', 'completed', 'done', 'recent'])
        && after.get('recent', []) is list && after.get('recent', []).size() <= 20
        && mission.keys().hasOnly(['id', 'godId', 'godName', 'icon', 'tier', 'title', 'task', 'guide', 'parts'])
        && after.get('done', {}).size() == 0
        && (!('parts' in mission) || (mission.parts.size() >= 2 && mission.parts.size() <= 4))
        && mission.get('id', '') is string && mission.get('id', '').size() > 0
        && mission.get('godId', '') is string && mission.get('godName', '') is string
        && mission.get('icon', '') is string
        && mission.get('tier', '') in ['comum', 'rara', 'lendaria']
        && mission.get('title', '') is string && mission.get('task', '') is string && mission.get('guide', '') is string
        && interval is int && interval >= 1 && interval <= 43200
        && (!before.keys().hasAny(['mission']) || interval == before.get('intervalMinutes', interval))
        && after.get('postedAt', 0) >= request.time.toMillis() - 120000
        && after.get('postedAt', 0) <= request.time.toMillis() + 120000
        && after.get('nextAt', 0) == after.get('postedAt', 0) + interval * 60000
        && after.get('completed', true) == false;
    }

    // Missão em conjunto começada e incompleta: metade do intervalo a mais, uma única vez.
    function extendJointMission() {
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      let end = request.time.toMillis() + before.get('intervalMinutes', 0) * 30000;
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(['divineMission'])
        && 'parts' in before.get('mission', {})
        && before.get('completed', false) == false && before.get('done', {}).size() >= 1
        && before.get('extended', false) == false && before.get('nextAt', 0) <= request.time.toMillis()
        && after.diff(before).affectedKeys().hasOnly(['nextAt', 'extended'])
        && after.get('extended', false) == true
        && after.get('nextAt', 0) >= end - 120000 && after.get('nextAt', 0) <= end + 120000;
    }

    // Chamado de sangue: metade a mais quando a missão é do parente divino da ficha.
    function bloodBonus(character, mission, reward) {
      return character.get('percy', null) != null && character.percy.get('god', '') == mission.godId ? reward / 2 : 0;
    }

    // Uma parte livre por jogador; a ficha recebe o valor da raridade (+ bônus se fechar o grupo).
    function jointPartOk(before, after) {
      let part = after.get('last', '');
      let done = before.get('done', {});
      return after.diff(before).affectedKeys().hasOnly(['done', 'last', 'completed'])
        && part in ['p0', 'p1', 'p2', 'p3']
        && !(part in done)
        && after.done.diff(done).affectedKeys().hasOnly([part])
        && after.done.size() == done.size() + 1
        && after.done.size() <= before.mission.parts.size()
        && after.completed == (after.done.size() == before.mission.parts.size())
        && after.done[part].uid == request.auth.uid
        && done.get('p0', {}).get('uid', '') != request.auth.uid
        && done.get('p1', {}).get('uid', '') != request.auth.uid
        && done.get('p2', {}).get('uid', '') != request.auth.uid
        && done.get('p3', {}).get('uid', '') != request.auth.uid;
    }

    function claimJointPart(campaignId) {
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['divineMission'])
        && before.get('nextAt', 0) > request.time.toMillis()
        && jointPartOk(before, after)
        && jointPaid(campaignId, before.mission, after.done, after.done[after.last].characterId);
    }

    function jointPaid(campaignId, mission, done, characterId) {
      let path = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(characterId);
      let reward = mission.tier == 'comum' ? 10 : mission.tier == 'rara' ? 30 : 50;
      let bonus = done.size() < mission.parts.size() ? 0 : mission.tier == 'comum' ? 5 : mission.tier == 'rara' ? 15 : 25;
      let gain = getAfter(path).data.drachmas - get(path).data.get('drachmas', 0) - bonus;
      return get(path).data.creatorUid == request.auth.uid
        && getAfter(path).data.diff(get(path).data).affectedKeys().hasOnly(['drachmas'])
        && (gain == reward || gain == reward + bloodBonus(get(path).data, mission, reward));
    }

    // A nova leva do Empório só pode ser criada no início ou depois de vencer o relógio, com a duração (hermesInterval, em minutos; padrão 300) definida pelo narrador.
    function rotateHermesShop() {
      let changed = request.resource.data.diff(resource.data).affectedKeys();
      let before = resource.data.get('hermesShop', {});
      let after = request.resource.data.get('hermesShop', {});
      let nextAt = after.get('nextAt', 0);
      let interval = resource.data.get('hermesInterval', 300);
      let ms = interval * 60000;
      return changed.hasOnly(['hermesShop'])
        && interval is int && interval >= 1 && interval <= 43200
        && (!before.keys().hasAny(['nextAt']) || before.get('nextAt', 0) <= request.time.toMillis())
        && after.keys().hasOnly(['items', 'nextAt'])
        && after.get('items', []).size() >= 7 && after.get('items', []).size() <= 10
        && nextAt >= request.time.toMillis() + ms - 120000
        && nextAt <= request.time.toMillis() + ms + 120000;
    }

    // A compra deve esgotar uma única oferta e debitar o preço publicado do personagem do comprador.
    function buyHermesItem(campaignId) {
      let after = request.resource.data.get('hermesShop', {});
      let sale = after.get('lastSale', {});
      let beforeItems = resource.data.get('hermesShop', {}).get('items', []);
      let afterItems = after.get('items', []);
      let newOffer = afterItems[sale.get('offerIndex', -1)];
      // O Firestore aceita no máximo 10 variáveis por função (contando os parâmetros); por isso chave, preço e id da ficha são lidos direto de "sale".
      let characterBefore = get(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(sale.get('characterId', ''))).data;
      let characterAfter = getAfter(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(sale.get('characterId', ''))).data;
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['hermesShop'])
        && after.diff(resource.data.get('hermesShop', {})).affectedKeys().hasOnly(['items', 'lastSale'])
        && resource.data.get('hermesShop', {}).get('nextAt', 0) > request.time.toMillis()
        && after.get('nextAt', 0) == resource.data.get('hermesShop', {}).get('nextAt', 0)
        && beforeItems.size() == afterItems.size()
        && sale.get('offerIndex', -1) is int && sale.get('offerIndex', -1) >= 0 && sale.get('offerIndex', -1) < beforeItems.size()
        && sale.get('key', '') is string && sale.get('key', '').size() > 0
        && sale.keys().hasOnly(['key', 'characterId', 'price', 'offerIndex', 'soldAt'])
        && sale.get('price', 0) is int && sale.get('price', 0) > 0
        && sale.get('soldAt', 0) >= request.time.toMillis() - 120000
        && sale.get('soldAt', 0) <= request.time.toMillis() + 120000
        && beforeItems[sale.get('offerIndex', -1)].get('key', '') == sale.get('key', '')
        && beforeItems[sale.get('offerIndex', -1)].get('sold', false) == false
        && beforeItems[sale.get('offerIndex', -1)].get('price', 0) == sale.get('price', 0)
        && newOffer.get('key', '') == sale.get('key', '')
        && newOffer.get('sold', false) == true
        && newOffer.get('soldTo', '') == sale.get('characterId', '')
        && newOffer.get('price', 0) == sale.get('price', 0)
        && newOffer.diff(beforeItems[sale.get('offerIndex', -1)]).affectedKeys().hasOnly(['sold', 'soldTo'])
        && afterItems.toSet() == beforeItems.toSet().difference([beforeItems[sale.get('offerIndex', -1)]].toSet()).union([newOffer].toSet())
        && characterBefore.creatorUid == request.auth.uid
        && characterBefore.get('drachmas', 0) >= sale.get('price', 0)
        && characterAfter.diff(characterBefore).affectedKeys().hasOnly(['drachmas', 'items'])
        && characterAfter.get('drachmas', 0) == characterBefore.get('drachmas', 0) - sale.get('price', 0);
    }

    // Missão, crédito de dracmas e marcação de conclusão precisam ocorrer na mesma transação.
    function claimDivineMission(campaignId) {
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      let mission = before.get('mission', {});
      let characterPath = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(after.get('completedByCharacter', ''));
      let characterBefore = get(characterPath).data;
      let characterAfter = getAfter(characterPath).data;
      let reward = mission.get('tier', '') == 'comum' ? 10
        : mission.get('tier', '') == 'rara' ? 30
        : mission.get('tier', '') == 'lendaria' ? 50 : 0;
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['divineMission'])
        && before.get('completed', false) == false
        && !('parts' in mission)
        && after.get('completed', false) == true
        && after.diff(before).affectedKeys().hasOnly(['completed', 'completedAt', 'completedByCharacter', 'completedByName', 'reward'])
        && after.get('mission', {}).get('id', '') == mission.get('id', '')
        && reward > 0
        && (after.get('reward', 0) == reward || after.get('reward', 0) == reward + bloodBonus(characterBefore, mission, reward))
        && after.get('completedByName', '') is string
        && after.get('completedAt', 0) >= request.time.toMillis() - 120000
        && after.get('completedAt', 0) <= request.time.toMillis() + 120000
        && characterBefore.creatorUid == request.auth.uid
        && characterAfter.diff(characterBefore).affectedKeys().hasOnly(['drachmas'])
        && characterAfter.get('drachmas', 0) == characterBefore.get('drachmas', 0) + after.get('reward', 0);
    }

    // Transferência de dracmas entre fichas: o destinatário só pode ganhar dracmas se, na mesma operação,
    // a ficha de origem (do próprio usuário) perder exatamente o mesmo valor.
    function drachmaTransferOk(campaignId) {
      let after = request.resource.data;
      let before = resource.data;
      let t = after.get('lastTransfer', {});
      let fromId = t.get('from', '');
      let fromPath = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(fromId);
      let amount = after.get('drachmas', 0) - before.get('drachmas', 0);
      return request.auth != null
        && after.diff(before).affectedKeys().hasOnly(['drachmas', 'lastTransfer'])
        && fromId is string && fromId.size() > 0
        && amount is int && amount > 0
        && t.get('amount', 0) == amount
        && t.get('at', 0) >= request.time.toMillis() - 120000
        && t.get('at', 0) <= request.time.toMillis() + 120000
        && get(fromPath).data.get('creatorUid', '') == request.auth.uid
        && getAfter(fromPath).data.diff(get(fromPath).data).affectedKeys().hasOnly(['drachmas'])
        && getAfter(fromPath).data.get('drachmas', 0) == get(fromPath).data.get('drachmas', 0) - amount
        && getAfter(fromPath).data.get('drachmas', 0) >= 0;
    }

    function isNarrator(campaignId) {
      let c = get(/databases/$(database)/documents/campaigns/$(campaignId)).data;
      return request.auth != null && (request.auth.uid == c.creatorUid || request.auth.uid in c.get('narratorUids', []));
    }

    match /rolls/{roll} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if false;
    }
    match /usernames/{username} {
      allow read: if true;
      allow create: if request.auth != null && !exists(/databases/$(database)/documents/usernames/$(username));
      allow update, delete: if false;
    }
    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid;
      allow update, delete: if false;
    }

    match /campaigns/{campaignId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update: if request.auth != null && (
        !('creatorUid' in resource.data)
        || request.auth.uid == resource.data.creatorUid
        // Co-narradores podem editar a campanha, exceto dono e lista de narradores.
        || (request.auth.uid in resource.data.get('narratorUids', [])
          && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['narratorUids', 'coNarrators', 'creatorUid', 'creator']))
        // Co-narrador pode remover apenas a si mesmo da lista.
        || (request.auth.uid in resource.data.get('narratorUids', [])
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['narratorUids', 'coNarrators'])
          && !(request.auth.uid in request.resource.data.narratorUids)
          && request.resource.data.narratorUids.size() == resource.data.narratorUids.size() - 1)
        // Relógios e missões divinas com validações de horário e conteúdo.
        || onlyTick(campaignId, 'hgNeeds') || onlyTick(campaignId, 'hgAuto')
        || rotateDivineMission()
        || extendJointMission()
        || claimDivineMission(campaignId)
        || claimJointPart(campaignId)
        || rotateHermesShop()
        || buyHermesItem(campaignId)
      );
      allow delete: if request.auth != null && request.auth.uid == resource.data.get('creatorUid', '');

      match /characters/{characterId} {
        allow read: if true;
        allow create: if request.auth != null;
        allow update: if request.auth != null && (
          !('creatorUid' in resource.data)
          || request.auth.uid == resource.data.creatorUid
          || isNarrator(campaignId)
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items'])
          || drachmaTransferOk(campaignId)
          // Percy Jackson: recompensa de monstro (só pode aumentar o saldo, com teto).
          || (request.resource.data.diff(resource.data).affectedKeys().hasOnly(['drachmas'])
              && request.resource.data.drachmas > resource.data.get('drachmas', 0)
              && request.resource.data.drachmas - resource.data.get('drachmas', 0) <= 12000)
          // Jogos Vorazes: ataques e efeitos aplicados imediatamente.
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items', 'damage', 'fx', 'bleeding', 'sanity', 'infection', 'hunger', 'thirst', 'energy', 'hitBy', 'drained', 'omens'])
        );
        allow delete: if request.auth != null && (isNarrator(campaignId) || request.auth.uid == resource.data.get('creatorUid', ''));
      }

      match /champChoices/{characterId} {
        allow read: if request.auth != null && (isNarrator(campaignId) || resource == null || resource.data.uid == request.auth.uid);
        allow create, update: if isNarrator(campaignId) || request.auth != null && request.resource.data.uid == request.auth.uid
          && get(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(characterId)).data.creatorUid == request.auth.uid;
      }

      match /impostor/{characterId} {
        function ownsChar() {
          return request.auth != null && get(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(characterId)).data.creatorUid == request.auth.uid;
        }
        allow read, update: if isNarrator(campaignId) || ownsChar();
        allow create, delete: if isNarrator(campaignId);
      }

      match /events/{eventId} {
        allow read: if true;
        allow create: if request.auth != null;
        allow update: if false;
        allow delete: if request.auth != null && isNarrator(campaignId);
      }
      match /monsters/{monsterId} {
        allow read: if true;
        // Convocados (ex.: guerreiros espectrais de Hades) têm um dono que pode criá-los, usá-los e dispensá-los.
        allow create: if request.auth != null && (isNarrator(campaignId)
          || (request.resource.data.get('summon', null) != null && request.resource.data.summon.ownerUid == request.auth.uid));
        allow delete: if request.auth != null && (isNarrator(campaignId)
          || (resource.data.get('summon', null) != null && resource.data.summon.ownerUid == request.auth.uid));
        allow update: if request.auth != null && (isNarrator(campaignId)
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['damage', 'fx', 'items', 'hitBy', 'drained', 'fellAt', 'killer', 'lootPaid', 'loot', 'rewards'])
          || (resource.data.get('summon', null) != null && resource.data.summon.ownerUid == request.auth.uid
              && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['damage', 'fx', 'items', 'hitBy', 'drained', 'cds', 'actsLeft', 'turn', 'fellAt', 'killer'])));
      }
      match /arena/{docId} {
        allow read: if true;
        allow create, delete: if request.auth != null && isNarrator(campaignId);
        allow update: if request.auth != null && (isNarrator(campaignId) || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['stock']));
      }
      match /drops/{dropId} {
        allow read: if true;
        allow delete: if request.auth != null && isNarrator(campaignId);
        allow create: if request.auth != null && (isNarrator(campaignId) || autoDropOk(campaignId, dropId));
        allow update: if request.auth != null && (isNarrator(campaignId) || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['qty']));
      }
      match /hits/{hitId} {
        allow read: if true;
        allow create: if request.auth != null;
        // Qualquer jogador conectado pode aplicar um hit pendente (a campanha não trava sem narrador online).
        allow update: if request.auth != null
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['applied', 'appliedBy', 'appliedAt']);
        allow delete: if request.auth != null && isNarrator(campaignId);
      }
    }

    match /presence/{uid} {
      allow read: if true;
      allow create, update: if request.auth != null && request.auth.uid == uid;
      allow delete: if false;
    }
    match /campaignStats/{campaignId} {
      allow read: if true;
      allow create, update: if request.auth != null && request.resource.data.keys().hasOnly(['chars', 'players', 'updatedAt']);
      allow delete: if request.auth != null && isNarrator(campaignId);
    }
  }
}
```

   A coleção `usernames` é o que garante que duas contas não consigam escolher o mesmo handle: cada nome vira o ID de um documento, e só é possível criar o documento se ele ainda não existir. A coleção `users` guarda, para cada conta logada (`uid`), qual é o seu handle.

4. Vá em **Build > Authentication** → **Sign-in method** → ative o provedor **E-mail/senha**. Sem isso, ninguém consegue criar conta ou entrar no site.
5. Vá em **Configurações do projeto** (ícone de engrenagem) → role até **Seus apps** → clique no ícone `</>` para criar um app Web.
6. Copie o objeto `firebaseConfig` gerado e cole no arquivo `firebase-config.js`, substituindo os valores `"COLOQUE_AQUI"`.
7. Hospede os arquivos em qualquer lugar que sirva HTML estático (Firebase Hosting, Vercel, Netlify, GitHub Pages etc.) ou rode localmente com um servidor.

Assim que as credenciais forem preenchidas, o site detecta automaticamente e passa a usar o Firestore — o rodapé do site mostra "modo: online (Firebase)" quando isso acontece.

## Tema por sistema de jogo

A cor de destaque do site muda conforme a campanha aberta. O sistema é gravado em `<html data-system="...">` quando a campanha abre (e removido ao sair dela); as paletas ficam no fim do `style.css` (seção "TEMA POR SISTEMA DE JOGO").

| Sistema | `data-system` | Destaque |
|---|---|---|
| D6 clássico (e D20 comum) | _(nenhum)_ | vermelho de sempre |
| Percy Jackson | `percy` | azul-mar + dourado grego (títulos e aba ativa); as cores dos deuses nas fichas continuam |
| Jogos Vorazes | `hunger` | dourado de Panem; as cores de distrito continuam |

- O tema troca as variáveis `--red`, `--red-bright`, `--red-deep`, `--line` e os trios `--accent-rgb`, `--accent-bright-rgb`, `--accent-deep-rgb` (os nomes "red" são históricos: significam "cor de destaque"). O `--c-accent` do design system acompanha automaticamente.
- **O vermelho de perigo não muda**: morte, dano, ferimentos, erros, falha/1 natural nos dados e botões de excluir continuam vermelhos em qualquer tema (variáveis `--danger*` e uma lista de seletores no fim da seção). Para um novo elemento de perigo, adicione o seletor a essa lista.
- Para criar o tema de outro sistema: um bloco `html[data-system="novo"]{...}` no `style.css` e uma linha em `applySystemTheme` (`campaigns.js`).
- A tela de login e a abertura (sem campanha aberta) ficam sempre no vermelho padrão.

## Abertura (antes do login)

Toda vez que o site é aberto — **inclusive para quem já está logado** — aparece uma abertura de ~4–5 segundos com som (o login/sessão carrega por baixo enquanto ela toca):

1. **Toque para entrar** — o navegador só libera áudio depois de um toque, então a abertura começa numa tela escura com "toque para entrar" (ou "entrar sem som").
2. Um zumbido grave cresce e o **D20 3D** (o mesmo dado das campanhas) rola e **cai no 1**, o pior resultado, com o alarme de terminal (o mesmo da Morte Instantânea) e um batimento cardíaco.
3. O dado sobe e some; o nome **REVERSE LIFE** nasce espelhado e "vira" do lado certo com glitch e estática sonora.
4. Aparecem "protocolo de sorte invertida" e três linhas de terminal ("sorte: invertida"…), e o cartão de login chega.

- **Pular:** (só quando a pessoa quiser) clique/toque em qualquer lugar, ou Enter / Espaço / Esc (na tela de "toque para entrar", Enter/Espaço entram com som e Esc entra sem som).
- **"Entrar sem som"** silencia só a abertura; não muda o botão 🔊 do topo. Se o som já está desligado no site, a tela de "toque para entrar" nem aparece.
- **Quem já está logado** também vê a abertura; ao terminar, cai direto no site (sem formulário).
- **Leve:** animações só de `transform`/`opacity`, sem imagens nem arquivos de áudio (os sons são sintetizados no `sound.js`); `sound.js` e `dice3d.js` carregam em segundo plano enquanto a pessoa lê a tela inicial. Se algum falhar, a abertura segue sem ele. O elemento é removido do DOM ao terminar.
- **Reduzir movimento** (configuração do sistema): sem tela de toque, sem dado e sem som, só um fade rápido (~1,5 s).
- **Ajustes:** o roteiro e os tempos ficam em `intro.js` (funções `goTitle`, `onLand`, `playDie`; duração do dado em `duration: 1400`); visual em `intro.css`; os sons novos (`playIntroDrone`, `playHeartbeat`, `playIntroGlitch`) ficam no fim do `sound.js`. Para trocar a rolagem para outro número, mude `ctl.roll([1], ...)` e o texto "1 — o pior resultado" no `index.html`.

## Login e contas

O site agora exige uma conta de verdade (e-mail + senha via **Firebase Authentication**) para rolar o dado ou mexer em campanhas:

- **Criar conta**: e-mail, senha (mínimo 6 caracteres) e um handle único (3–16 caracteres: letras, números e underscore). O handle continua sendo o nome exibido no terminal e nas fichas.
- **Entrar**: e-mail e senha. A sessão fica salva pelo próprio Firebase — ao recarregar a página ou voltar depois, a pessoa continua logada automaticamente.
- **Esqueci minha senha**: envia um e-mail de recuperação (só funciona com Firebase configurado).
- **Sair**: botão "sair" no topo, ao lado do handle.

Com login de verdade, as permissões de campanha (só o narrador altera dano/kits, etc.) agora são baseadas na conta autenticada (`uid`), não mais só num nome escolhido livremente no navegador — o que torna as regras do Firestore abaixo capazes de aplicar essas permissões de verdade no servidor, e não só esconder botões na interface.

⚠️ **Modo local (sem Firebase configurado):** o site continua funcionando para testes, com um sistema de contas simplificado guardado no `localStorage` — mas as senhas ficam salvas em texto simples no navegador, sem nenhuma segurança real. Use o modo local só para experimentar o site antes de configurar o Firebase; nunca reutilize uma senha de verdade nele.

## Sons

Todos os efeitos são gerados na hora pelo navegador (Web Audio API) — não há nenhum arquivo de áudio no projeto:

- Um "clique" seco toca a cada instante da animação do dado rolando.
- Quando o resultado é o pior possível de cada tabela (🔴 — Morte Instantânea, Ataque Devastador ou Dano no bloco simplificado), toca um alarme de terminal (dois bipes graves + um agudo).
- O ícone de alto-falante no topo da página liga/desliga o som; a preferência fica salva no navegador.
- Por política dos navegadores, o som só é liberado depois do primeiro clique na página (isso já acontece naturalmente ao rolar o dado).

## Sistemas de dado (tabelas de resultado do D6)

A rolagem existe **somente dentro das campanhas**: cada campanha tem o seu painel `/dev/dados`, e todo resultado é registrado no histórico dela. Em campanhas D6, o painel oferece três sistemas de tabela:

- **🎲 Tabela do Dado** — resultado individual para cada face (1 a 6), de Morte Instantânea a Fuga Perfeita.
- **⚙️ Variação Simplificada** — dois blocos: 1–3 é Dano, 4–6 é Escapou.
- **🎯 Dado de Execução** — usado quando o personagem é alcançado e há chance de execução, de Ataque Devastador a Escape Perfeito.

Depois de cada rolagem, a descrição completa do resultado aparece no painel. Quando sai o pior resultado de uma tabela (🔴), toca o alarme de terminal.

## Campanhas de RPG

Uma segunda aba, "📖 Campanhas", funciona como salas: qualquer pessoa pode criar uma campanha (nome, descrição, imagem) e qualquer pessoa que acessar o site pode entrar nela e criar uma ficha de personagem (nome completo, gênero, ponto forte, ponto fraco, foto). Todos os personagens da campanha aparecem para todo mundo.

**Fichas compactas**: cada personagem aparece como uma linha compacta (miniatura, nome, gênero, barra de dano) — clique nela pra expandir e ver traços, ferramenta de dano, ferimentos e inventário. Isso evita ter que rolar a página inteira quando há várias fichas na campanha. Um campo de busca por nome, acima da lista, ajuda a achar uma ficha específica rapidamente.

**Ficha em abas**: ao expandir uma ficha, o conteúdo fica dividido em abas em vez de uma rolagem longa:
- **Resumo** — vida, atributos, dado puro, estados (sangramento, sanidade), fome/sede e, no Percy Jackson, os **efeitos ativos** em destaque logo abaixo da vida (cards verdes para bônus e vermelhos para penalidades, com tempo restante, ações, golpes e barreira, além dos botões de gastar ação/remover) e os dracmas de ouro. Com a ficha recolhida, o cabeçalho mostra um aviso "N efeitos".
- **Poderes** (Percy Jackson) ou **Arena** (Jogos Vorazes) — parente divino, poderes, presente, combate e efeitos ativos; no Jogos Vorazes, a posição na arena e a história do distrito.
- **Inventário** — com a quantidade de itens no rótulo.
- **Perfil** — traços (no Percy Jackson, a personalidade) e ferimentos.
- **Narrador** — só aparece para o narrador: dano, sanidade, estado e poderes (as sub-abas de antes), com o dano atual sempre visível no topo.

A barra de abas **fica presa no topo** ao rolar a ficha e, quando as abas não cabem na largura (celulares), **rola para o lado** — a borda esmaece onde há mais abas, a aba ativa é centralizada e no desktop aparece uma barra de rolagem fininha, e a aba aberta de cada ficha é lembrada enquanto a página estiver aberta, mesmo quando a lista se atualiza.

**Barra de dano (0–100%)**, com faixas de status:
- 0–24%: estável
- 25–49%: ferido
- 50–74%: muito ferido
- 75–99%: estado crítico
- 100%: morte

Só quem criou a campanha pode aumentar ou diminuir a barra de dano de qualquer personagem dela.

**Ferimentos e limitações**: um campo de texto livre na ficha, editável por quem criou a campanha OU por quem criou aquela ficha específica.

**Editar ficha**: quem criou uma ficha pode editá-la depois de pronta — nome completo, gênero, ponto forte, ponto fraco e foto — através do botão "✎ editar" que aparece no topo do card. Ao trocar a foto, a antiga é substituída; deixando o campo de foto em branco, a foto atual é mantida. Dano, ferimentos e inventário continuam com suas próprias regras de permissão, separadas dessa edição.

**Inventário**: cada ficha tem uma lista de itens (nome, descrição, quantidade e categoria — 🍗 alimento, 🥤 bebida, 🗡️ arma, 🎒 equipamento ou 💉 cura). Só o narrador pode adicionar itens, aumentar/diminuir a quantidade ou excluir um item. Tanto o narrador quanto quem criou a ficha podem **transferir** um item (ou parte da quantidade) para outra ficha da mesma campanha — como se um personagem entregasse o item a outro. Se a ficha de destino já tiver um item com o mesmo nome e categoria, as quantidades somam em vez de duplicar a entrada.

**Sistema de fome e sede (opcional)**: o narrador liga ou desliga esse sistema pra campanha inteira no painel de regras (`/etc/regras.cfg`). Quando ativo, cada ficha ganha duas barras de 3 unidades — 🍗 fome e 💧 sede:
- O narrador pode ajustar cada uma manualmente, ficha por ficha (+/-).
- O narrador também tem dois botões de ação em massa que diminuem 1 de fome ou 1 de sede de **todas as fichas da campanha de uma vez** — útil pra marcar a passagem de um dia, por exemplo.
- Itens de alimento e bebida no inventário ganham um botão **"consumir"** (disponível pro narrador ou pra quem criou a ficha): consumir um alimento dá +1 de fome, consumir uma bebida dá +1 de sede, e reduz a quantidade do item em 1 (removendo-o se chegar a zero).
- **Penalidade por fome/sede zerada**: no mesmo painel, o narrador define uma porcentagem fixa (padrão 10%). Sempre que fome ou sede de uma ficha **já estiver em 0** e for reduzida de novo (manualmente ou pela ação em massa), em vez de tentar ir abaixo de zero, a ficha sofre esse tanto de dano — simulando o desgaste de continuar sem comer ou beber. Se esse dano levar a ficha a 100%, a morte é registrada normalmente.
- Todas essas mudanças ficam registradas no histórico da campanha.

**Histórico de eventos**: cada campanha tem um mini-log próprio, separado do terminal de dados, registrando o que acontece com as fichas ao longo do tempo — mudanças de dano (quem aplicou, quanto e o novo total), uso/adição/remoção de itens do inventário, edições de ferimentos, criação e edição de fichas, e a morte de um personagem ao atingir 100% de dano. Fica visível para todos que entram na campanha, mais recente primeiro.

**Regras opcionais da campanha** (painel `/etc/regras.cfg`, que o narrador usa para ligar/desligar e que pode ser recolhido para ocupar menos espaço):

- 🎲 **Sistema de dados por campanha**: a rolagem acontece somente dentro de cada campanha (painel `/dev/dados`) e o resultado vai pro histórico dela. O narrador escolhe entre **D6** (com as 3 variações de tabela) e **D20 + atributos**.
- **D20 + atributos**: ao criar uma ficha numa campanha D20, a pessoa distribui exatamente **10 pontos** entre Força, Agilidade, Vigor, Carisma e Intelecto (máx. 5 em cada) — depois de criada, não dá mais pra alterar. No painel de dados dá pra rolar um **d20 puro**; pra rolar um **atributo**, o dono da ficha clica no atributo na própria ficha e escolhe o teste (Normal, Difícil ou Arriscado) — a rolagem é automática e o site mostra o total e a conta separada. Todo mundo vê os atributos das fichas da campanha, mas só o dono (ou o narrador, em qualquer ficha) pode rolá-los. Testes: **Normal** (10+), **Difícil** (15+) e **Arriscado** (18+), com sucesso/falha automáticos. Cada ponto de **Vigor** soma +5 ao limite de dano (Vigor 2 = morre em 110%) e desloca na mesma medida os limites entre os estados do corpo.
- 🌀 **Sanidade**: barra de 0 a 100% ajustada pelo narrador; ao chegar em 100% a ficha fica **insana** (perde o juízo, não luta direito, pode ferir colegas e chama atenção) e ganha um visual próprio. Enquanto estiver insana, os bônus de atributo usados em testes ficam em +0 (sem alterar Força/Vigor usados por carga e limite de dano); ataques têm 50% de chance de se voltarem contra a própria ficha, e cada tentativa de usar item tem 50% de chance de quebrá-lo/perdê-lo sem aplicar o efeito. A ficha e a janela de ação exibem esses efeitos.
- 🩸 **Sangramento**: liga os estados do corpo ao dano — **Normal** (até 50%), **Mancando** (51–80%) e **No Chão** (81–99%) — e permite ao narrador marcar uma ficha como **Sangrando**: 5% de dano a cada 10 minutos durante 1 hora (30% no total). O desconto é aplicado automaticamente (pelo navegador do narrador ou do dono da ficha que estiver com a campanha aberta; o que passou enquanto ninguém estava online é compensado na próxima abertura). Itens de **cura** e a **Erva Vermelha** encerram o sangramento, e o narrador também pode parar manualmente.
- 🌿 **Ervas** (exigem sanidade ou sangramento ativos): itens prontos (ao adicionar um item, escolha o **item pronto** e nome e descrição curta já vêm preenchidos) — 🌿 **Verde** (restaura vida, usa a mesma % da cura da campanha, mas não para o sangramento), 🌺 **Vermelha** (para o sangramento) e 🫐 **Azul** (restaura 20% de sanidade). O botão **🧪 misturar ervas** (narrador ou dono da ficha) combina **2 ou 3 ervas de cores diferentes**: gasta uma de cada e aplica os efeitos de todas ao mesmo tempo, com **bônus de eficiência** — **+25%** na mistura de 2 e **+35%** na de 3 (arredondado). Com a cura padrão de 30% e a sanidade de 20%: Verde+Vermelha cura **38%** e para o sangramento; Verde+Azul cura **38%** e restaura **25%** de sanidade; Vermelha+Azul para o sangramento e restaura **25%** de sanidade (sem vida); Verde+Vermelha+Azul cura **41%**, para o sangramento e restaura **27%** de sanidade. A cura segue a % de cura configurada pelo narrador (o bônus é aplicado por cima). No formulário, escolha a primeira, a segunda e, se quiser, a terceira erva; o texto abaixo mostra o efeito já com o bônus antes de confirmar.

- 🎒 **Carga pela Força** (só em campanhas D20): cada ficha carrega **5 itens + 2 por ponto de Força** (Força 2 = 9 itens). O limite conta as unidades (3 ervas ocupam 3 espaços). O narrador não consegue adicionar nem aumentar itens além da capacidade, e uma transferência só acontece se a ficha de destino tiver espaço. A ficha mostra o contador 🎒 usados/limite.
- ⚠️ **Desvantagem no D20**: enquanto a ficha estiver **Mancando** ou **No Chão** (sistema de sangramento ativo), **todos os testes dela** — atributos rolados na ficha e o teste de sanidade — saem com desvantagem: o site rola 2d20 e fica com o menor. A ficha avisa isso (selo "⚠️ desvantagem", aviso no estado do corpo e no menu de rolagem) e a desvantagem só acaba quando ela se cura e volta ao estado Normal. O d20 puro do painel não pertence a nenhuma ficha e não sofre desvantagem.
- 🌀 **Teste de sanidade** (botão do narrador, só com a sanidade ativa): o narrador escolhe a dificuldade, o abalo mental (%) e quais fichas participam. O site rola Carisma (1d20 + Carisma; em campanhas D6, 1d20 puro) por cada ficha, aplica o abalo em quem falhar, mostra quem passou e quem falhou e registra tudo no histórico.

Nenhuma regra nova do Firestore é necessária: tudo reaproveita os documentos de campanha, ficha e histórico que já existem.

**Itens de cura**: em vez de um sistema fixo de "kits médicos", a cura agora é só mais uma categoria de item (💉 Cura) no inventário — pode ser qualquer coisa que o narrador queira (um kit de primeiros socorros, um remédio, magia de cura, etc.). Itens dessa categoria ganham um botão **"usar (cura)"**, disponível pro narrador ou pra quem criou a ficha: usar reduz o dano em uma porcentagem fixa (**30% por padrão**) e consome uma unidade do item. Essa porcentagem pode ser ajustada pelo narrador num painel acima da lista de personagens, valendo para todos os itens de cura da campanha.

**⚠️ Sobre segurança:** com login de verdade, as permissões agora são baseadas na conta autenticada (`uid`) e podem ser aplicadas nas regras do Firestore abaixo — não é mais só a interface escondendo botões. Ainda assim, as regras abaixo autorizam a escrita para "narrador da campanha OU dono da ficha" de forma ampla (por simplicidade); elas não distinguem no servidor, por exemplo, que só o narrador pode mexer no dano enquanto o dono da ficha só pode editar ferimentos — essa distinção mais fina continua sendo feita pela interface (que esconde os botões certos para cada pessoa). Para separar isso também no servidor seria necessário usar Cloud Functions ou regras bem mais elaboradas, o que fica fora do escopo de um site estático como este.

**Sobre as imagens:** o Firebase Storage passou a exigir o plano pago (Blaze) para novos projetos, então este site **não usa Storage**. As imagens de campanha e de personagem são redimensionadas no navegador (até 640px ou 480px de lado, JPEG comprimido) e guardadas como texto base64 direto dentro do próprio documento no Firestore — que continua 100% no plano gratuito (Spark). Isso mantém cada documento bem abaixo do limite de 1 MB do Firestore, então não há custo extra além do que você já paga (nada, no plano gratuito) pelas rolagens e contas.

### Dado puro na ficha e cura padrão nas regras

- O painel de dados do topo da campanha foi removido. Em cada ficha há agora um botão **🎲 rolar d20 puro** (junto dos atributos, nas campanhas D20) ou **🎲 rolar d6** (nas campanhas D6, com a escolha das 3 variações ao lado). Só o dono da ficha ou o narrador rola; o dado aparece no meio da tela e o resultado fica dentro da ficha e no histórico (com o nome do personagem).
- A **cura padrão dos itens de categoria "cura"** saiu da área solta e virou uma linha da lista de regras (`/etc/regras.cfg`), visível ao narrador.

### Lista de campanhas, edição e exclusão

- **Cartões:** imagem em destaque, selo do sistema (**D6**, **D20**, **Percy** ou **Jogos Vorazes**), quantidade de jogadores e de fichas, "última atividade há X min" e um **ponto verde** quando há alguém na campanha agora (o texto "N online" mostra quantos; passe o mouse no cartão para ver os nomes).
- **Como o "online" funciona:** quem está dentro de uma campanha grava, a cada 45 s e só com a aba visível, um documento em `/presence/{uid}`. Passou de ~100 s sem sinal (ou a aba foi pro segundo plano, ou a pessoa voltou à lista) e o ponto apaga. A "última atividade" é o último momento em que alguém esteve na campanha; campanhas antigas mostram "criada há X" até alguém entrar nelas de novo.
- **Contagem de fichas/jogadores:** guardada em `/campaignStats/{campaignId}`. Ela é atualizada sozinha sempre que alguém abre a campanha ou cria/exclui uma ficha — então campanhas que ninguém abriu desde esta atualização aparecem com "–" até a primeira abertura.
- **Editar campanha** (botão ✎ no cabeçalho): nome, descrição e imagem (dá para trocar ou remover). Disponível ao dono **e aos co-narradores**; cada edição entra no histórico.
- **Excluir campanha** (botão 🗑 no cabeçalho): só o **dono**. Aparece um aviso com a quantidade de fichas/jogadores que serão apagados; confirmando, o site apaga fichas, histórico, bestiário, arena e presentes e por último a campanha. Quem estava com ela aberta volta pra lista com um aviso.
- **Excluir ficha** (botão 🗑 ao lado do ✎ na ficha): o **dono da ficha** exclui a própria, e o **narrador** (dono ou co-narrador) exclui qualquer ficha da campanha, inclusive de outros usuários. Também pede confirmação e registra no histórico.
- Publique o conteúdo completo de `firestore.rules` no Firebase Console. O arquivo inclui regras para campanhas, fichas, histórico, missões divinas e compras no Empório de Hermes.

### Regras do Firestore (arquivo completo)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Relógios da arena: o intervalo e o estado do relógio não podem ser alterados por jogadores.
    function onlyTick(campaignId, field) {
      let k = request.resource.data.diff(resource.data).affectedKeys();
      let b = resource.data[field];
      let a = request.resource.data[field];
      return k.hasOnly([field])
        && a.diff(b).affectedKeys().hasOnly(['nextAt'])
        && b.on == true
        && b.nextAt <= request.time.toMillis()
        && a.nextAt >= request.time.toMillis() + b.everyMin * 60000 - 120000
        && a.nextAt <= request.time.toMillis() + b.everyMin * 60000 + 120000
        && (field != 'hgAuto'
            || existsAfter(/databases/$(database)/documents/campaigns/$(campaignId)/drops/$('auto_' + string(b.nextAt))));
    }

    function autoDropOk(campaignId, dropId) {
      let c = /databases/$(database)/documents/campaigns/$(campaignId);
      let b = get(c).data.hgAuto;
      let a = getAfter(c).data.hgAuto;
      let d = request.resource.data;
      return b.on == true
        && dropId == 'auto_' + string(b.nextAt)
        && b.nextAt <= request.time.toMillis()
        && a.nextAt >= request.time.toMillis() + b.everyMin * 60000 - 120000
        && a.nextAt <= request.time.toMillis() + b.everyMin * 60000 + 120000
        && a.everyMin == b.everyMin && a.on == b.on
        && d.get('auto', false) == true && d.get('source', '') == 'sponsor' && d.get('kind', '') == 'item'
        && d.get('hidden', false) == false && d.get('qty', 0) == 1
        && d.get('key', '') in ['erva_verde', 'erva_vermelha', 'erva_azul', 'erva_preta', 'garrafa', 'garrafa_1l', 'racao', 'barra', 'carne_seca', 'frutas', 'fruta_suculenta', 'biscoito_proteico', 'suco_energetico', 'cha_calmante', 'garrafa_purificada_1l', 'barra_purificada', 'vasilha_improvisada'];
    }

    // Uma missão nova só pode ser publicada no primeiro acesso ou após o horário previsto.
    // A frequência configurada fica preservada durante as rotações feitas por jogadores.
    function rotateDivineMission() {
      let changed = request.resource.data.diff(resource.data).affectedKeys();
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      let mission = after.get('mission', {});
      let interval = after.get('intervalMinutes', 0);
      return changed.hasOnly(['divineMission'])
        && (!before.keys().hasAny(['mission']) || before.get('nextAt', 0) <= request.time.toMillis())
        && after.keys().hasOnly(['mission', 'intervalMinutes', 'postedAt', 'nextAt', 'completed', 'done'])
        && mission.keys().hasOnly(['id', 'godId', 'godName', 'icon', 'tier', 'title', 'task', 'guide', 'parts'])
        && after.get('done', {}).size() == 0
        && (!('parts' in mission) || (mission.parts.size() >= 2 && mission.parts.size() <= 3))
        && mission.get('id', '') is string && mission.get('id', '').size() > 0
        && mission.get('godId', '') is string && mission.get('godName', '') is string
        && mission.get('icon', '') is string
        && mission.get('tier', '') in ['comum', 'rara', 'lendaria']
        && mission.get('title', '') is string && mission.get('task', '') is string && mission.get('guide', '') is string
        && interval is int && interval >= 1 && interval <= 43200
        && (!before.keys().hasAny(['mission']) || interval == before.get('intervalMinutes', interval))
        && after.get('postedAt', 0) >= request.time.toMillis() - 120000
        && after.get('postedAt', 0) <= request.time.toMillis() + 120000
        && after.get('nextAt', 0) == after.get('postedAt', 0) + interval * 60000
        && after.get('completed', true) == false;
    }

    // Uma parte livre por jogador; a ficha recebe o valor da raridade (+ bônus se fechar o grupo).
    function jointPartOk(before, after) {
      let part = after.get('last', '');
      let done = before.get('done', {});
      return after.diff(before).affectedKeys().hasOnly(['done', 'last', 'completed'])
        && part in ['p0', 'p1', 'p2']
        && !(part in done)
        && after.done.diff(done).affectedKeys().hasOnly([part])
        && after.done.size() == done.size() + 1
        && after.done.size() <= before.mission.parts.size()
        && after.completed == (after.done.size() == before.mission.parts.size())
        && after.done[part].uid == request.auth.uid
        && done.get('p0', {}).get('uid', '') != request.auth.uid
        && done.get('p1', {}).get('uid', '') != request.auth.uid
        && done.get('p2', {}).get('uid', '') != request.auth.uid;
    }

    function claimJointPart(campaignId) {
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['divineMission'])
        && before.get('nextAt', 0) > request.time.toMillis()
        && jointPartOk(before, after)
        && jointPaid(campaignId, before.mission, after.done, after.done[after.last].characterId);
    }

    function jointPaid(campaignId, mission, done, characterId) {
      let path = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(characterId);
      let reward = mission.tier == 'comum' ? 10 : mission.tier == 'rara' ? 30 : 50;
      let bonus = done.size() < mission.parts.size() ? 0 : mission.tier == 'comum' ? 5 : mission.tier == 'rara' ? 15 : 25;
      return get(path).data.creatorUid == request.auth.uid
        && getAfter(path).data.diff(get(path).data).affectedKeys().hasOnly(['drachmas'])
        && getAfter(path).data.drachmas == get(path).data.get('drachmas', 0) + reward + bonus;
    }

    // A nova leva do Empório só pode ser criada no início ou depois de vencer o relógio, com a duração (hermesInterval, em minutos; padrão 300) definida pelo narrador.
    function rotateHermesShop() {
      let changed = request.resource.data.diff(resource.data).affectedKeys();
      let before = resource.data.get('hermesShop', {});
      let after = request.resource.data.get('hermesShop', {});
      let nextAt = after.get('nextAt', 0);
      let interval = resource.data.get('hermesInterval', 300);
      let ms = interval * 60000;
      return changed.hasOnly(['hermesShop'])
        && interval is int && interval >= 1 && interval <= 43200
        && (!before.keys().hasAny(['nextAt']) || before.get('nextAt', 0) <= request.time.toMillis())
        && after.keys().hasOnly(['items', 'nextAt'])
        && after.get('items', []).size() >= 7 && after.get('items', []).size() <= 10
        && nextAt >= request.time.toMillis() + ms - 120000
        && nextAt <= request.time.toMillis() + ms + 120000;
    }

    // A compra deve esgotar uma única oferta e debitar o preço publicado do personagem do comprador.
    function buyHermesItem(campaignId) {
      let after = request.resource.data.get('hermesShop', {});
      let sale = after.get('lastSale', {});
      let beforeItems = resource.data.get('hermesShop', {}).get('items', []);
      let afterItems = after.get('items', []);
      let newOffer = afterItems[sale.get('offerIndex', -1)];
      // O Firestore aceita no máximo 10 variáveis por função (contando os parâmetros); por isso chave, preço e id da ficha são lidos direto de "sale".
      let characterBefore = get(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(sale.get('characterId', ''))).data;
      let characterAfter = getAfter(/databases/$(database)/documents/campaigns/$(campaignId)/characters/$(sale.get('characterId', ''))).data;
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['hermesShop'])
        && after.diff(resource.data.get('hermesShop', {})).affectedKeys().hasOnly(['items', 'lastSale'])
        && resource.data.get('hermesShop', {}).get('nextAt', 0) > request.time.toMillis()
        && after.get('nextAt', 0) == resource.data.get('hermesShop', {}).get('nextAt', 0)
        && beforeItems.size() == afterItems.size()
        && sale.get('offerIndex', -1) is int && sale.get('offerIndex', -1) >= 0 && sale.get('offerIndex', -1) < beforeItems.size()
        && sale.get('key', '') is string && sale.get('key', '').size() > 0
        && sale.keys().hasOnly(['key', 'characterId', 'price', 'offerIndex', 'soldAt'])
        && sale.get('price', 0) is int && sale.get('price', 0) > 0
        && sale.get('soldAt', 0) >= request.time.toMillis() - 120000
        && sale.get('soldAt', 0) <= request.time.toMillis() + 120000
        && beforeItems[sale.get('offerIndex', -1)].get('key', '') == sale.get('key', '')
        && beforeItems[sale.get('offerIndex', -1)].get('sold', false) == false
        && beforeItems[sale.get('offerIndex', -1)].get('price', 0) == sale.get('price', 0)
        && newOffer.get('key', '') == sale.get('key', '')
        && newOffer.get('sold', false) == true
        && newOffer.get('soldTo', '') == sale.get('characterId', '')
        && newOffer.get('price', 0) == sale.get('price', 0)
        && newOffer.diff(beforeItems[sale.get('offerIndex', -1)]).affectedKeys().hasOnly(['sold', 'soldTo'])
        && afterItems.toSet() == beforeItems.toSet().difference([beforeItems[sale.get('offerIndex', -1)]].toSet()).union([newOffer].toSet())
        && characterBefore.creatorUid == request.auth.uid
        && characterBefore.get('drachmas', 0) >= sale.get('price', 0)
        && characterAfter.diff(characterBefore).affectedKeys().hasOnly(['drachmas', 'items'])
        && characterAfter.get('drachmas', 0) == characterBefore.get('drachmas', 0) - sale.get('price', 0);
    }

    // Missão, crédito de dracmas e marcação de conclusão precisam ocorrer na mesma transação.
    function claimDivineMission(campaignId) {
      let before = resource.data.get('divineMission', {});
      let after = request.resource.data.get('divineMission', {});
      let mission = before.get('mission', {});
      let characterPath = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(after.get('completedByCharacter', ''));
      let characterBefore = get(characterPath).data;
      let characterAfter = getAfter(characterPath).data;
      let reward = mission.get('tier', '') == 'comum' ? 10
        : mission.get('tier', '') == 'rara' ? 30
        : mission.get('tier', '') == 'lendaria' ? 50 : 0;
      return request.auth != null
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['divineMission'])
        && before.get('completed', false) == false
        && !('parts' in mission)
        && after.get('completed', false) == true
        && after.diff(before).affectedKeys().hasOnly(['completed', 'completedAt', 'completedByCharacter', 'completedByName', 'reward'])
        && after.get('mission', {}).get('id', '') == mission.get('id', '')
        && reward > 0 && after.get('reward', 0) == reward
        && after.get('completedByName', '') is string
        && after.get('completedAt', 0) >= request.time.toMillis() - 120000
        && after.get('completedAt', 0) <= request.time.toMillis() + 120000
        && characterBefore.creatorUid == request.auth.uid
        && characterAfter.diff(characterBefore).affectedKeys().hasOnly(['drachmas'])
        && characterAfter.get('drachmas', 0) == characterBefore.get('drachmas', 0) + reward;
    }

    // Transferência de dracmas entre fichas: o destinatário só pode ganhar dracmas se, na mesma operação,
    // a ficha de origem (do próprio usuário) perder exatamente o mesmo valor.
    function drachmaTransferOk(campaignId) {
      let after = request.resource.data;
      let before = resource.data;
      let t = after.get('lastTransfer', {});
      let fromId = t.get('from', '');
      let fromPath = /databases/$(database)/documents/campaigns/$(campaignId)/characters/$(fromId);
      let amount = after.get('drachmas', 0) - before.get('drachmas', 0);
      return request.auth != null
        && after.diff(before).affectedKeys().hasOnly(['drachmas', 'lastTransfer'])
        && fromId is string && fromId.size() > 0
        && amount is int && amount > 0
        && t.get('amount', 0) == amount
        && t.get('at', 0) >= request.time.toMillis() - 120000
        && t.get('at', 0) <= request.time.toMillis() + 120000
        && get(fromPath).data.get('creatorUid', '') == request.auth.uid
        && getAfter(fromPath).data.diff(get(fromPath).data).affectedKeys().hasOnly(['drachmas'])
        && getAfter(fromPath).data.get('drachmas', 0) == get(fromPath).data.get('drachmas', 0) - amount
        && getAfter(fromPath).data.get('drachmas', 0) >= 0;
    }

    function isNarrator(campaignId) {
      let c = get(/databases/$(database)/documents/campaigns/$(campaignId)).data;
      return request.auth != null && (request.auth.uid == c.creatorUid || request.auth.uid in c.get('narratorUids', []));
    }

    match /rolls/{roll} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if false;
    }
    match /usernames/{username} {
      allow read: if true;
      allow create: if request.auth != null && !exists(/databases/$(database)/documents/usernames/$(username));
      allow update, delete: if false;
    }
    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid;
      allow update, delete: if false;
    }

    match /campaigns/{campaignId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update: if request.auth != null && (
        !('creatorUid' in resource.data)
        || request.auth.uid == resource.data.creatorUid
        // Co-narradores podem editar a campanha, exceto dono e lista de narradores.
        || (request.auth.uid in resource.data.get('narratorUids', [])
          && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['narratorUids', 'coNarrators', 'creatorUid', 'creator']))
        // Co-narrador pode remover apenas a si mesmo da lista.
        || (request.auth.uid in resource.data.get('narratorUids', [])
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['narratorUids', 'coNarrators'])
          && !(request.auth.uid in request.resource.data.narratorUids)
          && request.resource.data.narratorUids.size() == resource.data.narratorUids.size() - 1)
        // Relógios e missões divinas com validações de horário e conteúdo.
        || onlyTick(campaignId, 'hgNeeds') || onlyTick(campaignId, 'hgAuto')
        || rotateDivineMission()
        || claimDivineMission(campaignId)
        || claimJointPart(campaignId)
        || rotateHermesShop()
        || buyHermesItem(campaignId)
      );
      allow delete: if request.auth != null && request.auth.uid == resource.data.get('creatorUid', '');

      match /characters/{characterId} {
        allow read: if true;
        allow create: if request.auth != null;
        allow update: if request.auth != null && (
          !('creatorUid' in resource.data)
          || request.auth.uid == resource.data.creatorUid
          || isNarrator(campaignId)
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items'])
          || drachmaTransferOk(campaignId)
          // Jogos Vorazes: ataques e efeitos aplicados imediatamente.
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items', 'damage', 'fx', 'bleeding', 'sanity', 'infection', 'hunger', 'thirst', 'energy', 'hitBy', 'drained'])
        );
        allow delete: if request.auth != null && (isNarrator(campaignId) || request.auth.uid == resource.data.get('creatorUid', ''));
      }

      match /events/{eventId} {
        allow read: if true;
        allow create: if request.auth != null;
        allow update: if false;
        allow delete: if request.auth != null && isNarrator(campaignId);
      }
      match /monsters/{monsterId} {
        allow read: if true;
        // Convocados (ex.: guerreiros espectrais de Hades) têm um dono que pode criá-los, usá-los e dispensá-los.
        allow create: if request.auth != null && (isNarrator(campaignId)
          || (request.resource.data.get('summon', null) != null && request.resource.data.summon.ownerUid == request.auth.uid));
        allow delete: if request.auth != null && (isNarrator(campaignId)
          || (resource.data.get('summon', null) != null && resource.data.summon.ownerUid == request.auth.uid));
        allow update: if request.auth != null && (isNarrator(campaignId)
          || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['damage', 'fx', 'items', 'hitBy', 'drained'])
          || (resource.data.get('summon', null) != null && resource.data.summon.ownerUid == request.auth.uid
              && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['damage', 'fx', 'items', 'hitBy', 'drained', 'cds', 'actsLeft'])));
      }
      match /arena/{docId} {
        allow read: if true;
        allow create, delete: if request.auth != null && isNarrator(campaignId);
        allow update: if request.auth != null && (isNarrator(campaignId) || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['stock']));
      }
      match /drops/{dropId} {
        allow read: if true;
        allow delete: if request.auth != null && isNarrator(campaignId);
        allow create: if request.auth != null && (isNarrator(campaignId) || autoDropOk(campaignId, dropId));
        allow update: if request.auth != null && (isNarrator(campaignId) || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['qty']));
      }
      match /hits/{hitId} {
        allow read: if true;
        allow create: if request.auth != null;
        // Qualquer jogador conectado pode aplicar um hit pendente (a campanha não trava sem narrador online).
        allow update: if request.auth != null
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['applied', 'appliedBy', 'appliedAt']);
        allow delete: if request.auth != null && isNarrator(campaignId);
      }
    }

    match /presence/{uid} {
      allow read: if true;
      allow create, update: if request.auth != null && request.auth.uid == uid;
      allow delete: if false;
    }
    match /campaignStats/{campaignId} {
      allow read: if true;
      allow create, update: if request.auth != null && request.resource.data.keys().hasOnly(['chars', 'players', 'updatedAt']);
      allow delete: if request.auth != null && isNarrator(campaignId);
    }
  }
}
```

A coleção `/monsters` guarda o **bestiário** (só o narrador escreve). **Atenção:** a leitura é pública como no resto do app, então monstros "ocultos" ficam escondidos na interface, mas não de quem abrir o console do navegador. A coleção `/hits` é a **fila de ataques e efeitos entre fichas** do sistema Percy Jackson. Quando um jogador ataca ou usa um poder em uma ficha que não é dele, o site não consegue alterar o dano dessa ficha (só o narrador e o dono podem), então grava um "hit" ali. Quem tem permissão (o narrador ou o dono da ficha-alvo), assim que abrir a campanha, aplica o hit automaticamente e o marca como aplicado — tudo dentro de uma transação, então nada é aplicado duas vezes. **Sem essa regra publicada, ataques entre fichas de donos diferentes não funcionam** (ataques do próprio narrador e em fichas próprias funcionam normalmente).

**Jogos Vorazes — regras novas (publique-as para o sistema funcionar online).** As coleções `/arena` (estoque da Cornucópia) e `/drops` (presentes e banquete) guardam o que os jogadores reivindicam: a transação do site baixa o estoque e põe o item na ficha de uma vez só, então vale quem reivindicar primeiro e nunca passa do estoque. Como os ataques desse sistema são aplicados **na hora, sem confirmação**, as fichas passam a aceitar de qualquer pessoa logada alterações em `damage`, `fx`, `bleeding`, `sanity`, `infection`, `hunger`, `thirst` e `items` (e as Ameaças aceitam `damage` e `fx`). O custo é que quem abrir o console do navegador também consegue mexer nesses campos; para mesas de amigos isso costuma ser aceitável. Se o site não conseguir gravar (regras antigas), ele cai sozinho na fila de hits do Percy Jackson. O veneno de cada prato da Última Ceia fica escondido só na interface (como os monstros ocultos).

**Co-narradores.** O dono da campanha pode dar o cargo de narrador a outros usuários (pelo @nome, no painel "narradores" da campanha). Eles ficam em `narratorUids` (usado pelas regras) e `coNarrators` (nome para exibir) e passam a ter as mesmas funções do dono: fichas, itens, regras, cena, arena, eventos, Ameaças e hits. Só o dono nomeia ou remove co-narradores, e um co-narrador pode sair sozinho. **Publique as regras novas acima** (a função `isNarrator` substitui as checagens de `creatorUid` da campanha).

A condição `!('creatorUid' in resource.data)` existe para não travar campanhas/fichas criadas **antes** de o site ter login (elas não têm esse campo salvo) — nesses casos, qualquer pessoa logada ainda consegue editar. Fichas e campanhas criadas depois do login já vêm com `creatorUid` preenchido e passam a valer só para quem criou.

A condição `request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items'])` existe especificamente para a **transferência de itens**: como enviar um item mexe na ficha de quem envia *e* na ficha de quem recebe ao mesmo tempo, essa regra libera qualquer pessoa autenticada a alterar **somente o campo `items`** de qualquer ficha da campanha — sem abrir brecha para mexer em dano, ferimentos ou qualquer outro campo de uma ficha que não seja sua.

Sem Firebase configurado, login, campanhas e personagens funcionam em modo local (localStorage + BroadcastChannel), com as imagens guardadas como base64 — funciona só entre abas do mesmo navegador, ideal para testar antes de configurar.

**Se aparecer "acesso negado pelo Firestore" ao salvar:** normalmente é porque as regras no console do Firebase ainda não foram atualizadas para a versão acima — copie o bloco de novo em **Firestore Database > Regras** e publique. Se o erro persistir, abra o console do navegador (F12) para ver o código de erro exato.

## Sistema Percy Jackson (semideuses)

Regra opcional da campanha, ligada pelo narrador no painel `/etc/regras.cfg` (**exige o sistema D20**). **Ao ativar, todas as fichas mudam**: o site pede confirmação antes. Desativar volta ao visual normal sem apagar os dados do sistema.

**O que muda na ficha**

- **Personalidade** no lugar de ponto forte/fraco.
- **Parente divino**, escolhido na criação entre 16 deuses (Zeus, Hécate, Poseidon, Deméter, Ares, Atena, Apolo, Circe, Hefesto, Afrodite, Hermes, Dionísio, Hades, Íris, Hipnos e Morfeu). O semideus começa **indeterminado**; ao clicar em *aguardar o sinal* aparecem os deuses, e depois de escolher o parente e o presente e **confirmar a reivindicação** roda a **cena de reivindicação**: a tela escurece, o símbolo do deus brilha, o nome aparece e os poderes (2 comuns, ultimate e o presente) são revelados um a um (há botão *pular*, e a cena respeita a preferência de movimento reduzido do sistema). A escolha é definitiva, mas dá para rever a cena pelo botão na ficha em criação.
- **Afrodite (hipnose):** o poder Fios do Desejo hipnotiza um inimigo e abre a ficha dele para dar ordens (atacar a si mesmo ou outro, baixar a guarda). Lógica em `js/percy/marionete.js`.
- **Poderes**: 2 comuns + 1 ultimate do parente divino, todos com botão de uso.
- **Presente divino**: um por ficha, entre 3 opções do parente. **Cada presente só pode ser escolhido por uma ficha da campanha** (os já escolhidos aparecem bloqueados).
- **Soco**: ataque padrão, 1d4 + Força.
- **Dracmas de Ouro**: caixa pequena; só o narrador altera.
- **Inventário**: alimento e bebida saem. Novas categorias: **arma** (atributo do ataque, dado de dano, corpo a corpo ou à distância), **armadura** e **escudo** (quanto absorvem por golpe e a durabilidade total) e **objeto mágico** (efeito em texto, com teste e dano opcionais). É possível equipar uma armadura e um escudo ao mesmo tempo; equipar outra peça do mesmo tipo substitui a anterior.
- Fichas criadas **antes** da ativação ficam sem parente divino; o dono escolhe pelo botão ✎.

**Como funcionam as rolagens**

- Todo uso abre uma janela para escolher as **opções** do poder e os **alvos** (quem sofre e quem recebe cura ou proteção). A dificuldade (Normal 10+, Difícil 15+, Arriscado 18+) aparece em testes sem alvo hostil, como ações ambientais ou narrativas.
- **Combate contra alvos hostis:** o atacante rola **1d20 + atributo** (+ efeitos ativos) uma vez; cada alvo rola automaticamente **1d20 + defesa**. O maior total acerta; empate favorece a defesa. Por padrão, a defesa usa **Agilidade** (esquiva). Um poder pode definir outro atributo em `act.def`; se já tiver atributo de resistência (`act.rs.a`), ele é usado como defesa. Poderes sem atributo de ataque definido usam Intelecto; armas usam o atributo da arma. Quando um poder define um atributo de disputa em `act.rs.ca`, ele é usado no ataque. Em ações com vários alvos, cada alvo faz sua própria rolagem contra o ataque do conjurador.
- Uma **falha em teste de dificuldade** impede o efeito e ainda inicia a recarga. Em combate, o ataque falha contra cada alvo que vencer a disputa; 20 natural acerta e mantém o crítico.
- **Dano**: dados do poder/arma. Armas **corpo a corpo** (e o soco) somam a **Força**; armas **à distância** não. **20 natural**: dano **×2** (×3 em arma à distância).
- **Unidade de dano**: 1 ponto = 1% de dano na ficha; cura de N = -N%. O limite é 100% + 5% por ponto de Vigor efetivo, incluindo bônus e penalidades temporários; os limites de estado corporal acompanham o mesmo Vigor. Quando um bônus expira, o limite recalcula imediatamente. Se o dano acumulado ultrapassar o limite restaurado, ele é ajustado ao limiar de morte.
- **Ordem de defesa** ao receber dano: reduções por golpe (ex.: -5 em todo dano) → barreiras (ex.: Égide, absorve 15) → uma armadura e um escudo equipados, nesta ordem (cada um absorve até o valor definido e perde a mesma quantidade de durabilidade; chegando a zero **quebra**; o narrador pode reparar) → o resto vira dano na ficha.
- **Custos**: poderes com custo (ex.: Ira do Olimpo, 15%) aplicam o dano ao próprio usuário. Se o custo mataria, a ficha fica em 1% do limite e ganha o efeito **Inconsciente**.

**Cenário da cena**

Painel logo abaixo das regras (só no sistema Percy Jackson). O narrador cria quantas **cenas** quiser (nome do lugar + **etiquetas** do ambiente); cada ficha usa as condições da cena em que está, e todos os jogadores veem tudo em tempo real, só leitura.

- **Sem lista gigante.** A primeira cena (a **cena geral**) é implícita: quem não foi movido para outra cena está nela, então ela nunca guarda uma lista de fichas. Só ficam gravadas as fichas que o narrador *tirou* da cena geral. Cada cena mostra só uma contagem ("👥 12 fichas") e, nas cenas extras, chips com os nomes (10 por vez, com "+N" para ver o resto).
- **Escolher fichas (em lote).** Em cada cena, o botão "👥 Escolher fichas" abre um seletor com **busca por nome**, caixas de marcação, "marcar visíveis" / "limpar visíveis" e o resumo do que vai mudar (+entram / −saem). Mostra 150 por vez (a busca encontra as outras) e grava tudo numa só vez ao clicar em **Aplicar**. Quem sai volta para a cena geral.
- **Direto na ficha.** Com mais de uma cena, cada ficha ganha a etiqueta "📍 nome da cena" no cabeçalho. Para o narrador ela é clicável e abre um menu rápido para trocar a ficha de cena em um toque. Nos chips da cena, o **×** tira a ficha de lá.
- **Ver fichas por cena.** Abas "Todas · Acampamento · Floresta…" (com a contagem de cada uma) filtram a lista de fichas da campanha; funcionam junto com a busca por nome. Excluir uma cena devolve as fichas à cena geral.
- **Etiquetas**: 🌊 Perto de água · 🌧️ Chovendo · ⛈️ Tempestade · 🌑 Sombras · 🌿 Vegetação · 🏜️ Ambiente seco · ☀️ Sol forte · 🌙 Noite · 🔥 Fogo por perto · 🏢 Superfície artificial.
- **Opções preenchidas sozinhas** na janela de uso, com a marca "cenário" (dá para desmarcar na mão): *Alvo úmido* (Descarga Elétrica) com chuva ou tempestade; *Sem fonte de água próxima* (Pressão Abissal) quando há cenário e nem água nem chuva; *Em contato com água natural* (Revitalização das Marés) com água; *Ambiente completamente seco* (Cólera dos Sete Mares) com ambiente seco. Valem para a cena **da ficha que usa o poder**.
- **Avisos de requisito** (não bloqueiam; o narrador decide): Manto da Escuridão pede sombras; Essência Revigorante e Despertar da Mãe-Terra pedem vegetação; Raízes Aprisionadoras, Despertar da Mãe-Terra e Semente da Renovação não combinam com superfície artificial.
- **Clima na tela**: chuva e tempestade (riscos de chuva), noite (tom azul), sol (luz quente) e sombras (bordas escuras) ficam sutis dentro de cada ficha, de acordo com a cena dela. Cada pessoa desliga com a caixa "efeitos visuais de fundo"; respeita "movimento reduzido".
- Os dados de cena ficam no documento da campanha em `scenes: [{ id, name, tags, characterIds }]`. A lógica está em `scene.js`; as regras de cada poder em `olympus-data.js` (`opt.auto`, `need`, `not`).

**Itens prontos do Percy Jackson**

No modal "adicionar item" (só o narrador adiciona), o seletor **item pronto** lista 64 itens do universo, agrupados e marcados por raridade (▫️ comum · 🔷 raro · 🌟 lendário). Ao escolher um, nome, descrição e todos os números já vêm configurados e uma prévia mostra dado, absorção, cargas e o valor sugerido em dracmas de ouro. A lista fica em `percy-items.js` (cada item é um objeto simples, fácil de editar ou ampliar).

- ⚔️ **Armas corpo a corpo (13)**: espadas, adagas, kopis, dory, labrys, clava, cestus, tridente, a Espada-Caneta e a Lâmina de Ferro Estígio. Dado de dano de 1d8 a 4d8, atributo do ataque e chance de sangramento próprios (corpo a corpo soma a Força; 20 natural dobra).
- 🏹 **À distância (6)**: arcos, besta, azagaias, facas de arremesso e funda. As que têm munição **gastam 1 por ataque**; o narrador repõe com "↻ repor munição". Crítico triplica.
- 🛡️ **Armaduras (7)** e 🔰 **escudos (6)**: absorvem de 2 a 12 por golpe e têm durabilidade (quebram ao chegar a zero; o narrador repara). Uma armadura e um escudo por ficha; o item novo já sai equipado se o espaço estiver livre.
- 💉 **Curas (6)**: atadura, kit de primeiros socorros, ambrosia, néctar, elixir de Asclépio e lágrima de fênix. Cada uma cura **a própria porcentagem** (10% a 65%) e estanca sangramento; sem porcentagem própria vale a cura padrão da campanha.
- 🧪 **Consumíveis de combate (4)**: Fogo Grego (dano em área + queimadura), bomba de fumaça, pó do sono e vinho sagrado. Uso único: gastam 1 unidade.
- ✨ **Objetos mágicos (16)**: sandálias aladas, boné da invisibilidade, fio de Ariadne, Velo de Ouro, cornucópia, lira curativa, odre dos ventos, caduceu, varinha de Circe, tirso, flauta de Pã, pérola, amuleto de Hécate, colar de Harmonia, cinto de Hipólita e lanterna de Hefesto. Agora um objeto mágico pode **curar** (dado de cura em aliados), dar **bônus ou barreira** em você ou nos aliados, aplicar **penalidades ou perda de ação** nos inimigos e causar dano. Os poderosos têm **cargas** (🔋 2/2): cada uso gasta 1 e o narrador devolve com "↻ recarregar"; os de uso único somem ao usar.
- 🎒 **Equipamentos (6)**: mochilas que aumentam a capacidade de carga sem ocupar espaço (limite do D20), corda, ferramentas, mapa e colar de contas.

Itens com efeito usam as mesmas regras dos poderes: o jogador escolhe os alvos, o site rola ataque e defesa automaticamente, aplica os efeitos e narra no histórico. Campos novos do item (`healPct`, `mg.heal`, `mg.self/ally/foe`, `mg.charges`, `mg.consume`) estão descritos no topo de `percy-items.js`. As regras do Firestore não mudam.

**Bestiário (monstros do narrador)**

Seção própria no fim da página da campanha, só existe com o sistema Percy Jackson ligado.

- **Fichas de monstro**: nome, tipo, ícone, **vida em pontos**, **couraça natural** (reduz um valor fixo de cada golpe), os 5 atributos (sem limite de pontos) e uma lista de **ataques**. Cada ataque tem atributo do teste, dado de dano, corpo a corpo (soma a Força do monstro) ou à distância, número de alvos, resistência opcional (atributo do alvo contra Normal 10+) e um **efeito** opcional em quem falhar (rótulo, modificador de atributo/ataque/percepção e duração em minutos ou ações).
- **11 modelos prontos, bem mais fortes** (vida de 110 a 550, couraça, atributos altos e ataques variados): Fúria, Minotauro, Hidra de Lerna, Quimera, Cérbero, Harpia, Górgona, Ciclope, Esqueleto guerreiro, Cão infernal e Drakon. Cada um tem **nível de ameaça** (Comum, Elite, Chefe, Lendário), cor própria, descrição, tática e traços.
- **Resistências por tipo de dano**: cada monstro pode ser imune, resistir ou ser vulnerável (×1,5 ou ×2) a físico, impacto, fogo, elétrico, aquático, natural, necrótico, luminoso, psíquico e mágico. Armas e soco contam como "físico". Ex.: Drakon é imune a fogo, a Hidra sofre mais com fogo, o Esqueleto quebra com impacto e luz.
- **Fase 2 automática**: ao cair abaixo de uma % de vida, o monstro ganha bônus de atributos/ataque/dano (efeito "Fase 2") e libera ataques exclusivos (🔒 até lá). O card pulsa em laranja e o histórico avisa.
- **Regeneração**: o botão "⏱ nova rodada" do narrador cura a regeneração; dano de certos tipos (ex.: fogo na Hidra) suspende a próxima.
- **Habilidades avançadas**: ataques "1x por combate" (com ↺ para liberar), ataques que ignoram couraça/armadura, efeito com dano ao fim, efeitos e cura em si mesmo (ex.: Escudo de ossos, Fôlego do Dragão) e alvos 0 (só em si). Tudo editável no editor, junto com ações por rodada (lembrete) e traços narrativos.
- **Em chamas (queimadura progressiva)**: o fogo causa dano crescente a cada tique (ex.: 1, 2, 3, 4…), direto, sem couraça. Quem está queimando vê o botão **🧯 apagar**: uma única tentativa de teste de Agilidade (Normal, 10+); se passar, o fogo apaga, se falhar não dá para tentar de novo naquele fogo. Monstros imunes a fogo não sofrem a queimadura. O histórico registra cada cobrança uma só vez.
- **Itens narrativos com função** (Percy Jackson, sem gastar Energia Divina): **Corda de Seda** (laça um inimigo com Agilidade: -3 Agilidade e -2 nos ataques por 3 min, 3 usos), **Colar de Contas** (+2 Carisma por 30 min), **Kit de Ferramentas de Hefesto** (+3 Intelecto por 10 min e botão **🔧 consertar** que restaura a durabilidade de armaduras e escudos conforme o Intelecto, 5 cargas) e **Mapa do Acampamento** (até 4 semideuses ganham +2 Agilidade por 20 min). Cópias antigas desses itens nas fichas são atualizadas sozinhas.
- **Transferir dracmas**: na aba Resumo, o dono da ficha (ou o narrador) escolhe a ficha de destino, a quantidade e envia. O valor sai de uma ficha e entra na outra na mesma operação e o envio aparece no histórico. **Atenção:** publique também o `firestore.rules` atualizado (regra nova que só deixa outra ficha receber dracmas se a de origem, do próprio usuário, perder o mesmo valor).
- **Fichas antigas**: monstros já criados a partir dos modelos antigos mostram o aviso "⬆ atualizar ficha" para receber os valores novos (o dano sofrido é mantido).
- **Mesma mecânica das fichas**: o narrador clica no ataque e escolhe os alvos; no Percy Jackson, o site rola o ataque e a defesa automática de cada alvo, aplica efeitos e narra no histórico. Os jogadores atacam monstros pela janela de uso de poderes, armas ou soco (os monstros revelados aparecem como alvos). Efeitos, barreiras e couraça valem nos dois sentidos.
- **Oculto ou revelado**: monstros novos começam ocultos (só o narrador vê). Ao revelar, o histórico anuncia "Um(a) Minotauro surge diante do grupo!". Os jogadores veem só o nome, o ícone e uma barra com o estado (ileso, arranhado, ferido, muito ferido, quase morto, derrotado), sem números.
- **Ferramentas do narrador**: ajuste de vida (-10/-5/+5/+10), restaurar (vida cheia, sem efeitos), editar, duplicar e excluir. Ao chegar a zero de vida o monstro é marcado como derrotado e o histórico avisa.
- Ataques de jogadores contra monstros entram na mesma **fila de hits** e são aplicados quando o narrador abre a campanha.

**Frases de invocação**

- Cada uma das 148 ações de poderes e presentes tem uma **frase de narração** própria (ex.: Ira do Olimpo: "As nuvens se fecham sobre o acampamento..."). Ela aparece em itálico no **histórico da campanha**, logo abaixo da linha com os números, e no topo da janela de resultado. Soco, armas e objetos mágicos têm frases genéricas (com o nome do item), há frases para quando o teste falha e um complemento extra quando sai 20 natural. As frases ficam em `olympus-lines.js`, uma por `deus:poder:ação`, fáceis de editar.

**Efeitos de tela e som**

- Ao usar um poder ou presente com sucesso, cada deus tem o seu efeito e o seu som, todos sintetizados (sem arquivos de áudio): raio e clarão no Zeus, onda e anéis d'água no Poseidon, escuridão se fechando no Hades, círculo de fogo violeta na Hécate, brotos e folhas na Deméter, cortes vermelhos no Ares, o sol no Apolo, o arco-íris varrendo a tela na Íris, redemoinho no Circe, brasas na Hefesto, pétalas na Afrodite, rastros de velocidade no Hermes, bolhas de vinho no Dionísio, feixe de luz na Atena, névoa e "z" no Hipnos e ondas oníricas no Morfeu.
- **Ultimates** ocupam a tela inteira por cerca de 1,4 segundo, com o nome do poder em letras grandes, som mais grave e estrondo final (e a tela treme nos deuses mais "pesados").
- **20 natural** ganha uma explosão dourada com "★ 20 NATURAL ★" e um arpejo cintilante; vale também para soco e armas.
- Há uma caixa "efeitos de tela e som" na janela de uso para desligar; o som também respeita o botão de mudo do site. Com "movimento reduzido" ativado no sistema, os efeitos viram só um tom de cor discreto. Nenhum efeito pisca rápido demais (no máximo dois clarões, separados por mais de 300 ms).

**Efeitos ativos, recargas e alvos**

- Bônus, penalidades, barreiras e estados aparecem como **chips** na ficha, com tempo restante, número de ações ou de golpes. Modificadores de atributo entram nas rolagens e aparecem ao lado do atributo. O dono ou o narrador podem gastar uma ação (-1 ação) ou remover um efeito manualmente.
- **As ações dos efeitos se gastam sozinhas** quando a própria ficha (personagem ou monstro) age, e só com a ação que o efeito realmente afeta:
  - efeito que mexe no **ataque** (ex.: "-10 no próximo ataque") gasta em ações de ataque — soco, arma, poder com dano — e **não** em cura, item ou poder sem dano;
  - efeito que mexe num **atributo** (ex.: "-3 Agilidade") gasta em ações que testam aquele atributo (inclusive o teste de atributo clicado na ficha);
  - efeito **sem modificador** (Derrubado, Empurrado...) gasta quando a ficha tenta **qualquer ação**: usar poder, atacar, usar item (cura, erva, consumir) ou testar atributo; condições que bloqueiam ações são interceptadas antes da rolagem e usam a ação tentada como ação perdida;
  - efeito que mexe só na **percepção** continua com gasto manual do narrador (não há teste de percepção no site);
  - efeitos que a própria ação acabou de criar não são gastos por ela, e falhar no teste também gasta (a ação foi feita).
  - cada card do painel de efeitos mostra, em letra pequena, com qual ação ele é gasto; o gasto aparece no resultado da ação e no histórico, e quando chega a zero o efeito some. Efeitos do Jogos Vorazes com regras próprias (os de Arena, com "tag") ficam de fora.
- Efeitos com tempo somem sozinhos (inclusive o dano de "fim de efeito" da Carnificina de Ares).
- Condições incapacitantes como **Atordoado**, **Preso em ilusão**, **Petrificado**, **Paralisado** e **Adormecido** bloqueiam a próxima ação (ou todas enquanto durar um efeito com tempo). A tentativa é consumida, mas a ação, o poder e a recarga não são executados; o bloqueio aparece no histórico. **Inconsciente** também impede ações e termina quando o personagem recebe cura. Efeitos personalizados do bestiário podem marcar **este efeito bloqueia a próxima ação**.
- **Íris · Correio do Arco-Íris** (terceiro poder comum): *Devolver ao Remetente* passa um efeito negativo de um aliado para um inimigo; *Extraviar Encomenda* rouba um efeito positivo do inimigo para um aliado. O efeito mantém o tempo/ações restantes; teste de Carisma contra Intelecto; recarga de 15 min dividida.
- **Íris (revisada)**: a *Passagem Prismática* agora funciona de verdade: cria 2 imagens (+2 Agilidade) e cada golpe que atingiria o semideus acerta uma imagem, sem dano e sem efeitos ruins (golpes que ignoram defesa passam); a ficha mostra os dois reflexos do retrato, uma borda de arco-íris e o chip "🪞 N imagens". A *Refração Cromática* atinge 2 alvos e amplia com sol ou chuva. A *Apoteose do Arco-Íris* deixou de ser só dano (3d10) e tem dois modos: *Arco de Refração* (ofusca e dispersa as cores: desvantagem na defesa) e *Ponte do Arco-Íris* (aliados ganham imagens, barreira, cura e reflexo). Presentes: Arco Prismático marca o alvo, Pingente ganhou o Elo prismático e o Espelho devolve 2d10 luminoso a quem o atacar com magia.
- **Recarga de 5 h para tudo**: todos os poderes e presentes que eram "1x por combate" agora recarregam em 5 h (os monstros do bestiário continuam com "1x por combate", controlados pelo narrador).
- **Hades (revisado)**: *Mãos do Submundo* agarram até 3 alvos (-6 Agilidade e -3 ataques até se soltarem); o *Manto da Escuridão* ganhou o "Passo sombrio" (+3 e +2d6 no 1º ataque) e o "Manto de trevas" (-3 por golpe e rebate 1d6 necrótico); o *Julgamento do Rei dos Mortos* agora causa 5d10 (antes 7d10) e convoca dois **cards** de guerreiros espectrais (Lâmina e Lança) com 40 de vida, 3 ataques cada e 10 min de duração, que o dono usa para atacar e que também podem ser alvos. No *Bidente do Rei*, "Absorver energia vital" só libera depois que uma criatura em que o portador causou dano for derrotada (por ele ou por outro), uma vez por criatura, e não vale para invocados, mortos-vivos ou autômatos. **Importante:** publique de novo as regras do Firestore (`firestore.rules`), senão os jogadores não conseguem criar os guerreiros nem registrar o dano para o Bidente.
- **Circe (frascos e faces)**: a Metamorfose escolhe entre porco, sapo e corvo; o Encantamento ganhou o Coração Cativo; a ultimate virou O Banquete de Eéia; o Frasco das Mil Faces tem faces exclusivas, Estilhaçar e Face Roubada.
- **Circe (revisada)**: a *Metamorfose Forçada* agora reduz a vida de verdade, com o efeito "vida ⅓" (todo dano que chega ao corpo é ×3 por 10 min; quem resiste sofre uma transformação parcial ×1,5 por 3 min), além de -5 em ataques com desvantagem e -4 em Força. O *Encantamento* ganhou desvantagem e -3 em Intelecto, e o *Grande Feitiço* aplica a transformação parcial (×1,5), cura 2d8 nos aliados e tem bônus contra alvos já sob Metamorfose ou Encantamento. Cada feitiço tem efeito de tela próprio (redemoinho que encolhe, espiral hipnótica, círculo rúnico).
- Recargas em minutos ou horas (os antigos poderes "1x por dia" agora recarregam em 5 h) têm contagem regressiva; "1x por combate" fica marcado como usado até o dono ou o narrador clicar em ↺. O narrador tem "recarregar tudo" em *Controles do narrador*.
- **Ataques entre fichas**: se você tem permissão na ficha-alvo (é o narrador ou o dono), o efeito é aplicado na hora. Se não, vai para a **fila de hits** (regra do Firestore acima) e é aplicado por quem tiver permissão assim que abrir a campanha.

**Arquivos**: `olympus-data.js` (os 16 deuses, 48 poderes e 48 presentes, extraídos do PDF), `percy-engine.js` (regras puras, testáveis fora do navegador), `percy.js` (interface e integração) e `percy-fx.js` (efeitos de tela; os sons ficam em `sound.js`) `olympus-lines.js` (frases de invocação), `bestiary.js`, `bestiary-data.js` e `bestiary.css` (bestiário), `scene.js` (cenário da cena) e `percy-items.js` (itens prontos).

## Como funciona a rolagem

- Entre numa campanha e use o painel `/dev/dados`: no D6, escolha a tabela e clique em **ROLAR D6**; no D20, clique em **ROLAR D20 (PURO)** ou clique num atributo da sua ficha e escolha o teste.
- O resultado aparece no painel e é registrado no histórico da campanha, com o nome de quem rolou.
- A rolagem exige estar logado; só o narrador pode escolher o sistema de dados da campanha (D6 ou D20).


## Jogos Vorazes — visual da arena (efeitos)

- **Mapa da arena** (painel da arena): Cornucópia no centro e Norte/Leste/Sul/Oeste ao redor. Mostra os locais cadastrados, os presentes caídos (🪂), os tributos de cada região (pontos coloridos pelo distrito) e a região atingida **pisca** na cor do evento enquanto ele está ativo.
- **Paraquedas animado**: quando cai (ou é revelado) um presente, um paraquedas prateado desce pela tela de todos e o card ganha brilho dourado por alguns segundos.
- **Tributo caído**: ao chegar no limite de dano, todos que estão com a campanha aberta ouvem o canhão e veem uma tela escura com foto, nome e distrito (fecha sozinha ou ao clicar).
- **Clima dos eventos**: efeito curto (cerca de 8 s) e translúcido, abaixo do cabeçalho e dos modais para não atrapalhar a leitura: chuva vermelha, flocos, cinzas, tremor, onda, canários, olhos dos predadores, esporos, brilho dourado e sirene. A Bomba Aérea ganha um clarão com rachaduras e tremor 1 minuto depois do alerta (só para quem estava com a campanha aberta no alerta).
- **Tributos restantes**: contador no topo da campanha, com um ponto por tributo e a lista das últimas baixas.
- Os efeitos só tocam para eventos e presentes **novos** (ao abrir a campanha nada é repetido). Respeitam "movimento reduzido" do sistema, o botão de efeitos do Percy Jackson e o mudo do site. Os sons são sintetizados (sem arquivos de áudio).

### Jogos Vorazes — identidade do distrito na ficha

- **Faixa e selo:** cada ficha ganha uma faixa lateral na cor do distrito, o selo (brasão + número) no canto da foto e o brasão como marca d'água ao fundo da ficha aberta. A passiva aparece em destaque logo no topo da ficha.
- **Painel de status único:** dano, sanidade, fome e sede ficam alinhados em barras com ícones (fome e sede em 3 blocos, com os botões −/+ do narrador). Embaixo ficam as etiquetas de condição: sangrando (com contagem e botão parar), infectado (próxima perda), insano, desvantagem e os efeitos ativos (veneno, evento, fogo etc., com seus tempos).
- **Silhueta do tributo:** a figura se enche de baixo para cima com a vida restante e muda de tom por estado (cor do distrito em Normal, âmbar em Mancando, vermelho em No Chão, cinza quando cai).
- **Linha recolhida:** com a ficha fechada já aparecem distrito, dano, sanidade, fome, sede, a arma mais forte do inventário (com munição), o escudo equipado e alertas (🩸 sangrando, 🦠 infectado, ☠ envenenado, ⚡ em evento, ⚠ desvantagem...).
- Os efeitos de som e tela agora são à prova de falha: se o navegador não tocar áudio, a ficha continua atualizando normalmente.

### Jogos Vorazes — feedback de combate

- **Resultado do ataque:** o painel mostra o dado grande (com bônus, total e o que era preciso), o veredito em cor forte (**ACERTOU**, **ERROU**, **RESISTIU**) e o dano aplicado em número grande, já descontando armadura e escudo. Também avisa se o golpe abriu sangramento. **20 natural** ganha moldura dourada brilhante ("★ CRÍTICO!") e **1 natural** uma moldura vermelha tracejada que treme ("FALHA CRÍTICA"). Os detalhes do teste ficam recolhidos logo abaixo.
- **Ficha atingida:** em qualquer tela com a campanha aberta, a ficha de quem perdeu vida treme (mais forte quando o dano é de 15% ou mais), pisca em vermelho e mostra o número subindo ("−21%"). Cura mostra "+N%" em verde. Vale para ataques, eventos, sangramento e infecção.
- **Linha do tempo dos efeitos:** veneno, fogo, Chuva Escarlate, Nevasca, Tempestade de Cinzas, afogamento e bomba agora têm uma barra própria na ficha, com o tempo até a próxima etapa, os marcadores das etapas que faltam (pontos cinza = tentativas que podem se repetir, como apagar o fogo) e o que acontece na próxima ("Fogo: teste de Agilidade", "−10% de vida"). A barra anda em tempo real.

### Jogos Vorazes — eventos novos

- **🌋 Vulcão em Erupção** (30 min, sanidade 15%): teste Difícil de Agilidade para fugir (passou: 20 HP; falhou: 40 HP; a Bússola baixa o teste para Normal). Queimaduras (-2 Agilidade) e dificuldade respiratória (-2 Vigor e Agilidade, mais 5 HP a cada 5 min, 3 vezes; a Lanterna acesa tira a penalidade de Agilidade). Destrói o abrigo da lona e 2 itens. **Rotas bloqueadas:** no painel Locais da arena o narrador marca um local como 🚫 bloqueado; ele aparece riscado no mapa e deixa de receber presentes sorteados (liberar desfaz).
- **🦅 Pássaros Assassinos** (20 min, sanidade 12%): teste Normal de Intelecto contra as vozes imitadas. Passou: leva 10 HP. Falhou: leva 10 a 25 HP e fica confuso (-2 Intelecto e Carisma por 15 min). Escudo equipado reduz 6 de dano; as garras têm 30% de chance de abrir sangramento; sem Corda ou Bússola o tributo se separa dos aliados; o abrigo cai e 1 item é deixado para trás. Botão "novo ataque do bando" para repetir o ataque.
- Os dois têm clima de tela e som próprios (brasas e brilho de lava; bando de aves cruzando a tela). O ícone do Terremoto passou a ser 🏚️ para não repetir o 🌋.

### Jogos Vorazes — Cornucópia em prateleira e alerta de evento

- **Cornucópia em cartões:** ícone grande, nome curto, etiquetas (dano, sangramento, usos, cura...), descrição de uma linha, estoque em pontinhos (●●○○, vazios = já levados) e botão **pegar**. O que acabou fica apagado, com nome riscado e botão "esgotado".
- **Filtros e busca:** Todos, Armas, Comida e água, Cura e Equipamento, mais busca por nome (ignora acentos) e "só disponíveis". A busca atualiza só a prateleira, sem perder o foco.
- **Alerta de evento:** ao lançar um evento, todos veem 2 segundos em tela cheia (ícone, nome, região e uma barra que esvazia) antes de aparecer o banner. O banner agora é compacto: nome, região, tempo restante, **barra de tempo que esvazia** e um resumo de uma frase; os detalhes (efeitos e proteções) ficam recolhidos.
- **Textos enxutos:** todas as descrições dos itens da Cornucópia foram reescritas em uma frase curta (valem para itens novos; fichas antigas mantêm o texto de quando o item foi pego). Corrigido também o "undefined%" na etiqueta de infecção dos itens.

### Jogos Vorazes — tela de entrada

_(A antiga tela cheia de entrada na arena — emblema, "Jogos Vorazes", distrito e fanfarra — foi removida: a campanha agora abre direto nas fichas.)_

### Jogos Vorazes — mapa da arena (versão interativa)

O mapa fica em `hunger-map.js` e mostra a Cornucópia no centro e as regiões Norte, Leste, Sul e Oeste.

- **Biomas e tema:** cada região tem um bioma (floresta, deserto, pântano, montanha, gelo ou ruínas) com textura, ícones espalhados e curvas de nível. No bloco **🎨 tema do mapa** (só o narrador) há 4 temas prontos (Floresta Clássica, Terras Geladas, Cidade em Ruínas, Selva e Fogo) e dá para escolher o bioma de cada região, onde ficam o **vulcão**, o **rio** e o **lago**. O tema fica salvo na campanha (`arenaMap`).
- **Vulcão:** desenhado na região escolhida. Ao lançar o **Vulcão em Erupção** sem escolher a região, o evento acontece onde o vulcão está, e a lava escorre dele pelo mapa enquanto o evento durar.
- **Neblina de guerra:** para os jogadores, uma região fica escura ("???") até algum tributo marcar posição nela (ou um evento acontecer ali). O narrador vê tudo com uma névoa clara e pode revelar ou ocultar regiões no painel; as regiões descobertas são salvas pelo navegador do narrador (os jogadores não gravam na campanha), então vale ele estar com a campanha aberta quando alguém chega a uma região nova.
- **Cúpula:** anel de campo de força que pulsa e falha de vez em quando.
- **Fichas no mapa:** círculos com a foto (ou o brasão do distrito) e borda na cor do distrito. Ferido (50% ou mais do limite) pisca em vermelho, crítico (80%) pisca mais rápido, e quem cai vira ✕ cinza que continua marcado na região onde caiu.
- **Rastro de movimento:** quando um tributo muda de região, uma linha tracejada com seta mostra de onde ele veio, na cor do distrito, por 15 minutos.
- **Toque e painel:** tocar numa região, num local ou numa ficha abre o painel com tributos, locais, presentes e eventos ativos (e o bloqueio de rota do local, para o narrador).
- **Arrastar fichas (narrador):** arraste uma ficha para outra região (ou da bandeja "sem posição" para o mapa). O seletor "mover" do painel faz a mesma coisa sem arrastar. O jogador continua mudando a própria posição no campo "posição na arena" da ficha.
- **Zoom e tela cheia:** botões − ⌂ + (e roda do mouse, pinça e arrastar o fundo no celular) e **⛶ tela cheia**, com contador de tributos e eventos ativos, para projetar na mesa. Enquanto o mapa está em tela cheia o painel da arena não é redesenhado.
- **Filtros:** 👥 tributos, 🪂 presentes e 📍 locais (a escolha fica salva no navegador).

### Menus do narrador mais enxutos e Cornucópia em destaque

- **Controles da ficha em abas:** ❤️ Vida (ajuste rápido e valor exato na mesma tela), 🌀 Sanidade, 🩸/🏹 Estado (sangramento, infecção e munição) e ✨ Poderes (Percy Jackson). Só aparecem as abas que existem no sistema da campanha, e a aba escolhida é lembrada em cada ficha.
- **Painel do narrador da arena** é um menu único, recolhido por padrão, com abas 🪂 Presentes, ⚡ Eventos (com os eventos ativos no topo, com botões aplicar/encerrar) e 📜 Histórico. Campos com rótulo em cima e botões de largura total para o celular. Abertura e aba ficam salvas no navegador.
- **Cornucópia em destaque:** cartão dourado com ícone, estoque total ("100 de 100 itens"), barra de estoque e botão abrir/recolher. **Começa fechada** para não cansar a rolagem, lembra se você deixou aberta e tem um botão "▲ recolher a Cornucópia" no fim da lista. Fica logo abaixo dos presentes de patrocinadores, antes do mapa.
- **Regras:** o painel começa recolhido no celular e as descrições longas ficam em 2 linhas (toque para ler tudo).

### Jogos Vorazes — fome e sede do narrador, escolha de ficha e presentes por região

- **Painel do narrador → aba 🍗 Fome e sede:**
  - *Ajuste imediato:* escolha fome, sede ou as duas, de 1 a 3 níveis, e diminua ou aumente em **todas as fichas vivas ao mesmo tempo**. O histórico avisa quem ficou zerado.
  - *Queda automática:* a cada X minutos ou horas, cada ficha perde N níveis de fome e/ou de sede (0 a 3 de cada). Roda enquanto a aba de algum narrador estiver aberta; se ela ficou fechada por muito tempo, recupera no máximo 3 quedas de uma vez. A configuração fica em `hgNeeds` na campanha.
- **Quem pega o item (Cornucópia, presentes e banquete):** em vez de uma lista, aparecem **cards detalhados só das fichas que o próprio usuário criou** (foto, nome, distrito, barra de dano, posição na arena, inventário usado/limite, fome e sede). Fichas que não podem pegar o item aparecem apagadas com o motivo (inventário cheio, item único que já tem, tributo caído). Com uma ficha só, ela já vem selecionada. O narrador também vê só as próprias fichas (para dar itens a outras, use "+ item" na ficha).
- **Presentes de fornecedores só na região onde caíram:** o card da ficha que está longe aparece tracejado. Ao tocar nele abre a tela **"Está longe!"**, com o local e a região do presente e o botão **🧭 IR PARA <REGIÃO> AGORA**, que muda a posição da ficha (mapa, rastro e histórico incluídos) e volta direto para a reivindicação com a ficha já escolhida. A regra é conferida de novo na hora de gravar, então não dá para burlar abrindo a tela antes e mudando de região depois. Itens da Cornucópia continuam sem exigir região.
- **Novos presentes de patrocinadores:** o sorteio pode trazer Fruta Suculenta (+1 fome, +1 sede e +1 Vigor por 1 h), Biscoito Proteico (+1 fome e +5 HP), Suco Energético (+1 sede e +1 Agilidade por 1 h) e Chá Calmante (+1 sede e -5% de sanidade). Garrafa Purificada de 1 litro e Barra Energética Purificada têm juntas cerca de **4,5% de chance** de serem sorteadas; a Vasilha Improvisada também pode cair, raramente. O antigo Cantil com 1 litro deixa de aparecer nos presentes: a Garrafa de 1 litro oferece os mesmos 2 goles e desaparece ao esvaziar.
- **Durabilidade do cantil:** o Cantil com 1 litro pode ser reabastecido até **3 vezes**. O contador aparece no card. Depois de esvaziar a terceira recarga, o cantil quebra e não vira outro Cantil Vazio. Cantis com contagens diferentes de recarga não se empilham.

### Jogos Vorazes — fogueira, vasilha e frustração

- **Fogueira improvisada:** o dono da ficha ou o narrador pode tentar acender uma fogueira com gravetos e pedras. O site rola Intelecto contra DT 15; após uma falha, a ficha só pode tentar novamente em 4 horas. Uma fogueira acesa permite cozinhar ou ferver durante 30 minutos.
- **Vasilha improvisada:** exige uma cena com pelo menos 30 letras e um teste automático de Agilidade contra DT 15. Após falhar, só pode tentar de novo em 2 horas. A vasilha ocupa espaço, serve uma vez e, com uma fogueira acesa, purifica um alimento ou uma água. A panela continua reutilizável.
- **Frustração:** uma falha em ataques e testes de atributo aumenta a sanidade em 5% (respeitando o limite de 100% e a passiva do Distrito 9). Comer ou beber algo que infecte o tributo também aumenta a sanidade em 5%.

### Jogos Vorazes — banquete da Última Ceia (nova versão)

- **Veneno realmente secreto:** o banco não guarda mais nada sobre veneno. Cada porção tem **cerca de 32% de chance de estar envenenada, sorteada no instante em que alguém come ou bebe** (pequeno 50%, médio 30%, grande 20% dos casos envenenados). Nem narradores nem jogadores têm como saber antes; os narradores só continuam vendo os locais escondidos dos antídotos.
- **Cardápio:** 10 pratos e 6 bebidas (3 a 4 porções de cada), todos anunciando a mesma coisa: uma **cura pequena (2% a 8% de vida)** e um **bônus próprio**. Exemplos: Pernil (+6%, +1 Força por 30 min), Sopa (+5%, aquecido), Cordeiro (+7%, estanca sangramento), Faisão (+8%, +1 Carisma), Torta e Pudim (-8% e -10% de sanidade), Suco (recupera a sede), Vinho (+1 Carisma e -10% de sanidade), Néctar (+1 Força e Agilidade) e mais.
- **A isca:** a porção envenenada mostra o mesmo "+X% de vida e bônus", mas **não dá nenhum dos dois**: aplica o veneno. Quem come vê "Delicioso…" e só depois de alguns segundos "Algo está errado". Mesmo envenenada, a porção mata a fome (ou a sede).
- **Visual:** mesa de banquete com velas, pratos em círculo com vapor nos quentes, cura em verde, bônus em dourado, porções em pontinhos e seções "Pratos" e "Bebidas". Ao escolher, abre um cartão do prato e, embaixo, os cards das suas fichas.

### Banquete: bônus longos e como tirá-lo da tela

- **Duração dos bônus das comidas e bebidas:** agora de **2 a 4 horas** (ex.: Pernil e Salada 3 h, Faisão e Peixe 4 h, Sopa, Bolo, Vinho, Néctar, Água e Chocolate quente 2 h). O tempo aparece em horas no cronômetro da ficha (ex.: "3h 59m"). Os efeitos do veneno continuam com os tempos de antes.
- **Recolher na tela (todos):** o banquete é um bloco que abre e fecha, com o botão "recolher o banquete" no fim. A escolha é lembrada por usuário e vale para aquele banquete (um novo banquete abre de novo). Quando todas as porções acabam, ele aparece sozinho recolhido, com o aviso "O banquete acabou", e pode ser reaberto.
- **Remover para todos (narradores):** o botão **🗑️ remover o banquete** apaga a mesa da tela de todo mundo (com confirmação), registra no histórico e não mexe nos efeitos já aplicados nas fichas nem nos antídotos escondidos.

### Sistema de design (design-system.css)

Um arquivo novo, `design-system.css`, carregado depois de `style.css`, define os **tokens** do visual e os **componentes padrão**. Abra `styleguide.html` no navegador para ver todos eles (inclui um seletor de tema de destaque).

- **Tokens** (início do arquivo): escala de espaços (`--sp-1` a `--sp-6`), tamanhos de fonte (`--fs-*`), cantos (`--r-sm/md/lg`, hoje 0 para manter o visual quadrado do site), alturas de controles (`--h-xs/sm/md/lg`, que crescem em telas de toque) e cores semânticas (`--c-accent`, `--c-good`, `--c-warn`, `--c-bad`, `--c-info`...). Para mudar o site inteiro, mexa aqui (ex.: `--r-md: 6px` arredonda tudo; `--c-accent` troca a cor de destaque). Os temas `data-theme="gold|sea|violet"` mostram como.
- **Componentes:** botão (`ds-btn` + `--primary --accent --highlight --danger --ghost`, tamanhos `--xs --sm --md --lg`), etiqueta (`ds-chip` + tons `--good --warn --bad --info --magic --accent --mute`), aba (`ds-tab`), filtro liga/desliga (`ds-toggle`), cartão (`ds-card` + `--interactive --accent`), aviso (`ds-alert` + tons), texto de ajuda (`ds-hint`) e campos (`ds-input`, `ds-select`, `ds-textarea`, `ds-field`).
- **Sem mexer no HTML:** os componentes antigos viraram "apelidos" dos padrões e recebem a mesma altura, espaçamento, borda, fonte e canto: `.btn-mini` e `.roll-btn` (botões), `.item-tag`, `.hg-q`, `.hg-tag`, `.pc-chips em`, `.narr-chip` (etiquetas), `.ctl-tab` (abas), `.hg-chip` (filtros), `.hg-card`, `.bq-card`, `.hg-pc`, `.nd-block`, `.hg-block` (cartões), os textos de ajuda e erro (`.hg-hint`, `.mp-hint`, `.modal-error`...) e os campos (`.modal-select`, `.modal-textarea`, `.damage-input` e `.modal-input` solto).
- **Também corrigido:** foco visível para teclado em todos os controles, campos de texto soltos (fora de `.modal-input-row`) que apareciam sem borda, texto único dos botões `.roll-btn` centralizado e textos de ajuda mínimos de 12px.

### Cornucópia — Par de Adagas

**Par de Adagas** (`adagas_par`, 1 disponível): 2d8 de dano, teste de Agilidade, corpo a corpo, 25% de chance de sangramento. Campanhas que já tinham a Cornucópia montada recebem itens novos do catálogo sem resetar o estoque: o item aparece cheio para todos e o narrador grava a quantidade ao abrir a campanha.

### Tipografia e ícones

**Duas fontes.** *Título:* **Oswald** (condensada, caixa alta). *Leitura:* **IBM Plex Sans** (todo o resto, com algarismos de largura fixa para cronômetros e contadores). Substitui a JetBrains Mono (e uma fonte serifada que só aparecia nos efeitos dos deuses do Percy Jackson). Os tokens `--font-title` e `--font-read` ficam no início de `design-system.css`; os nomes antigos `--disp` e `--mono` continuam funcionando e apontam para elas. Para trocar uma fonte, mude o token e o `<link>` do Google Fonts no `index.html`. O service worker agora guarda as fontes do Google, então o app abre com a tipografia certa mesmo offline (depois da primeira visita). A escala de tamanhos (`--fs-2xs` a `--fs-2xl`) subiu 1px, para compensar o desenho menor da Plex Sans em relação à fonte monoespaçada.

**Ícones SVG no lugar dos emojis.** Os emojis mudam de desenho entre Android, iPhone e Windows. Agora o `emoji-icons.js` troca, na tela, cada emoji conhecido por um ícone SVG próprio (204 emojis e símbolos → 156 ícones): o desenho é igual em qualquer aparelho, usa a cor do texto, acompanha o tamanho da fonte (1,15 em) e alguns ganham um tom (🩸 vermelho, 💚 verde, ⚠ laranja, 💧 azul, ★ dourado...). Um observador acompanha o que o site desenha depois, então telas, modais, toasts e histórico também recebem os ícones.
- **Nada muda para quem programa:** continue escrevendo o emoji no código (e no banco). Em JavaScript também dá para pedir o ícone direto com `ico("🍖")`, e dentro de um `<svg>` (mapa da arena) com `svgIconAt("🔥", x, y, tamanho)`. O mapa da arena, o paraquedas e a marca d'água dos distritos agora usam os ícones (antes eram texto de emoji).
- **Onde o emoji continua:** `alert()`/`confirm()`, `<option>`/`<select>`, campos de texto, atributos (`title`, `placeholder`), título da aba e notificações do sistema, porque esses lugares não aceitam SVG. Ao **copiar** texto da tela, os ícones voltam a ser os emojis.
- **Origem dos ícones:** [Lucide](https://lucide.dev) (licença ISC) e seis desenhados para o projeto: paraquedas, cornucópia, vulcão, cacto, cogumelo e tridente. O mapa emoji → ícone fica em `tools/icon-map.mjs`; depois de editá-lo rode `npm i --no-save lucide-static && node tools/build-icons.mjs`, que regera `icon-set.js` (não edite esse arquivo à mão).
- A página `styleguide.html` ganhou as seções **Tipografia** e **Ícones** (galeria com todos os ícones, o emoji que cada um substitui e os tons).


## Dado 3D (D20 e D6)

- `dice3d.js`: D20 (icosaedro) e D6 (cubo) em CSS 3D puro, sem biblioteca. O dado gira, quica e para com a face do resultado de frente.
- Painel de dados da campanha: dado e resultado em destaque. As rolagens ficam no histórico da campanha.
- Rolagem de atributo pela ficha: abre uma janela flutuante com o dado (2 dados quando há desvantagem).
- Ataques e poderes (Percy Jackson e Jogos Vorazes): o teste do conjurador também rola o dado 3D numa janela flutuante, que fecha antes dos efeitos de tela e do resultado. Poderes sem teste não rolam dado.
- Respeita "reduzir movimento" do sistema. Nenhuma regra do Firestore mudou.
- Ao publicar, o service worker já foi atualizado (`CACHE_NAME` v33 e `dice3d.js` no app shell).

## Relógios da arena (Jogos Vorazes)

- Painel visível a todos (jogadores e narradores), no topo da arena: **próximo presente de patrocinador** e **próxima queda de fome e sede**, cada um com cronômetro ao vivo, horário de quando cai, anel de progresso e o intervalo configurado.
- Aparece só para o que o narrador deixou ligado (sorteio automático de presentes e/ou queda automática, na aba do painel do narrador). Não mudou nenhum dado no Firestore: usa o que já existia (`hgAuto` e `hgNeeds`).
- Nos últimos 60 s o card brilha. Se passar do horário e a aba do narrador estiver fechada, mostra "aguardando" (a queda só acontece com a aba de um narrador aberta).

## Relógios automáticos com a aba de qualquer pessoa

A **queda automática de fome e sede** e o **sorteio automático de presentes** (Jogos Vorazes) rodam na aba de **qualquer pessoa** com a campanha aberta, não só a do narrador:

- Quando chega a hora, quem estiver com a campanha aberta "reivindica" a rodada numa **transação** do Firestore (`claimTick` / `claimAutoDrop`): só um cliente vence, então nada cai duas vezes. O narrador age na hora; os jogadores esperam uns 3 a 7 segundos (se o narrador estiver online, ele vai primeiro). A queda recupera no máximo 3 rodadas perdidas de uma vez.
- No sorteio de presentes, virar a rodada e criar o paraquedas acontecem **na mesma transação**, e o paraquedas tem id `auto_<nextAt antigo>`.
- ⚠️ **Exige publicar as regras do Firestore acima** (funções `onlyTick` e `autoDropOk`, o trecho `onlyTick(campaignId, 'hgNeeds') || onlyTick(campaignId, 'hgAuto')` em `campaigns` e a regra de criação em `drops`). Com regras antigas, a aba do jogador falha, espera 90 s e tenta de novo; nada quebra e o narrador continua disparando.
- O que as regras impedem a um jogador: virar o relógio **antes da hora** (vale o horário do servidor), adiantá-lo ou congelá-lo (o novo horário tem de ser "agora + intervalo"), mudar o intervalo ou desligar o relógio, criar presente fora da virada da rodada, criar dois presentes da mesma rodada, criar item que não está no sorteio ou escondido.
- O que **não** dá pra impedir só com regras (precisaria de Cloud Functions, que exigem o plano Blaze): um jogador mal-intencionado, mais rápido que o narrador, virar uma rodada de **fome e sede** que já estava vencida e **não aplicar** a queda (a rodada é pulada). Ele só consegue isso quando a hora realmente chegou. Também continua valendo a regra antiga de que qualquer jogador pode escrever fome/sede/dano nas fichas (isso é necessário para os ataques do Jogos Vorazes).
- Se você trocar os itens do sorteio (`SPONSOR_POOL` em `hunger-data.js`), atualize a lista de `key` em `autoDropOk`.






## Empório de Hermes: tempo da leva e venda de itens

- **Tempo exato de cada leva:** o narrador (dono ou co-narrador) abre "Tempo de cada leva" dentro do Empório e define horas e minutos (1 minuto a 30 dias; padrão 5 h). **Salvar** vale para as próximas levas; **salvar e reiniciar o relógio** também recomeça a contagem da leva atual com esse tempo. O valor fica em `hermesInterval` (minutos) na campanha, e a regra `rotateHermesShop` do `firestore.rules` passou a usá-lo. **Publique o `firestore.rules` de novo no Firebase Console.**
- **Vender itens:** na aba "Vender" do Empório, a ficha escolhida lista seus itens de catálogo. Hermes paga **metade do preço original** (arredondada para baixo, mínimo 1 dracma), de 1 unidade ou de todas. Itens equipados, itens sem preço de catálogo e itens personalizados não são comprados. O item some da ficha e não volta às prateleiras; a venda aparece no histórico da campanha.


## Campanha sem depender do narrador online

Antes, ataques do Percy Jackson contra a ficha de outro jogador ficavam "aguardando aplicação" e o fogo, os efeitos com fim e o sangramento só passavam o tempo se o dono da ficha ou o narrador estivesse com o site aberto. Agora:

- Ataques e efeitos do Percy Jackson são aplicados na hora, como já era nos Jogos Vorazes.
- Qualquer aba aberta na campanha passa o tempo de todas as fichas e monstros (fogo, fim de efeitos, sangramento). Cada gravação é uma transação, então só uma aba grava e o histórico não duplica.
- Hits que sobrarem na fila são aplicados por qualquer jogador conectado.
- A recarga da Energia Divina, as levas do Empório, as Missões Divinas e os relógios da arena já eram calculados por horário e continuam funcionando sem narrador.

**Importante:** publique de novo o `firestore.rules` (Firebase → Firestore → Regras → Publicar). Sem isso o site continua funcionando como antes (cai na fila e tenta de novo a cada 1 min, sem travar nada).

## Atualização — Kit de Hefesto, cards de item e resultados visuais
- **Kit de Ferramentas de Hefesto**: botão "🔧 consertar" abre a oficina (escolhe armadura/escudo seu ou de um aliado); rola 1d6 + 2 + 2×Intelecto e mostra o antes/depois da durabilidade. Se a gravação falhar, o uso do kit é devolvido. Kits antigos são atualizados sozinhos (cargas preservadas).
- **Cards de item**: o texto do efeito agora quebra linha dentro do card (inventário e Empório de Hermes).
- **Resultados**: poderes, presentes, itens, armas, consertos e curas mostram veredito (acertou/errou/esquivou/resistiu), números grandes de dano/cura, efeitos e quem recebeu cada coisa; os cálculos ficam em "ver detalhes".
- Arquivos novos: `result-card.js`, `percy-ui.css`. Cache do app: v77.

## Missões divinas em conjunto (Percy Jackson)

- Saem no mesmo quadro e sorteio das individuais. Primeiro sorteia a raridade (60% comum, 30% rara, 10% lendária), pulando os 20 últimos títulos.
- Chamado de sangue: +50% quando a missão é do parente divino da ficha (nas em conjunto, sobre a parte; o bônus de grupo não muda).
- Para dupla, trio ou quarteto. Quem faz a sua parte recebe o valor da raridade (10 / 30 / 50 dracmas); com todas feitas, cada um ganha um bônus (5 / 15 / 25).
- Uma parte por conta. Se expirar começada e incompleta, ganha metade do intervalo a mais, uma única vez; depois disso, quem já fez mantém o que recebeu.
- **Publique novamente o `firestore.rules` no console do Firebase.**

## Notificações da campanha

O botão **notificações**, no topo da campanha aberta, lista as atualizações do sistema daquela campanha. O número no botão mostra quantas a conta ainda não viu neste aparelho. O aviso de níveis e dons pode ser reaberto por ali.

A lista fica em `js/campanha/updates.js` (não usa o Firestore). Para anunciar uma novidade, acrescente um item no começo de `UPDATES` com um `id` novo e aumente o `CACHE_NAME` no `sw.js`.
