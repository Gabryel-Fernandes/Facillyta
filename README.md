# Facillyta

Controle de dívidas e entradas, no PC e no celular.

- `front`: Next.js (React, JSX)
- `back`: FastAPI, SQLAlchemy e Alembic
- Banco: PostgreSQL

## Colocar no ar, de graça

Faça nesta ordem.

### 1. GitHub

Crie um repositório **privado** vazio e, dentro da pasta do projeto:

```bash
git init -b main
git add .
git commit -m "Facillyta"
git remote add origin https://github.com/SEU-USUARIO/facillyta.git
git push -u origin main
```

### 2. Banco no Neon

1. Em https://neon.com, crie um projeto chamado `facillyta`.
2. Copie a *connection string* (começa com `postgresql://`).

### 3. Back no Render

1. Em https://render.com, vá em **New > Blueprint** e escolha o repositório. Ele lê o `render.yaml` sozinho.
2. Cole a *connection string* do Neon em `DATABASE_URL`. O `SEGREDO` é gerado por ele.
3. Quando terminar, abra `https://SEU-BACK.onrender.com/api/saude`. Tem que aparecer `{"ok":true}`.

As tabelas são criadas sozinhas quando o back sobe.

### 4. Front na Vercel

1. Em https://vercel.com, importe o repositório.
2. Em **Root Directory**, escolha `front`.
3. Crie a variável `BACK_URL` com o endereço do Render, sem barra no final.
4. Faça o deploy. Se mudar o `BACK_URL` depois, precisa refazer o deploy.

### 5. Instalar no celular

- **Android (Chrome):** menu de três pontos > Instalar app
- **iPhone (Safari):** compartilhar > Adicionar à Tela de Início

## Rodar no PC

Precisa de Docker, Python 3.13 e Node 20.9 ou mais novo. No Git Bash do Windows:

```bash
docker compose up -d

cd back
python -m venv .venv
source .venv/Scripts/activate   # Linux e Mac: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

Em outro terminal:

```bash
cd front
npm install
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. A documentação da API fica em http://localhost:8000/api/docs.

## Testes

Os testes do back **apagam tudo** do banco que usam, por isso só rodam num banco com nome terminado em `_teste`.

```bash
docker compose exec banco createdb -U facillyta facillyta_teste

cd back
DATABASE_URL=postgresql://facillyta:facillyta@localhost:5432/facillyta_teste pytest

cd ../front
npm test
```

## Mudar o banco

Altere `back/app/modelos.py` e rode `alembic revision --autogenerate -m "o que mudou"`. Confira o arquivo criado em
`back/migracoes/versions` e dê push: o Render aplica quando subir.

## Autor: Gabryel Alvarenga Fernandes
