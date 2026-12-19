export interface CmsHeadingBlock {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

export interface CmsRichTextBlock {
  type: 'richText';
  html: string;
}

export interface CmsImageBlock {
  type: 'image';
  url: string;
  altText?: string;
  caption?: string;
}

export interface CmsListBlock {
  type: 'list';
  items: string[];
  ordered?: boolean;
}

export interface CmsFaqBlock {
  type: 'faq';
  items: Array<{ question: string; answer: string }>;
}

export interface CmsCtaBlock {
  type: 'cta';
  title: string;
  subtitle?: string;
  buttonText: string;
  buttonUrl: string;
}

export interface CmsUnknownBlock {
  type: string;
  [key: string]: unknown;
}

export type CmsBlock =
  | CmsHeadingBlock
  | CmsRichTextBlock
  | CmsImageBlock
  | CmsListBlock
  | CmsFaqBlock
  | CmsCtaBlock
  | CmsUnknownBlock;

export interface CmsPageDto {
  id: string;
  slug: string;
  type: string;
  title: string;
  content: CmsBlock[];
  metaTitle: string | null;
  metaDescription: string | null;
  ogImage: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface PublishedLegalLink {
  slug: string;
  title: string;
}
