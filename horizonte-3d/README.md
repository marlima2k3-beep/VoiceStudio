# Horizonte 3D — Tour Turístico Interativo

Tour 3D fotorrealista com Google Maps Platform: informe um endereço para descobrir
atrações, museus, restaurantes e hotéis ao redor, ou importe um arquivo de roteiro
(TXT, Markdown, CSV, JSON, GeoJSON, KML ou GPX) para montar uma sequência guiada.

## Requisitos

- Node.js 20 ou superior
- Uma chave do Google Maps Platform com estas APIs ativadas:
  - Maps JavaScript API (mapas 3D fotorrealistas)
  - Places API (New)
  - Routes API

## Rodar localmente

1. Instale as dependências:
   `npm install`
2. Crie um arquivo `.env.local` na raiz com a sua chave:
   `VITE_GOOGLE_MAPS_API_KEY="sua-chave"`
3. Inicie o servidor de desenvolvimento:
   `npm run dev` (abre em http://localhost:3000)

## Outros comandos

- `npm run lint` — checagem de tipos (TypeScript)
- `npm run build` — build de produção em `dist/`
- `npm run preview` — serve o build de produção localmente

## Atalhos

- Busca de endereço: setas ↑/↓ para navegar nas sugestões, Enter para escolher, Esc para fechar
- Com um local selecionado: ← / → navegam entre as paradas, Esc fecha o cartão
