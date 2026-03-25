# create-estudio-app

CLI para criar uma nova instância do template de estúdio de ensaio.

## Uso

```bash
npx create-estudio-app meu-estudio
```

A CLI vai:

1. Baixar o template do GitHub
2. Perguntar nome, slogan e cor primária do estúdio
3. Preencher `config/studio.json` e `config/theme.json`
4. Rodar `npm install`
5. Inicializar um repositório git

## Depois de criar

```bash
cd meu-estudio

# Configure suas credenciais
cp .env.example .env.local
# Edite .env.local com Supabase, AbacatePay, etc.

# Coloque seus logos
# public/studio-assets/logo-icon.png
# public/studio-assets/logo-full.png

# Ajuste salas e textos
# config/rooms.json
# config/copy.json

npm run dev
```

## Publicar no npm

```bash
cd create-estudio-app
npm publish
```

Depois disso, qualquer pessoa pode usar `npx create-estudio-app`.
