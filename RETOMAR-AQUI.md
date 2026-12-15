# RETOMAR AQUI — Caçapava Resolve

Última atualização: 15/12/2026

## Situação: TUDO SALVO E PUBLICADO

- Site: https://cacapava-resolve.vercel.app
- Painel: https://cacapava-resolve.vercel.app/admin.html
- GitHub: josiasromilda54-cell/cacapava-resolve (branch `main`, tudo enviado)
- Último commit: `6fd21f3` — Crédito JR Design Digital no cartaz A4 e na imagem de compartilhamento
- Cache do service worker: `cacapava-resolve-v2.8`

## Login do painel

- E-mail: josiasromilda54@gmail.com
- Senha: JR Caçapava 84
- (também anotado em `C:\Users\romil\Desktop\SENHAS - Cacapava Resolve.txt`)

## O que já está pronto

- App PWA instalável, offline, com QR code, cartaz A4 e imagem de compartilhamento
- Reclamações com foto/vídeo, comentários, apoios, filtros e status
- Painel de gestão com encaminhamento para secretarias/vereadores
- Brasão de Caçapava no hero (desktop e mobile), sem inclinação
- 130 bairros de Caçapava na lista, com busca sem acento
- Crédito "JR Design Digital" com logo:
  - rodapé do app (todas as abas)
  - aba Perfil (com convite comercial + WhatsApp/Instagram/Site)
  - rodapé do painel de gestão
  - cartaz A4 e imagem de compartilhamento (`assets/share.png`)
  - README e textos de divulgação

- Crédito mais **discreto no celular**: no rodapé do app o logo tem 100 px (antes 184 px) em linha; no Perfil 124 px; no painel 100 px
- Materiais de divulgação prontos em `divulgacao/`:
  - `cartaz-a4.png`
  - `instagram-feed-1080x1350.png` (feed)
  - `instagram-story-1080x1920.png` (story)
  - `qr-code-cacapava-resolve.png`
  - `gerar-materiais.py` (regera todos de uma vez: `python divulgacao/gerar-materiais.py`)

## Próximo passo

Nenhum pedido em aberto. Aguardar o usuário. Ideias possíveis:
- Postar as artes do Instagram (feed + story)
- Imprimir o cartaz A4
- Divulgar o link `https://cacapava-resolve.vercel.app/?v=2` para atualizar o preview no WhatsApp

## Como publicar uma alteração

```powershell
cd C:\Users\romil\cacapava-resolve
powershell -NoProfile -ExecutionPolicy Bypass -File .\publicar.ps1
git add -A
git commit -m "descrição"
git push
```

## Observações importantes

- Netlify NÃO pode ser usado. Hospedagem é Vercel.
- Nunca colocar a chave `service_role` no site; só a publishable.
- `sw.js` não cacheia `admin.*`; subir o `CACHE` quando mudar assets.
- WhatsApp guarda preview de link por dias; para forçar imagem nova use `?v=2` na URL.
