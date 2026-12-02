export interface Vote {
  readonly voterPublicId: string;
  readonly proposalPublicId: string;
  readonly choice: 'yes' | 'no' | 'abstain';
}

export function tallyVotes(votes: readonly Vote[]): { yes: number; no: number; abstain: number } {
  const result = { yes: 0, no: 0, abstain: 0 };
  const seen = new Set<string>();
  for (const vote of votes) {
    const key = `${vote.voterPublicId}:${vote.proposalPublicId}`;
    if (seen.has(key)) throw new Error('duplicate vote');
    seen.add(key);
    result[vote.choice]++;
  }
  return result;
}
