# Live TV Backend

Backend server crawl link truc tiep the thao tu nhieu nguon, tra ve JSON format tuong thich voi Android TV app.

## API Endpoints

| Endpoint | Mo ta |
|---|---|
| `GET /api/sources` | Danh sach tat ca nguon |
| `GET /api/{source}` | Du lieu tu nguon tuong ung |
| `GET /api/{source}?refresh=1` | Force crawl lai |

Moi endpoint `/api/{source}` tra ve JSON theo format cua app (groups -> channels -> sources -> stream_links).

## Chay local

```bash
cd server
npm install
npm run dev
```

Mo http://localhost:3000 de xem danh sach sources.

## Them nguon moi

1. Tao file `lib/sources/ten-nguon.ts`:

```ts
import type { Source, BunchaJson } from "../types";
import { buildChannel, buildBunchaJson } from "../helpers";

export const mySource: Source = {
  id: "my-source",
  name: "My Source",
  color: "#ff0000",
  logo: "https://...",

  async crawl(): Promise<BunchaJson> {
    // Crawl data va build channels
    const channels = [...];
    return buildBunchaJson(this.id, this.name, this.color, this.logo, channels);
  },
};
```

2. Import vao `lib/sources/index.ts`:

```ts
import { mySource } from "./my-source";

const sources: Source[] = [...existingSources, mySource];
```

Done. API `/api/my-source` tu dong hoat dong.

## Deploy len Render (mien phi)

1. Push code len GitHub
2. Vao [render.com](https://render.com) -> New -> Web Service
3. Cau hinh:
   - **Root Directory**: `server` (neu repo chua ca thu muc cha)
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
   - **Instance Type**: Free
4. Public URL: `https://your-app.onrender.com/api/{source}`

## Project Structure

```
server/
├── lib/
│   ├── types.ts              # JSON format + Source interface
│   ├── helpers.ts            # buildChannel helpers
│   └── sources/
│       ├── index.ts          # Source registry + cache
│       └── *.ts              # Cac source plugin
├── app/
│   ├── page.tsx              # Web app - danh sach tran dau
│   ├── watch/[source]/[id]/  # Web app - xem truc tiep
│   ├── api/sources/route.ts  # API - danh sach nguon
│   └── api/[source]/route.ts # API - du lieu theo nguon
└── package.json
```

## Tech Stack

- Next.js (App Router)
- Cheerio (HTML parsing)
- HLS.js (Video player)
- TypeScript
