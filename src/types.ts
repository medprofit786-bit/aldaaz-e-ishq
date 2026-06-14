export interface Novel {
  id: string;
  title: string;
  author: string;
  summary: string;
  coverImageUrl: string;
  pdfUrl: string;
  genre: string[];
  parts: number;
  chapters: number;
  status: 'complete' | 'ongoing';
  featured: boolean;
  headerFeatured?: boolean;
  relatedNovels: string[]; // array of novelIds
  createdAt: any; // Firestore Timestamp or string representation
  order: number;
  tagline?: string; // beautiful romantic tagline (e.g. "Ishq ki ik gumnam raah...")
  partUrls?: string[]; // URLs for specific parts (e.g., pdf or docx Base64 data)
  partCovers?: string[]; // Custom cover images for specific parts
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  novelIds: string[]; // List of included novelId strings
  createdAt: any;
}

