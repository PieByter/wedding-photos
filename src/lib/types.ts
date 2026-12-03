export type Photo = {
  id: string;
  url: string;
  guestName: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type PhotoListResponse = {
  photos: Photo[];
};
