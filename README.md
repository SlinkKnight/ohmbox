# OhmBox

Sistema web e API REST para controle de estoque de componentes eletrônicos de bancada.

## O que já vem pré-cadastrado (0 un.)

- **CMOS Série 4000 completa** (CD4000–CD40194 + CD45xx clássicos) — foto por encapsulamento (`DIP-14`, `DIP-16`, `DIP-24`) e link direto para datasheet.
- **Resistores Série E12** (10 Ω até 1 MΩ, 1/4W ±5%) — foto axial + **código de cores dinâmico de 4 faixas** em cada item.
- **Capacitores básicos**: cerâmicos disco (10 pF – 470 nF, com código EIA `104`, `103`, etc.) e eletrolíticos radiais (1 µF – 4700 µF).

## Recursos

- Tema **claro e escuro** com botão de alternância salvo no navegador.
- Visualização em **grade (com fotos)** e **tabela densa**.
- Ajuste rápido de estoque (`−1`, `+1`, `+10`, `+50`), gaveta/localização, notas e histórico de movimentações.
- Exportação em **CSV** e **JSON**.
- **API REST** pronta para entrada de lotes via foto (`/api/lots/bulk`).

## Endpoints da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Status da API e backend de armazenamento |
| `GET` | `/api/components` | Lista e filtra (`q`, `category`, `subcategory`, `stock`, `sort`) |
| `POST` | `/api/components` | Cadastra novo componente |
| `GET` | `/api/components/:id` | Detalhes + movimentações |
| `PATCH` | `/api/components/:id` | Atualiza metadados, gaveta, foto ou datasheet |
| `DELETE` | `/api/components/:id` | Remove componente |
| `POST` | `/api/components/:id/stock` | Ajusta quantidade (`{ delta }` ou `{ set }`) |
| `POST` | `/api/lots/bulk` | Entrada de lote com match inteligente por código/valor |
| `GET` | `/api/lots` | Histórico de lotes e movimentações |
| `GET` | `/api/export?format=csv\|json` | Download do inventário |

### Exemplo: adicionar lote via API

```bash
curl -X POST https://seu-ohmbox.vercel.app/api/lots/bulk \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OHMBOX_API_KEY" \
  -d '{
    "label": "Lote foto bancada",
    "items": [
      { "partNumber": "CD4017", "quantity": 10, "location": "A1" },
      { "partNumber": "R-10kΩ", "quantity": 50, "location": "R2" },
      { "partNumber": "104", "quantity": 25, "location": "C1" }
    ]
  }'
```

## Deploy na Vercel + Persistência (Neon Postgres)

1. Importe este repositório na [Vercel](https://vercel.com/new) (framework preset: **Next.js**).
2. *(Recomendado para persistência permanente)* Na aba **Storage** da Vercel, adicione **Neon Postgres** — a variável `DATABASE_URL` (ou `POSTGRES_URL`) é injetada automaticamente e o OhmBox cria a tabela `ohmbox_state` sozinho na primeira requisição.
   - Opcional: defina `OHMBOX_API_KEY` para proteger as rotas de escrita da API.
3. Sem `DATABASE_URL`, o OhmBox funciona imediatamente usando JSON local (`data/inventory.json` em dev) ou `/tmp/ohmbox-inventory.json` na Vercel.

## Rodando localmente

```bash
npm install
npm run dev
```
