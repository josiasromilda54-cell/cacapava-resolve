# Caçapava Resolve 🏙️

Aplicativo web (PWA) de participação cidadã para **Caçapava – SP**: registre problemas da cidade com **fotos e vídeos**, acompanhe o andamento, comente, apoie demandas e veja o ranking por bairro.

Protótipo completo, funcional e instalável, feito com HTML, CSS e JavaScript puros — sem dependências, sem build e sem servidor. Todos os dados ficam salvos no aparelho (IndexedDB).

---

## ▶️ Como abrir

**Opção 1 — mais fácil (Windows):** dê um duplo clique em `iniciar.bat`. Ele sobe um servidor local e abre o app no navegador.

**Opção 2 — terminal:**

```bash
cd cacapava-resolve
python -m http.server 5173
```

Depois acesse **http://localhost:5173**.

> O app também abre direto pelo arquivo `index.html`, mas o modo offline (service worker) e a instalação como aplicativo só funcionam via servidor local ou hospedagem.

---

## ✨ O que já funciona

### Feed e descoberta
- Feed com **fotos e vídeos**, categoria, bairro, status e data
- Busca por título, descrição, rua ou bairro
- Filtros por **categoria**, **status** e **bairro**
- Ordenação por mais recentes, mais apoiadas ou mais comentadas
- **Apoios (likes)** com contagem persistida
- Layout responsivo com destaque para a publicação mais recente

### Publicação
- Título, categoria (10 categorias), bairro, ponto de referência e descrição
- Upload de até **4 fotos/vídeos** por reclamação
- Fotos comprimidas automaticamente (máx. 1600 px, JPEG)
- Vídeos até 40 MB, com player na visualização
- Opção de publicar **anonimamente**
- Validação e mensagens de erro amigáveis

### Detalhes e acompanhamento
- Visualização completa com galeria de mídias
- Linha do tempo: **Registrado → Em análise → Resolvido**
- Comentários com identificação de resposta **oficial**
- Curtir, compartilhar (Web Share API / copiar link)
- Autor pode marcar como resolvida, reabrir ou excluir

### Bairros e avisos
- Ranking de participação por bairro com barras comparativas
- Filtro rápido por bairro
- Página de avisos com respostas oficiais e movimentação recente
- Preferência de bairro de interesse e avisos (simulados neste protótipo)

### Perfil e dados
- Nome editável (atualiza suas publicações)
- Estatísticas pessoais (publicações, apoios, resolvidas)
- **Modo escuro**
- Exportação dos dados em JSON
- Restauração da demonstração
- Instalação como aplicativo (PWA)

### Técnico
- **PWA instalável** com manifest, ícones e service worker
- **Offline-first** para os arquivos do app
- Persistência em **IndexedDB** (publicações, mídias, preferências)
- Acessibilidade: navegação por teclado, `aria-*`, foco em modais, `prefers-reduced-motion`
- Sem bibliotecas, sem CDN, sem rastreamento

---

## 🗂️ Estrutura

```
cacapava-resolve/
├── index.html            # estrutura e navegação
├── manifest.webmanifest  # configuração PWA
├── sw.js                 # cache offline
├── iniciar.bat           # atalho para rodar no Windows
├── css/styles.css        # design system e estilos
├── js/
│   ├── app.js            # telas, eventos e regras
│   ├── data.js           # categorias, bairros e dados demo
│   └── db.js             # persistência em IndexedDB
└── assets/               # ícones 192/512 e SVG
```

---

## 🚀 Próximos passos para virar produto

1. **Backend na nuvem** (Supabase ou Firebase): autenticação, banco, storage de fotos/vídeos e moderação.
2. **Cadastro/login** com e-mail, telefone ou conta Google, com perfis de morador e de órgão público.
3. **Moderação** de conteúdo e denúncia de publicações inadequadas.
4. **Notificações push** por bairro e por status.
5. **Mapa real** (Leaflet/OpenStreetMap) com geolocalização das reclamações.
6. **Painel da prefeitura** para responder, mudar status e gerar relatórios.
7. **Publicação nas lojas** (App Store e Google Play) via Capacitor ou Bubblewrap, mantendo o mesmo código.
8. **LGPD**: termos de uso, política de privacidade e exclusão de dados.

---

## ⚠️ Observações

- Este é um **protótipo independente**. O nome, a identidade visual e o conteúdo de exemplo não representam oficialmente a Prefeitura de Caçapava.
- As fotos de demonstração são ilustrações geradas em SVG, não imagens reais.
- Os dados ficam apenas no navegador usado. Limpar os dados do site apaga as publicações.

---

## 🌐 Publicado na internet (grátis)

- **Link público:** https://cacapava-resolve.vercel.app
- **Hospedagem:** Vercel (plano Hobby, custo R$ 0)
- **QR code:** `divulgacao/qr-code-cacapava-resolve.png`
- **Cartaz A4:** `divulgacao/cartaz-a4.png`

### Como atualizar o site publicado

```powershell
# 1) regenerar QR/cartaz se o endereço mudar
python divulgacao/gerar-materiais.py

# 2) montar a pasta de publicação
.\publicar.ps1
```

O script `publicar.ps1` recria a pasta `dist` e envia para produção na Vercel.

### Limitação importante

O app já está conectado a um banco gratuito (Supabase), então **todos veem as mesmas
reclamações**. Cada aparelho também guarda uma cópia local para abrir sem internet.

---

## 🔗 Reclamações compartilhadas (ATIVO)

O banco está ligado em produção: projeto `cacapava-resolve` no Supabase, com URL e chave
pública em `js/config.js`.

Para replicar em outro projeto/contas:

1. Crie um projeto gratuito no **Supabase** (sem cartão).
2. Rode `supabase/schema.sql` no SQL Editor.
3. Copie a URL e a chave `anon public` (ou `publishable`) para `js/config.js`.
4. Rode `.\publicar.ps1`.

Guia completo: **COMO-ATIVAR-BANCO.md**

### O que já está pronto

- `js/store.js` — grava local (offline) e sincroniza com o banco
- Upload de fotos/vídeos para o Storage (bucket `midias`)
- Autoria por aparelho: só quem publicou altera/exclui
- Banco bloqueado para acesso direto (RLS + funções validadas)
- Cache offline: abre sem internet e atualiza quando volta

---

## 🛠️ Painel de gestão

**https://cacapava-resolve.vercel.app/admin.html**

Recursos:

- Login da equipe (Supabase Auth, e-mail e senha)
- Lista com busca e filtros por status, categoria e secretaria
- Mudança de status (Aberto → Em análise → Resolvido)
- Resposta oficial destacada no app do morador
- Encaminhamento para secretaria e vereador/responsável
- Texto pronto para copiar, WhatsApp ou e-mail (com protocolo e fotos)
- Anotação interna (não aparece para o morador)
- Exportação CSV para relatórios e ofícios

O painel só funciona depois de ativar o banco (passo acima). Sem isso, ele mostra
as instruções de ativação — nenhuma reclamação fica exposta.

---

## Créditos

Aplicativo idealizado, desenhado e desenvolvido pela **JR Design Digital** — criação digital, visual e gráfica.

- WhatsApp: (12) 98112-4578 — https://wa.me/5512981124578
- Instagram: https://www.instagram.com/jr.design.digital/
- Site: https://jrdesigndigital.com.br

O crédito aparece no rodapé do app (todas as abas), na aba **Perfil** e no rodapé do painel de gestão, com convite para quem quiser um aplicativo semelhante.
