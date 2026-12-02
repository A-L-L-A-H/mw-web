export interface DiscussionPost {
  readonly publicId: string;
  readonly threadPublicId: string;
  readonly authorPublicId: string;
  readonly body: string;
}

export function createDiscussionPost(input: DiscussionPost): DiscussionPost {
  if (!input.threadPublicId || !input.authorPublicId || !input.body.trim()) throw new Error('incomplete discussion post');
  return input;
}
