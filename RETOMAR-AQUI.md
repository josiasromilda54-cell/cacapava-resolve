# RETOMAR AQUI — Caçapava Resolve

Última atualização: 15/12/2026

## Situação: TUDO SALVO E PUBLICADO

- Site: https://cacapava-resolve.vercel.app
- Painel: https://cacapava-resolve.vercel.app/admin.html
- GitHub: josiasromilda54-cell/cacapava-resolve (branch `main`, tudo enviado)
- Último commit: `6fd21f3` — Crédito JR Design Digital no cartaz A4 e na imagem de compartilhamento
- Cache do service worker: `cacapava-resolve-v2.7`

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

## Próximo passo combinado (quando o usuário voltar)

Gerar materiais extras de divulgação com o crédito da JR Design Digital:

1. Versão **1080×1350** (feed do Instagram)
2. Versão **1080×1920** (story)
3. Publicar em `divulgacao/` e commitar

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
