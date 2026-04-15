# Brainstorm de Design — Sistema de Pedágio com Tags

<response>
<idea>
**Design Movement:** Industrial Brutalism + HUD de Controle de Tráfego

**Core Principles:**
- Estética de painel de controle operacional — como um centro de monitoramento real
- Tipografia pesada e monoespaçada para transmitir precisão técnica
- Contraste extremo: fundo escuro com elementos de alerta em amarelo/laranja
- Cada portão tem identidade visual própria com cor de status

**Color Philosophy:**
- Fundo: cinza carvão profundo (#1a1a1a / oklch(0.15 0 0))
- Amarelo sinalização: (#F5C518) — cor de pedágio real, atenção e visibilidade
- Verde abertura: (#22c55e) — portão aberto
- Vermelho fechado: (#ef4444) — portão bloqueado
- Texto: branco frio com leve azul

**Layout Paradigm:**
- Painel horizontal com 3 colunas de portões lado a lado
- Cada portão ocupa uma "cabine" com borda iluminada
- Área de input de tag no centro inferior como um terminal de leitura
- Status global no topo como barra de monitoramento

**Signature Elements:**
- Barreira animada que sobe/desce com efeito mecânico
- Ícone de carro que "passa" pela cancela quando o portão abre
- LED pulsante indicando status ativo/inativo

**Interaction Philosophy:**
- Digitar a tag e pressionar Enter simula a leitura do sensor RFID
- Feedback imediato: som visual (flash), animação da barreira, log de evento
- Portão fecha automaticamente após 3 segundos

**Animation:**
- Barreira: rotação de 90° com ease-out mecânico (0.4s)
- Carro: translação horizontal entrando na cena quando portão abre
- Status LED: pulse suave contínuo
- Flash de confirmação: brilho verde/vermelho ao detectar tag

**Typography System:**
- Display: "Rajdhani" (bold, maiúsculas) — para títulos e identificadores
- Mono: "JetBrains Mono" — para IDs de tags e logs
- Body: "Inter" — para textos de suporte
</idea>
<probability>0.08</probability>
</response>

<response>
<idea>
**Design Movement:** Retrofuturismo Brasileiro — Estética de Rodovias dos Anos 80

**Core Principles:**
- Visual nostálgico de placas de rodovias brasileiras antigas
- Cores quentes de asfalto e sinalização horizontal
- Layout assimétrico com faixas diagonais como marcações de pista
- Sensação de estar olhando para baixo para a pista

**Color Philosophy:**
- Asfalto: cinza escuro texturizado
- Amarelo-ouro: (#D4A017) — faixas de pista e destaques
- Branco sinalização: para textos e bordas de portões
- Laranja construção: (#E07B39) — alertas e estados de erro

**Layout Paradigm:**
- Vista aérea isométrica simulando a pista com 3 faixas
- Portões representados como cancelas físicas vistas de cima
- Painel de controle lateral como uma cabine de operador

**Signature Elements:**
- Faixas de pista animadas passando por baixo (parallax)
- Placas de rodovia estilizadas para cada portão
- Contador de veículos que passaram

**Interaction Philosophy:**
- Input estilizado como leitor de tag físico
- Histórico de passagens como "log de rodovia"

**Animation:**
- Faixas de pista em movimento contínuo
- Cancela com animação de rotação realista
- Carro miniatura animado

**Typography System:**
- Display: "Bebas Neue" — impacto visual de placas
- Body: "Roboto Condensed"
- Mono: "Courier Prime" — para logs
</idea>
<probability>0.06</probability>
</response>

<response>
<idea>
**Design Movement:** Painel de Controle Operacional Moderno — Dark HUD

**Core Principles:**
- Interface de monitoramento em tempo real com tema escuro profissional
- Cards de portão com bordas luminosas e indicadores de status
- Hierarquia visual clara: portões em destaque, controles secundários
- Sensação de sistema embarcado de alta tecnologia

**Color Philosophy:**
- Fundo: azul-marinho profundo (oklch(0.12 0.02 240))
- Azul ciano: (#06b6d4) — elementos ativos e bordas de portão
- Verde neon: (#4ade80) — portão aberto / tag válida
- Vermelho coral: (#f87171) — portão fechado / tag inválida
- Amarelo âmbar: (#fbbf24) — processando / aguardando

**Layout Paradigm:**
- Grid de 3 colunas para os portões com espaçamento generoso
- Barra de status no topo com informações do sistema
- Painel de input centralizado abaixo dos portões
- Log de eventos lateral ou inferior

**Signature Elements:**
- Barreira SVG animada (linha horizontal que rotaciona)
- Ícone de carro SVG que atravessa o portão
- Indicador circular de status com animação pulse

**Interaction Philosophy:**
- Campo de input com placeholder "Aproxime a tag..."
- Botão de simulação ou pressionar Enter para acionar
- Feedback visual imediato com transição suave

**Animation:**
- Barreira: rotação de 0° a -90° em 400ms com spring
- Carro: slide-in da esquerda quando portão abre
- Pulse nos LEDs de status
- Shake no portão quando tag inválida

**Typography System:**
- Display: "Rajdhani" Bold — títulos dos portões
- Mono: "JetBrains Mono" — IDs de tags e logs
- UI: "DM Sans" — textos de interface
</idea>
<probability>0.09</probability>
</response>
