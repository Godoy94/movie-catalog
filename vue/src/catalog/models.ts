export type MediaType = 'movie' | 'tv';

export type MediaFilter = 'all' | MediaType;

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
}

export interface MediaSummary {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  releaseDate: string;
  voteAverage: number;
  genreIds: number[];
  posterPath: string | null;
  backdropPath: string | null;
}

export interface MediaDetails extends MediaSummary {
  runtime: number | null;
  seasons: number | null;
  genres: Genre[];
  cast: CastMember[];
  trailerUrl: string | null;
  tagline: string;
}

export interface PageResult<T> {
  page: number;
  totalPages: number;
  totalResults: number;
  results: T[];
}

export interface BrowseQuery {
  query: string;
  mediaType: MediaFilter;
  genreId: number | null;
  page: number;
}

export interface TmdbVideo {
  site?: string;
  type?: string;
  key?: string;
  iso_639_1?: string;
}

export interface TmdbListItem {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  media_type?: string;
}

export interface TmdbCastItem {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

export interface TmdbDetailsItem extends TmdbListItem {
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number | null;
  tagline?: string;
  genres?: Genre[];
  credits?: { cast?: TmdbCastItem[] };
  videos?: { results?: TmdbVideo[] };
}

export interface TmdbPage {
  page?: number;
  total_pages?: number;
  total_results?: number;
  results?: TmdbListItem[];
}
