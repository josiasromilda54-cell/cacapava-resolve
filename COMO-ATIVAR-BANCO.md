# Como ativar as reclamações compartilhadas (grátis)

> ✅ **STATUS: ATIVADO em 13/12/2026.**
>
> - Projeto Supabase: `cacapava-resolve` — ref `gxxtjkjeqvypciccvkyn` (região us-east-1)
> - URL e chave pública já estão em `js/config.js` (site publicado e funcionando)
> - Banco, funções, RLS e bucket `midias` criados
> - Login do painel: `josiasromilda54@gmail.com` — senha guardada no arquivo de senhas do computador
>
> Este documento fica como referência para recriar o banco em outro projeto/conta.

Hoje o app funciona **só no aparelho de cada pessoa**. Para moradores, secretarias e
vereadores verem as mesmas reclamações, precisamos de um banco de dados na nuvem.
O caminho gratuito recomendado é o **Supabase** (plano Free, sem cartão).

Tempo estimado: **5 a 10 minutos**, uma única vez.

---

## 1. Criar o projeto no Supabase

1. Acesse **https://supabase.com** e crie uma conta (pode entrar com GitHub).
2. Clique em **New project**.
3. Nome: `cacapava-resolve` · Senha do banco: clique em *Generate* e guarde.
4. Região: **South America (São Paulo)**.
5. Plano **Free** → **Create new project** (leva ~2 minutos).

## 2. Criar as tabelas e a segurança

1. No menu lateral, abra **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/schema.sql` deste projeto, copie **tudo** e cole.
3. Clique em **Run** (ou Ctrl+Enter). Deve aparecer **Success**.
4. Confira em **Storage** se o bucket `midias` foi criado (público).

O script cria:

- tabela `posts` (reclamações, comentários, apoios, encaminhamento);
- funções seguras para publicar, comentar, apoiar e gerenciar;
- bloqueio de acesso direto à tabela (RLS ligado);
- bucket `midias` para fotos e vídeos.

## 3. Criar o login da equipe

1. Menu **Authentication** → **Users** → **Add user** → **Create new user**.
2. E-mail: o da equipe (ex.: `gestao@cacapava.sp.gov.br`).
3. Senha forte. Marque **Auto Confirm User**.
4. Em **Authentication → Providers → Email**, desligue **Allow new users to sign up**
   (só a equipe deve entrar).

> Quem tiver esse login pode responder e encaminhar reclamações. Crie um acesso por
> pessoa da equipe e remova quando necessário.

## 4. Copiar as chaves

1. Menu **Project Settings** (engrenagem) → **API**.
2. Copie:
   - **Project URL** — algo como `https://abcdwxyz.supabase.co`
   - **anon public** — a chave longa que começa com `eyJ...`

## 5. Colar no app e publicar

Abra `js/config.js` e preencha:

```js
export const SUPABASE_URL = "https://abcdwxyz.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....";
```

Depois, no terminal da pasta do projeto:

```powershell
.\publicar.ps1
```

Pronto. A partir daí:

- o app em **https://cacapava-resolve.vercel.app** passa a mostrar as reclamações de todos;
- cada aparelho continua com **cache offline** (abre sem internet e sincroniza depois);
- o painel **https://cacapava-resolve.vercel.app/admin.html** fica disponível para a equipe.

---

## Como testar

1. Abra o app no celular e publique uma reclamação com foto.
2. Abra o painel no computador e entre com o e-mail/senha da equipe.
3. A reclamação deve aparecer na lista.
4. Mude o status para **Em análise**, publique uma **resposta oficial** e clique em
   **WhatsApp** para gerar o texto de encaminhamento ao vereador/secretaria.
5. Recarregue o app no celular: a resposta oficial aparece na reclamação.

## O que é público e o que é protegido

| Item | Quem acessa |
| --- | --- |
| Lista de reclamações, fotos e comentários | Qualquer visitante do app |
| Publicar, comentar e apoiar | Qualquer visitante (sem cadastro) |
| Excluir/alterar status | Autor no mesmo aparelho, ou equipe logada |
| Painel de gestão, contatos, anotações internas | Somente login da equipe |
| chave `anon public` | Pode ficar no site — as permissões são validadas no banco |

> A chave `service_role` **nunca** deve ir para o site. Este projeto não a usa.

## Limites do plano gratuito (suficiente para começar)

- Banco: **500 MB** (texto das reclamações; fotos ficam no Storage)
- Storage: **1 GB** (fotos são comprimidas para ~200–400 KB)
- Tráfego: **5 GB/mês**
- Projeto pausa após **7 dias sem uso** — basta abrir o app para reativar
- Sem cartão de crédito

Se a cidade crescer muito, o próximo passo é o plano pago do Supabase (~US$ 25/mês)
ou migrar para outro provedor.

## Backup

No painel do Supabase: **Database → Backups** (diário no plano Free) e
**Table Editor → posts → Export** para CSV quando precisar.

Também é possível exportar tudo pelo painel de gestão: botão **Baixar CSV**.

## Problemas comuns

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| App mostra “Sem conexão. Não foi possível registrar o apoio” | Chaves erradas ou SQL não rodado | Revise `js/config.js` e rode o `schema.sql` de novo |
| Painel diz “E-mail ou senha incorretos” | Usuário não criado/confirmado | Crie em Authentication → Users com *Auto Confirm* |
| “Acesso restrito à equipe de gestão” | Sessão expirada | Saia e entre novamente |
| Fotos não aparecem | Bucket `midias` não é público | Storage → midias → Settings → Public bucket |
| Upload falha em vídeo grande | Limite de 50 MB | Comprima o vídeo antes de publicar |

---

## Como funciona por dentro (resumo técnico)

- `js/config.js` — endereço e chave pública do Supabase (vazio = modo local).
- `js/store.js` — grava no aparelho e sincroniza com o banco; upload para o Storage.
- `js/db.js` — IndexedDB (offline).
- `supabase/schema.sql` — tabela, funções e políticas de segurança.
- `js/admin.js` + `admin.html` — painel da equipe (login, status, resposta, encaminhamento, CSV).
- `sw.js` — service worker (cache offline, versão atual `v2.0`).

Toda escrita passa por funções do banco, com validação de tamanho e regra de autoria.
A tabela não aceita leitura nem escrita direta, então a chave pública não permite
apagar ou alterar reclamações de outras pessoas.
