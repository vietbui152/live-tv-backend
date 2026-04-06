// Buncha.json format - the output format for all sources
export interface BunchaJson {
  id: string;
  url: string;
  name: string;
  color: string;
  grid_number: number;
  image: {
    type: string;
    url: string;
  };
  groups: BunchaGroup[];
}

export interface BunchaGroup {
  id: string;
  name: string;
  display: string;
  grid_number: number;
  enable_detail: boolean;
  channels: BunchaChannel[];
}

export interface BunchaChannel {
  id: string;
  name: string;
  type: string;
  display: string;
  enable_detail: boolean;
  image: {
    padding: number;
    background_color: string;
    display: string;
    url: string;
    width: number;
    height: number;
  };
  labels: {
    text: string;
    position: string;
    color: string;
    text_color: string;
  }[];
  sources: {
    id: string;
    name: string;
    contents: {
      id: string;
      name: string;
      streams: {
        id: string;
        name: string;
        stream_links: {
          id: string;
          name: string;
          type: string;
          default: boolean;
          url: string;
          request_headers: { key: string; value: string }[];
        }[];
      }[];
    }[];
  }[];
  org_metadata: {
    league: string;
    team_a: string;
    team_b: string;
    logo_a: string;
    logo_b: string;
    thumb: string;
  };
}

// Source plugin interface
export interface Source {
  id: string;
  name: string;
  color: string;
  logo: string;
  crawl(): Promise<BunchaJson>;
}
